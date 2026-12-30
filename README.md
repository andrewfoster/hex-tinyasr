# hex-tinyasr

Run [TelegramMessenger/TinyASR](https://huggingface.co/TelegramMessenger/TinyASR) (`dkaraush/tinyasr`) locally as a dictation engine for [Hex](https://github.com/anomalyco/hex) on macOS — with **no changes to Hex**, **0 MB GPU usage**, and **~78 MB RAM**.

It exposes a tiny local Rust HTTP server (`127.0.0.1`) implementing the OpenAI-compatible `POST /v1/audio/transcriptions` endpoint, which Hex's **Labs → Remote dictation** feature talks to directly over loopback. Audio never leaves your Mac, and your Hex custom vocabulary is forwarded to TinyASR as decoding hints.

Also included in `hex-transforms/` is an optional, zero-dependency **US → Australian English** spelling transformation for Hex (`~/.config/hex`).

---

## Why TinyASR with Hex?

Measured on an Apple M4 Max running Hex `0.0.0-dev` (comparing Hex's built-in `Cohere Transcribe 2` GGUF vs. `TinyASR` INT4):

| Metric | Cohere Transcribe 2 (`Q8_0` GGUF) | TinyASR (`en-ru-uk` INT4) |
| :--- | :--- | :--- |
| **On-disk size** | 2.2 GB | **38.1 MB** (`36 MB` model + `2.1 MB` Silero VAD) |
| **Compute device** | Apple Silicon GPU (Metal) | **CPU only** (4 threads, ARM NEON/`i8mm`/`dotprod`) |
| **GPU / Metal footprint** | ~255 MB graphics + up to 2.2 GB `mmap`'d weights | **0 MB GPU** |
| **RAM footprint** | ~300–450 MB dirty growth in Hex when loaded | **~78 MB physical footprint** (~95 MB RSS) total |
| **Idle CPU** | ~0–1% | **0.0%** |
| **Median dictation latency** | ~101 ms inference / ~128 ms total (~48× realtime) | **~57 ms inference / ~83 ms total (~68× realtime)** |

---

## Prerequisites

1. **Hex dev build** (with `labs.remote_dictation` and the `openai-transcriptions` protocol):
   In Hex: **General → Update channel → Dev**.
2. **Rust toolchain** (macOS):
   ```bash
   brew install rust
   ```

---

## Quick Start

### 1. Clone and start the local TinyASR server

```bash
git clone https://github.com/andrewfoster/hex-tinyasr.git
cd hex-tinyasr
./start.sh
```

The first run downloads ~35 MB (`en-ru-uk.tzf` + `silero_vad.onnx`), compiles `tinyasr-bridge` in release mode (~7 s on Apple Silicon), and starts listening on `http://127.0.0.1:8765/v1`.

> **Port already in use?** Pass `PORT`:
> ```bash
> PORT=8766 ./start.sh
> ```
>
> **macOS linker error (`unknown architecture`)?** Update Xcode Command Line Tools, or build with Xcode's toolchain:
> ```bash
> env -u SDKROOT DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer ./start.sh
> ```

### 2. Verify the server (optional)

In another terminal, synthesise a short test clip with macOS `say` and send it to the server:

```bash
./scripts/test-server.sh          # or: ./scripts/test-server.sh 8766
```

You should see something like:

```text
{"text":"Hello, this is a quick test of tiny ASR running locally on macOS with Hex."}
HTTP 200 in 0.06s
```

### 3. Connect Hex

#### Option A: One-command CLI setup (recommended)

```bash
./scripts/configure-hex.sh        # or: ./scripts/configure-hex.sh 8766
```

This applies the required Hex settings via `hex settings apply`:
- `labs.remote_dictation` = `true`
- `remote_transcription.backend` = `"custom"`
- `remote_transcription.custom.protocol` = `"openai-transcriptions"`
- `remote_transcription.custom.provider_id` = `"custom"`
- `remote_transcription.custom.base_url` = `"http://127.0.0.1:8765/v1"` *(or your chosen port)*
- `remote_transcription.custom.model_id` = `"tinyasr"`
- `remote_transcription.use_for.dictation` = `true`

#### Option B: Hex GUI setup

1. **Labs → Remote dictation**: turn **On**
2. **General → Remote dictation → Custom API**:
   - **Provider**: Custom provider
   - **Protocol**: `OpenAI Transcriptions` *(not Chat Completions — that will 404)*
   - **Base URL**: `http://127.0.0.1:8765/v1` *(or `8766` if you changed `PORT`)*
   - **Model**: `tinyasr`
   - **Use remote for**: `Dictation`

---

## Verifying Hex is using TinyASR

1. **CLI status**:
   ```bash
   hex status
   ```
   Look for:
   ```text
   Local model  Cohere Transcribe 2 (en)
   Remote model tinyasr (custom, ready)
   Use remote   dictation
   ```
   *(Hex's main local model picker still shows your local model because meetings, live text, and `hex transcribe` continue to use it.)*

2. **Server output**: each dictation prints a timing line to the `tinyasr-bridge` terminal, e.g. `3.3s audio in 0.05s`.

3. **Hex history**: entries in `~/Library/Application Support/hex/history.json` record `"model": "tinyasr"` along with `inference_ms` and `total_ms`.

---

## Switching back to your local Hex model

Toggle `labs.remote_dictation` off (Hex preserves your saved Custom API config if you turn it back on later):

```bash
./scripts/revert-hex.sh
# or directly:
hex settings set labs.remote_dictation false
```

---

## Tips & Optional Extras

### Custom vocabulary hints

`tinyasr-bridge` passes Hex's vocabulary words directly to `tinyasr`'s `set_context_phrases`. Add technical terms or names that get misheard:

```bash
hex vocabulary add TinyASR
```

### Other language packs

TinyASR ships 38 packs covering 75 languages at [TelegramMessenger/TinyASR](https://huggingface.co/TelegramMessenger/TinyASR/tree/main/models):

```bash
./start.sh hi                  # Hindi / Hinglish (hi-mr-ur)
./start.sh fa                  # Persian (en-fa)
./start.sh fr                  # French (fr-de)
PACK=en-es-it-pt ./start.sh es # Explicit pack + language code
```

### Optional: US → Australian English spelling in Hex

TinyASR's English model outputs US spelling (e.g. `analyzed`, `color`, `center`). The `hex-transforms/` folder includes a fast (<1 ms), zero-dependency Hex personal transformation that converts US spelling to Australian English (while keeping `program`, `artifact`, `dialog`, inline code, URLs, CLI flags, and `camelCase` identifiers untouched). It works for **both** TinyASR and Hex's built-in local models.

Install it into `~/.config/hex`:

```bash
hex commands init
cp hex-transforms/us-to-au.ts hex-transforms/hex.config.ts ~/.config/hex/
hex commands check
```

Then enable `us-to-au-spelling` in Hex's **Global** mode (in the Hex UI under **Modes → Global → Transformations**, or via CLI):

```bash
python3 -c '
import json, subprocess
mode = json.loads(subprocess.check_output(["hex", "settings", "get", "dictation_processing.default_mode"], text=True))
if "us-to-au-spelling" not in mode.get("transformations", []):
    mode.setdefault("transformations", []).append("us-to-au-spelling")
subprocess.run(["hex", "settings", "apply", "-"], input=json.dumps({"dictation_processing.default_mode": mode}), text=True, check=True)
'
```

### Optional: Run automatically at macOS login (`launchd`)

Save this as `~/Library/LaunchAgents/com.local.hex-tinyasr.plist` (adjusting paths and port as needed):

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.local.hex-tinyasr</string>
  <key>ProgramArguments</key>
  <array>
    <string>/PATH/TO/hex-tinyasr/target/release/tinyasr-bridge</string>
    <string>/PATH/TO/hex-tinyasr/models/en-ru-uk.tzf</string>
    <string>/PATH/TO/hex-tinyasr/models/silero_vad.onnx</string>
    <string>en</string>
    <string>8766</string>
    <string>4</string>
  </array>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <true/>
  <key>StandardErrorPath</key>
  <string>/tmp/hex-tinyasr.log</string>
</dict>
</plist>
```

Load it with:

```bash
launchctl load -w ~/Library/LaunchAgents/com.local.hex-tinyasr.plist
```

---

## Limitations

- Works for **hotkey dictation** (and optionally **Annotate** if `remote_transcription.use_for.annotate` is enabled).
- **Live text while speaking**, **meetings**, and `hex transcribe` continue to use Hex's local model.
- No automatic language switching across packs yet (one language code per server instance).

---

## Credits & License

- Built on [bipinrajbhar/hex-tinyasr](https://github.com/bipinrajbhar/hex-tinyasr) (local OpenAI-compatible transcription bridge for Hex).
- Vendors [dkaraush/tinyasr](https://github.com/dkaraush/tinyasr) (`c2e03f2`, Apache 2.0 — see `tinyasr/LICENSE`) and downloads models from [TelegramMessenger/TinyASR](https://huggingface.co/TelegramMessenger/TinyASR) (Apache 2.0).
- Designed for [anomalyco/hex](https://github.com/anomalyco/hex).
