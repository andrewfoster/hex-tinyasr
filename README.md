# hex-tinyasr (prototype)

A small local server that lets [Hex](https://github.com/anomalyco/hex) use [tinyasr](https://github.com/dkaraush/tinyasr) for dictation, with no change to Hex.

Tested with Hex 0.0.0-dev-2463 on an Apple silicon Mac, in English.

| Audio | Time to transcribe |
| --- | --- |
| 2.7 s | 0.05 s |
| 2.8 s | 0.07 s |
| 3.0 s | 0.09 s |
| 4.4 s | 0.11 s |
| 10.9 s | 0.18 s |

## Run
Needs Rust (`brew install rust`).

    bash start.sh       # English
    bash start.sh hi    # Hindi; Hindi words come out in Devanagari

The first run downloads about 35 MB and builds the server.

If linking fails on macOS with "unknown architecture", your Command Line Tools are out of date. Update them, or use Xcode's tools:

    env -u SDKROOT DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer bash start.sh

## Connect Hex
Remote dictation is not in Hex 3.9.1, so you need a dev build: General > Update channel > Dev.

1. Labs > Remote dictation: on
2. General > Remote dictation > Custom API
3. Provider: Custom provider
4. Protocol: OpenAI Transcriptions (the default, Chat Completions, gives a 404)
5. Base URL: http://127.0.0.1:8765/v1
6. Model: tinyasr
7. Use remote for: Dictation

The server only listens on this computer. Hex vocabulary words are passed to tinyasr as hints.

Not done: live text while speaking, meetings, automatic language detection.

`tinyasr/` is an unmodified copy of https://github.com/dkaraush/tinyasr at c2e03f2 (Apache 2.0), without its models.
