#!/usr/bin/env bash
# Usage:
#   ./start.sh                 # English (en-ru-uk pack) on port 8765
#   PORT=8766 ./start.sh       # English on port 8766
#   ./start.sh hi              # Hindi / Hinglish (hi-mr-ur pack)
#   PACK=en-fa ./start.sh en   # Explicit TinyASR pack + language code
set -euo pipefail
cd "$(dirname "$0")"

command -v cargo >/dev/null || {
  echo "Rust is missing. Install it with: brew install rust" >&2
  exit 1
}

LANG_CODE="${1:-en}"
PORT="${PORT:-8765}"
THREADS="${THREADS:-4}"

if [ -z "${PACK:-}" ]; then
  case "$LANG_CODE" in
    en|ru|uk) PACK=en-ru-uk ;;
    es|pt|it) PACK=en-es-it-pt ;;
    fr|de)    PACK=fr-de ;;
    fa)       PACK=en-fa ;;
    hi|mr|ur) PACK=hi-mr-ur ;;
    ja)       PACK=ja ;;
    ko)       PACK=ko ;;
    zh)       PACK=zh ;;
    ar)       PACK=ar ;;
    *)
      echo "Unknown shorthand '$LANG_CODE'. Pass PACK=<pack-name> ./start.sh <lang-code> (see TelegramMessenger/TinyASR models/)." >&2
      exit 1
      ;;
  esac
fi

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

if [ ! -x ./target/release/tinyasr-bridge ] || [ src/main.rs -nt ./target/release/tinyasr-bridge ]; then
  cargo build --release
fi

if command -v lsof >/dev/null 2>&1 && lsof -iTCP:"$PORT" -sTCP:LISTEN -P -n >/dev/null 2>&1; then
  echo "Port $PORT is already in use. Retry with another port, e.g.: PORT=8766 ./start.sh $LANG_CODE" >&2
  exit 1
fi

echo "Starting tinyasr-bridge ($PACK.tzf, lang=$LANG_CODE, threads=$THREADS) on http://127.0.0.1:$PORT/v1"
echo "Leave this window open. Press Ctrl-C to stop."
exec ./target/release/tinyasr-bridge "models/$PACK.tzf" models/silero_vad.onnx "$LANG_CODE" "$PORT" "$THREADS"
