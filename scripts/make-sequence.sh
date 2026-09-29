#!/usr/bin/env bash
set -euo pipefail

# Extract frames from a source video for the "Vom Spieß zum Teller" scroll-scrub sequence.
# Usage: ./make-sequence.sh <source-video>

if [ $# -lt 1 ]; then
  echo "Usage: $0 <source-video>"
  echo "Example: $0 ~/Videos/spiess-360.mp4"
  exit 1
fi

SOURCE="$1"
if [ ! -f "$SOURCE" ]; then
  echo "Error: File not found: $SOURCE"
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
DESKTOP_DIR="$PROJECT_ROOT/client/public/sequences/spiess/desktop"
MOBILE_DIR="$PROJECT_ROOT/client/public/sequences/spiess/mobile"

DESKTOP_W=1920
DESKTOP_FRAMES=150
MOBILE_W=1080
MOBILE_FRAMES=75
QUALITY=80
MAX_DESKTOP_MB=6
MAX_MOBILE_MB=2.5

mkdir -p "$DESKTOP_DIR" "$MOBILE_DIR"

# Probe source
DURATION=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$SOURCE")
FPS=$(ffprobe -v error -select_streams v:0 -show_entries stream=r_frame_rate -of csv=p=0 "$SOURCE" | bc -l)
TOTAL_FRAMES=$(echo "$DURATION * $FPS" | bc | cut -d. -f1)

echo "Source: $SOURCE"
echo "Duration: ${DURATION}s, FPS: $FPS, Total frames: $TOTAL_FRAMES"
echo ""

# Desktop: extract 150 evenly spaced frames
echo "=== Extracting Desktop frames ($DESKTOP_FRAMES @ ${DESKTOP_W}px wide) ==="
DESKTOP_STEP=$(echo "scale=6; $DURATION / $DESKTOP_FRAMES" | bc)
for i in $(seq 1 $DESKTOP_FRAMES); do
  PADDED=$(printf "%03d" "$i")
  TIMESTAMP=$(echo "scale=6; ($i - 1) * $DESKTOP_STEP" | bc)
  ffmpeg -y -loglevel error -ss "$TIMESTAMP" -i "$SOURCE" \
    -vf "scale=${DESKTOP_W}:-1" -frames:v 1 -c:v libwebp -quality $QUALITY \
    "$DESKTOP_DIR/frame-${PADDED}.webp"
done
echo "Desktop done."

# Mobile: extract 75 evenly spaced frames
echo "=== Extracting Mobile frames ($MOBILE_FRAMES @ ${MOBILE_W}px wide) ==="
MOBILE_STEP=$(echo "scale=6; $DURATION / $MOBILE_FRAMES" | bc)
for i in $(seq 1 $MOBILE_FRAMES); do
  PADDED=$(printf "%03d" "$i")
  TIMESTAMP=$(echo "scale=6; ($i - 1) * $MOBILE_STEP" | bc)
  ffmpeg -y -loglevel error -ss "$TIMESTAMP" -i "$SOURCE" \
    -vf "scale=${MOBILE_W}:-1" -frames:v 1 -c:v libwebp -quality $QUALITY \
    "$MOBILE_DIR/frame-${PADDED}.webp"
done
echo "Mobile done."

# Size report
echo ""
echo "=== Size Report ==="
DESKTOP_SIZE=$(du -sm "$DESKTOP_DIR" | cut -f1)
MOBILE_SIZE=$(du -sm "$MOBILE_DIR" | cut -f1)
echo "Desktop: ${DESKTOP_SIZE} MB (limit: ${MAX_DESKTOP_MB} MB)"
echo "Mobile:  ${MOBILE_SIZE} MB (limit: ${MAX_MOBILE_MB} MB)"

# Warn if over budget
if [ "$DESKTOP_SIZE" -gt "$MAX_DESKTOP_MB" ]; then
  echo "⚠  Desktop over budget! Reduce quality to 70:"
  echo "   Re-run with QUALITY=70 or resize frames"
fi

echo ""
echo "Desktop frame count: $(ls "$DESKTOP_DIR"/frame-*.webp 2>/dev/null | wc -l | tr -d ' ')"
echo "Mobile frame count:  $(ls "$MOBILE_DIR"/frame-*.webp 2>/dev/null | wc -l | tr -d ' ')"
