//! Local OpenAI-style transcription server backed by tinyasr.
//! usage: tinyasr-bridge <model.tzf> <silero_vad.onnx> <lang> [port] [threads]
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::time::Instant;
use tinyasr::{Models, Transcription};

const MAX_BODY: usize = 26 * 1024 * 1024;

fn find(h: &[u8], n: &[u8]) -> Option<usize> { h.windows(n.len()).position(|w| w == n) }

/// Returns (name, content) for each multipart field.
fn parts<'a>(body: &'a [u8], boundary: &str) -> Vec<(String, &'a [u8])> {
    let delim = format!("--{boundary}").into_bytes();
    let mut out = Vec::new();
    let mut rest = body;
    while let Some(i) = find(rest, &delim) {
        rest = &rest[i + delim.len()..];
        if rest.starts_with(b"--") { break; }
        let Some(h) = find(rest, b"\r\n\r\n") else { break };
        let head = String::from_utf8_lossy(&rest[..h]).to_string();
        let data = &rest[h + 4..];
        let end = find(data, &[b"\r\n", &delim[..]].concat()).unwrap_or(data.len());
        let name = head.split("name=\"").nth(1).and_then(|s| s.split('"').next()).unwrap_or("").to_string();
        out.push((name, &data[..end]));
        rest = &data[end..];
    }
    out
}

/// 16 kHz mono 16-bit PCM WAV, which is what Hex sends.
fn wav(b: &[u8]) -> Result<Vec<f32>, String> {
    if b.len() < 12 || &b[..4] != b"RIFF" || &b[8..12] != b"WAVE" { return Err("not a WAV file".into()); }
    let mut p = 12;
    let mut ok = false;
    while p + 8 <= b.len() {
        let len = u32::from_le_bytes(b[p + 4..p + 8].try_into().unwrap()) as usize;
        let d = &b[p + 8..(p + 8).saturating_add(len).min(b.len())];
        match &b[p..p + 4] {
            b"fmt " if d.len() >= 16 => {
                let u16_ = |i: usize| u16::from_le_bytes([d[i], d[i + 1]]);
                let rate = u32::from_le_bytes(d[4..8].try_into().unwrap());
                if u16_(2) != 1 || rate != 16000 || u16_(14) != 16 { return Err("need 16 kHz mono 16-bit PCM".into()); }
                ok = true;
            }
            b"data" if ok => return Ok(d.chunks_exact(2).map(|c| i16::from_le_bytes([c[0], c[1]]) as f32 / 32768.0).collect()),
            _ => {}
        }
        p = (p + 8).saturating_add(len + (len & 1));
    }
    Err("no audio data".into())
}

fn esc(s: &str) -> String {
    let mut o = String::from("\"");
    for c in s.chars() {
        match c { '"' => o += "\\\"", '\\' => o += "\\\\", '\n' => o += "\\n", c if (c as u32) < 32 => o += &format!("\\u{:04x}", c as u32), c => o.push(c) }
    }
    o + "\""
}

fn transcribe(m: &Models, lang: &str, pcm: &[f32], vocab: &[&str]) -> Result<String, String> {
    let mut t = Transcription::new(m, lang, tinyasr::DEFAULT_BEAM)?;
    if !vocab.is_empty() { t.set_context_phrases(vocab, tinyasr::DEFAULT_CONTEXT_SCORE); }
    t.push(pcm);
    t.finish();
    let mut out = String::new();
    for w in t.by_ref().flatten() {
        if !w.join && !out.is_empty() { out.push(' '); }
        out += &w.text;
    }
    Ok(out)
}

fn handle(s: &mut TcpStream, m: &Models, lang: &str) -> Result<String, (u16, String)> {
    let bad = |e: &str| (400, e.to_string());
    let mut r = BufReader::new(s.try_clone().map_err(|e| bad(&e.to_string()))?);
    let mut line = String::new();
    r.read_line(&mut line).map_err(|_| bad("bad request"))?;
    let (mut len, mut boundary, mut from_browser) = (0usize, String::new(), false);
    loop {
        let mut h = String::new();
        if r.read_line(&mut h).map_err(|_| bad("bad header"))? == 0 || h.trim().is_empty() { break; }
        let Some((k, v)) = h.split_once(':') else { continue };
        match k.to_ascii_lowercase().as_str() {
            "content-length" => len = v.trim().parse().map_err(|_| bad("bad length"))?,
            "content-type" => boundary = v.split("boundary=").nth(1).unwrap_or("").trim().trim_matches('"').to_string(),
            "expect" => { let _ = s.write_all(b"HTTP/1.1 100 Continue\r\n\r\n"); }
            // A web page must not be able to use this server.
            "origin" => from_browser = true,
            _ => {}
        }
    }
    if !line.starts_with("POST /v1/audio/transcriptions ") { return Err((404, "not found".into())); }
    if len > MAX_BODY { return Err((413, "too large".into())); }
    if boundary.is_empty() { return Err(bad("expected multipart/form-data")); }
    let mut body = vec![0; len];
    r.read_exact(&mut body).map_err(|_| bad("short body"))?;
    if from_browser { return Err((403, "browser requests are not allowed".into())); }
    let ps = parts(&body, &boundary);
    let get = |n: &str| ps.iter().find(|p| p.0 == n).map(|p| p.1);
    let pcm = wav(get("file").ok_or_else(|| bad("no file"))?).map_err(|e| bad(&e))?;
    let prompt = String::from_utf8_lossy(get("prompt").unwrap_or(b"")).to_string();
    let vocab: Vec<&str> = prompt.split(", ").map(str::trim).filter(|x| !x.is_empty()).collect();
    let t0 = Instant::now();
    let text = transcribe(m, lang, &pcm, &vocab).map_err(|e| (500, e))?;
    eprintln!("{:.1}s audio in {:.2}s", pcm.len() as f32 / 16000.0, t0.elapsed().as_secs_f32());
    Ok(format!("{{\"text\":{}}}", esc(&text)))
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 4 { eprintln!("usage: {} <model.tzf> <silero_vad.onnx> <lang> [port] [threads]", a[0]); std::process::exit(2); }
    let port: u16 = a.get(4).and_then(|x| x.parse().ok()).unwrap_or(8765);
    let mut m = Models::load_file(&a[1], &a[2]).unwrap_or_else(|e| { eprintln!("{e}"); std::process::exit(1) });
    m.set_threads(a.get(5).and_then(|x| x.parse().ok()).unwrap_or(2));
    eprintln!("languages: {:?}; http://127.0.0.1:{port}/v1", m.langs());
    let l = TcpListener::bind(("127.0.0.1", port)).expect("port in use");
    for s in l.incoming() {
        let Ok(mut s) = s else { continue };
        let _ = s.set_read_timeout(Some(std::time::Duration::from_secs(15)));
        let (code, body) = match handle(&mut s, &m, &a[3]) { Ok(b) => (200, b), Err((c, e)) => (c, format!("{{\"error\":{{\"message\":{}}}}}", esc(&e))) };
        let _ = write!(s, "HTTP/1.1 {code} X\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}", body.len());
    }
}
