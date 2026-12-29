#!/bin/bash
# Usage: ./start.sh          English
#        ./start.sh hi       Hindi / Hinglish (Hindi words come out in Devanagari)
set -euo pipefail
cd "$(dirname "$0")"
command -v cargo >/dev/null || { echo "Rust is missing. Install it with: brew install rust"; exit 1; }
LANG_CODE="${1:-en}"
case "$LANG_CODE" in
  en) PACK=en-ru-uk ;;
  hi) PACK=hi-mr-ur ;;
  *) echo "Use en or hi"; exit 1 ;;
esac
BASE=https://raw.githubusercontent.com/dkaraush/tinyasr/c2e03f2/models
mkdir -p models
get() {
  [ -f "models/$1" ] && return
  echo "Downloading $1..."
  curl -fL --progress-bar "$BASE/$1.gz" -o "models/$1.gz.part"
  gunzip -c < "models/$1.gz.part" > "models/$1.part"
  mv "models/$1.part" "models/$1"
  rm "models/$1.gz.part"
}
get "$PACK.tzf"
get silero_vad.onnx
cargo build --release
echo "Leave this window open. Press Ctrl-C to stop."
exec ./target/release/tinyasr-bridge "models/$PACK.tzf" models/silero_vad.onnx "$LANG_CODE" "${PORT:-8765}" 4
