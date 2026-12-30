#!/usr/bin/env bash
# Synthesise a short macOS speech clip and test the local TinyASR HTTP endpoint.
# Usage: ./scripts/test-server.sh [port]
set -euo pipefail

PORT="${1:-8765}"
TMP_AIFF="$(mktemp /tmp/tinyasr-test-XXXXXX.aiff)"
TMP_WAV="$(mktemp /tmp/tinyasr-test-XXXXXX.wav)"
trap 'rm -f "$TMP_AIFF" "$TMP_WAV"' EXIT

say -o "$TMP_AIFF" "Hello! This is a quick test of TinyASR running locally on macOS with Hex."
afconvert -f WAVE -d LEI16@16000 -c 1 "$TMP_AIFF" "$TMP_WAV"

curl -sS -w "\nHTTP %{http_code} in %{time_total}s\n" \
  -X POST "http://127.0.0.1:${PORT}/v1/audio/transcriptions" \
  -F "file=@${TMP_WAV}" \
  -F "model=tinyasr" \
  -F "prompt=TinyASR, macOS, Hex"
