#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
DESKTOP_DIR="$PROJECT_ROOT/client/public/sequences/spiess/desktop"
MOBILE_DIR="$PROJECT_ROOT/client/public/sequences/spiess/mobile"

mkdir -p "$DESKTOP_DIR" "$MOBILE_DIR"

python3 - "$DESKTOP_DIR" "$MOBILE_DIR" <<'PYEOF'
import sys, math
from PIL import Image, ImageDraw

desktop_dir = sys.argv[1]
mobile_dir = sys.argv[2]

GOLD = (200, 169, 81)
BLACK = (0, 0, 0)

def gen_frames(out_dir, w, h, count, radius, circle_r):
    for i in range(count):
        img = Image.new("RGB", (w, h), BLACK)
        draw = ImageDraw.Draw(img)
        angle = 2 * math.pi * i / count
        cx = w // 2 + int(radius * math.cos(angle))
        cy = h // 2 + int(radius * math.sin(angle))
        draw.ellipse(
            [cx - circle_r, cy - circle_r, cx + circle_r, cy + circle_r],
            fill=GOLD,
        )
        # subtle ring trail
        for j in range(1, 4):
            trail_angle = angle - j * 0.15
            tx = w // 2 + int(radius * math.cos(trail_angle))
            ty = h // 2 + int(radius * math.sin(trail_angle))
            alpha = max(0, 255 - j * 70)
            trail_r = circle_r - j * 8
            if trail_r > 0:
                draw.ellipse(
                    [tx - trail_r, ty - trail_r, tx + trail_r, ty + trail_r],
                    outline=(*GOLD, alpha) if img.mode == "RGBA" else GOLD,
                    width=2,
                )
        fname = f"{out_dir}/frame-{i+1:03d}.webp"
        img.save(fname, "WEBP", quality=80)
    print(f"  {count} frames -> {out_dir}")

print("Desktop (150 frames, 1920x1080)...")
gen_frames(desktop_dir, 1920, 1080, 150, radius=160, circle_r=60)

print("Mobile (75 frames, 1080x1080)...")
gen_frames(mobile_dir, 1080, 1080, 75, radius=120, circle_r=48)

print("Done.")
PYEOF

echo ""
echo "=== Size Report ==="
echo -n "Desktop: "; du -sh "$DESKTOP_DIR" | cut -f1
echo -n "Mobile:  "; du -sh "$MOBILE_DIR" | cut -f1
echo ""
echo "Desktop frame count: $(ls "$DESKTOP_DIR"/frame-*.webp 2>/dev/null | wc -l | tr -d ' ')"
echo "Mobile frame count:  $(ls "$MOBILE_DIR"/frame-*.webp 2>/dev/null | wc -l | tr -d ' ')"
