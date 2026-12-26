#!/usr/bin/env bash
# E08 desktop clean-machine — build the clean virtual desktop image, capture the
# real desktop walkthrough, and convert the raw clips for the Video Studio scene.
#
# Usage:
#   shared/source/setup-env.sh image    # build the clean desktop container image
#   shared/source/setup-env.sh deb      # build the pi-web-desktop deb from AITI_AI_DIR
#   shared/source/setup-env.sh capture  # run flow.sh in the container + convert raw clips
#   shared/source/setup-env.sh all      # image + deb + capture
#
# Required for deb: AITI_AI_DIR points to a checkout of https://github.com/aiti-ai/aiti-ai
# (Cargo/Rust is needed to build the desktop shell binary once; see its
# integrations/pi-web-desktop/README.md). Export AITI_DESKTOP_WIDGET_BIN to reuse
# an already built shell binary.
#
# Output:
#   shared/assets/raw/*.mp4   remuxed real desktop clips referenced by scene.json
#   $AITI_E08_OUT (default ~/.cache/aiti-videos/e08-desktop-clean-machine/out-<ts>)
#                              raw MKV clips, timeline.ndjson, legacy captioned cut
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [ "$(basename "$(dirname "${SCRIPT_DIR}")")" = "shared" ]; then
  VIDEO_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"
else
  VIDEO_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
fi
IMAGE="${AITI_E08_IMAGE:-aiti-videos/desktop-test:local}"
AITI_AI_DIR="${AITI_AI_DIR:-}"
RUN_OUT="${AITI_E08_OUT:-${HOME}/.cache/aiti-videos/e08-desktop-clean-machine/out-$(date +%Y%m%d-%H%M%S)}"
DEB_DIR="${AITI_E08_DEB_DIR:-${AITI_AI_DIR:+${AITI_AI_DIR}/integrations/pi-web-desktop/dist-desktop}}"

build_image() {
  if docker image inspect "$IMAGE" >/dev/null 2>&1 && [ "${AITI_E08_FORCE_IMAGE:-0}" != "1" ]; then
    echo "[e08] image $IMAGE already present (set AITI_E08_FORCE_IMAGE=1 to rebuild)"
    return 0
  fi
  docker build -t "$IMAGE" "$SCRIPT_DIR"
}

build_deb() {
  if [ -z "$AITI_AI_DIR" ] || [ ! -d "$AITI_AI_DIR" ]; then
    echo "Set AITI_AI_DIR to an aiti-ai checkout (https://github.com/aiti-ai/aiti-ai) to build the deb." >&2
    exit 2
  fi
  local widget="${AITI_DESKTOP_WIDGET_BIN:-${AITI_AI_DIR}/integrations/aiti-desktop-widget/target/release/aiti-desktop-widget}"
  if [ ! -x "$widget" ]; then
    echo "[e08] building desktop shell binary (cargo) ..."
    cargo build --release --manifest-path "${AITI_AI_DIR}/integrations/aiti-desktop-widget/Cargo.toml"
  fi
  echo "[e08] packaging pi-web-desktop deb ..."
  (cd "$AITI_AI_DIR" && node integrations/pi-web-desktop/packaging/build-desktop.mjs --formats deb)
  local found
  found="$(find "$DEB_DIR" -maxdepth 1 -name 'pi-web-desktop_*.deb' | head -1)"
  if [ -z "$found" ]; then
    echo "[e08] deb not found under $DEB_DIR" >&2
    exit 1
  fi
  echo "[e08] deb ready: $found"
}

capture() {
  build_image
  if [ -z "$DEB_DIR" ] || ! ls "$DEB_DIR"/pi-web-desktop_*.deb >/dev/null 2>&1; then
    echo "No deb under ${DEB_DIR:-<unset>}; run '$0 deb' (with AITI_AI_DIR) or set AITI_E08_DEB_DIR." >&2
    exit 2
  fi
  if ! command -v ffmpeg >/dev/null 2>&1; then
    echo "ffmpeg is required on the host to convert the raw clips." >&2
    exit 2
  fi
  mkdir -p "$RUN_OUT"
  echo "[e08] recording clean-machine flow in Docker (4-5 min) ..."
  docker run --rm --shm-size=1g --name aiti-videos-e08 \
    -v "${DEB_DIR}:/deb:ro" \
    -v "${SCRIPT_DIR}:/scenario:ro" \
    -v "${RUN_OUT}:/out" \
    "$IMAGE" bash /scenario/run.sh
  local assets_dir="${VIDEO_DIR}/shared/assets"
  if [ ! -d "${assets_dir}" ]; then
    assets_dir="${VIDEO_DIR}/assets"
  fi
  mkdir -p "${assets_dir}/raw"
  shopt -s nullglob
  local clips=("${RUN_OUT}"/raw/*.mkv)
  if [ "${#clips[@]}" -eq 0 ]; then
    echo "[e08] no raw clips produced under ${RUN_OUT}/raw" >&2
    exit 1
  fi
  for f in "${clips[@]}"; do
    local base
    base="$(basename "$f" .mkv)"
    ffmpeg -y -loglevel error -i "$f" \
      -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -movflags +faststart -an \
      "${assets_dir}/raw/${base}.mp4"
    echo "[e08] wrote ${assets_dir}/raw/${base}.mp4"
  done
  echo "[e08] raw clips and transcript are in ${RUN_OUT}"
  echo "[e08] next: record the Video Studio scene (include steps record film-src/{intro,outro} automatically)."
}


case "${1:-image}" in
  image) build_image ;;
  deb) build_deb ;;
  capture) capture ;;
  all) build_image; build_deb; capture ;;
  *) echo "usage: $0 {image|deb|capture|all}" >&2; exit 2 ;;
esac
