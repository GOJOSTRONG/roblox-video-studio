#!/usr/bin/env python3
"""
Reusable Blender 5.3 Parallel Shard Renderer for GitHub Actions.

Usage inside Blender:
  blender -b "projects/<slug>/blender/<Scene>.blend" --python-exit-code 1 \
    -P scripts/render_blender_shard.py -- \
    --shard 0/20 --percent 67 --samples 12 --out shard-0.mp4
"""

import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import bpy


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    ap = argparse.ArgumentParser(description="Render one contiguous frame shard of a .blend into an MP4")
    ap.add_argument("--shard", required=True, help="0-based shard spec like 0/20")
    ap.add_argument("--percent", type=int, default=67, help="Render resolution percentage (67=724x1286 -> Lanczos 1080p)")
    ap.add_argument("--samples", type=int, default=12, help="Cycles max samples (adaptive + OIDN denoising)")
    ap.add_argument("--out", required=True, help="Output shard MP4 path")
    ap.add_argument("--max-frames", type=int, default=0, help="Optional cap for local smoke tests (0 = full shard)")
    return ap.parse_args(argv)


def main():
    args = parse_args()
    idx_s, total_s = args.shard.split("/")
    shard_idx = int(idx_s)
    total_shards = int(total_s)
    assert 0 <= shard_idx < total_shards, f"Invalid shard {args.shard}"

    s = bpy.context.scene
    r = s.render
    total_frames = s.frame_end - s.frame_start + 1
    f_start = s.frame_start + (total_frames * shard_idx) // total_shards
    f_end = s.frame_start + (total_frames * (shard_idx + 1)) // total_shards - 1
    if args.max_frames > 0:
        f_end = min(f_end, f_start + args.max_frames - 1)
    n_frames = f_end - f_start + 1

    r.resolution_percentage = args.percent
    r.use_persistent_data = True
    r.use_sequencer = False
    r.image_settings.file_format = "PNG"
    r.threads_mode = "AUTO"

    if r.engine == "CYCLES":
        s.cycles.device = "CPU"
        s.cycles.samples = args.samples
        s.cycles.use_denoising = True
        s.cycles.use_adaptive_sampling = True
        s.cycles.adaptive_threshold = 0.04
        s.cycles.max_bounces = 2
        s.cycles.diffuse_bounces = 1
        s.cycles.glossy_bounces = 1
        s.cycles.transmission_bounces = 2
        s.cycles.transparent_max_bounces = 4
        s.cycles.volume_bounces = 0
        s.cycles.sample_clamp_indirect = 4.0

    out_mp4 = Path(args.out).resolve()
    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    tmp_dir = Path(tempfile.mkdtemp(prefix=f"blender_shard_{shard_idx}_"))

    print(
        f"[shard {shard_idx}/{total_shards}] Rendering frames {f_start}..{f_end} ({n_frames} frames) "
        f"at {args.percent}% ({int(r.resolution_x * args.percent / 100)}x{int(r.resolution_y * args.percent / 100)}), "
        f"{args.samples} Cycles samples, {r.fps} fps",
        flush=True,
    )

    t0 = time.time()
    try:
        for i, f in enumerate(range(f_start, f_end + 1), 1):
            s.frame_set(f)
            r.filepath = str(tmp_dir / f"{f:05d}.png")
            bpy.ops.render.render(write_still=True)
            if i == 1 or i % 10 == 0 or i == n_frames:
                elapsed = time.time() - t0
                spf = elapsed / i
                eta = spf * (n_frames - i)
                print(
                    f"[shard {shard_idx}/{total_shards}] Frame {f} ({i}/{n_frames}) | "
                    f"{spf:.2f}s/frame | elapsed {elapsed/60:.1f}m | ETA {eta/60:.1f}m",
                    flush=True,
                )

        vf = (
            f"scale={r.resolution_x}:{r.resolution_y}:flags=lanczos,"
            f"setsar=1,format=yuv420p"
            if args.percent != 100
            else "setsar=1,format=yuv420p"
        )
        cmd = [
            "ffmpeg", "-nostdin", "-y", "-v", "error",
            "-framerate", str(r.fps),
            "-start_number", str(f_start),
            "-i", str(tmp_dir / "%05d.png"),
            "-vf", vf,
            "-r", str(r.fps),
            "-vsync", "cfr",
            "-c:v", "libx264", "-crf", "15", "-preset", "medium",
            "-pix_fmt", "yuv420p",
            str(out_mp4),
        ]
        subprocess.run(cmd, check=True)

        probe_raw = subprocess.check_output(
            [
                "ffprobe", "-v", "error", "-select_streams", "v:0",
                "-count_frames", "-show_entries", "stream=width,height,pix_fmt,nb_read_frames",
                "-of", "json", str(out_mp4),
            ],
            text=True,
        )
        st = json.loads(probe_raw)["streams"][0]
        got_frames = int(st["nb_read_frames"])
        assert got_frames == n_frames, f"Expected {n_frames} frames, got {got_frames}"
        assert st["width"] == r.resolution_x and st["height"] == r.resolution_y, f"Unexpected res: {st}"
        print(
            f"[shard {shard_idx}/{total_shards}] DONE -> {out_mp4.name} "
            f"({got_frames} frames, {st['width']}x{st['height']}, {out_mp4.stat().st_size / 1e6:.2f} MB) "
            f"in {(time.time() - t0) / 60:.1f}m",
            flush=True,
        )
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


if __name__ == "__main__":
    main()
