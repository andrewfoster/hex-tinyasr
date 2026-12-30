#!/usr/bin/env bash
# Configure Hex to route hotkey dictation to the local TinyASR server.
# Usage: ./scripts/configure-hex.sh [port]
set -euo pipefail

PORT="${1:-8765}"
command -v hex >/dev/null || { echo "hex CLI not found in PATH" >&2; exit 1; }

printf '%s\n' "{
  \"labs.remote_dictation\": true,
  \"remote_transcription.backend\": \"custom\",
  \"remote_transcription.custom.protocol\": \"openai-transcriptions\",
  \"remote_transcription.custom.provider_id\": \"custom\",
  \"remote_transcription.custom.base_url\": \"http://127.0.0.1:${PORT}/v1\",
  \"remote_transcription.custom.model_id\": \"tinyasr\",
  \"remote_transcription.use_for.dictation\": true
}" | hex settings apply -

echo ""
hex status
