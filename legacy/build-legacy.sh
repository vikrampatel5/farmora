#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUTPUT_DIR="${ROOT}/../dist-legacy"
PAYLOAD="${ROOT}/storefront.html.gz.b64"

if [[ ! -f "${PAYLOAD}" ]]; then
  echo "Missing storefront payload: ${PAYLOAD}" >&2
  exit 1
fi

mkdir -p "${OUTPUT_DIR}"
base64 --decode "${PAYLOAD}" | gzip --decompress --stdout > "${OUTPUT_DIR}/index.html"

if [[ ! -s "${OUTPUT_DIR}/index.html" ]]; then
  echo "Build failed: generated index.html is empty." >&2
  exit 1
fi

echo "Built ${OUTPUT_DIR}/index.html ($(wc -c < "${OUTPUT_DIR}/index.html") bytes)"
