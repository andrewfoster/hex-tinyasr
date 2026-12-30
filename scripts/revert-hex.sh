#!/usr/bin/env bash
# Switch Hex back to its local speech model without removing your saved TinyASR config.
set -euo pipefail

command -v hex >/dev/null || { echo "hex CLI not found in PATH" >&2; exit 1; }
hex settings set labs.remote_dictation false
hex status
