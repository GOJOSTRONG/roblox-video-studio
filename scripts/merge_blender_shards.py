#!/usr/bin/env python3
"""
Merge 20 Blender shard MP4s (mix of GitHub Actions ZIPs and local/Colab MP4s)
with the prepared -14 LUFS master-mix.wav and burn native 1080x1920 Lilita One
active-word karaoke ASS captions.

Usage:
  python merge_blender_shards.py --src export/ep1-carry-my-bags --slug carry-my-bags-ep1-real-world
"""

import argparse
import json
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path


def probe_video(path):
    raw = subprocess.check_output(
        [
            "ffprobe", "-v", "error", "-select_streams", "v:0",
            "-count_frames", "-show_entries",
            "stream=codec_name,width,height,pix_fmt,r_frame_rate,nb_read_frames,duration",
            "-of", "json", str(path),
        ],
        text=True,
    )
    return json.loads(raw)["streams"][0]


def probe_all(path):
    raw = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration,size",
            "-show_entries", "stream=codec_type,codec_name,width,height,pix_fmt,r_frame_rate,sample_rate,channels",
            "-of", "json", str(path),
        ],
        text=True,
    )
    return json.loads(raw)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True, help="Folder containing shard zips/mp4s and prep zip")
    ap.add_argument("--slug", required=True, help="Episode output slug (e.g. carry-my-bags-ep1-real-world)")
    ap.add_argument("--shards", type=int, default=20)
    ap.add_argument("--expected-frames", type=int, default=5205)
    ap.add_argument("--keep-work", action="store_true")
    args = ap.parse_args()

    repo = Path(__file__).resolve().parent.parent
    src = Path(args.src).resolve()
    work = src / "_merge_work"
    if work.exists():
        shutil.rmtree(work)
    work.mkdir(parents=True)

    # 1. Unzip all .zip artifacts into _merge_work/<stem>
    for zf in sorted(src.glob("*.zip")):
        sub = work / zf.stem
        sub.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(zf) as z:
            z.extractall(sub)
        print(f"[unzip] {zf.name} -> {sub.name}", flush=True)

    # 2. Locate and verify all N shards in exact order 0..N-1
    shards = []
    total_frames = 0
    for i in range(args.shards):
        candidates = [
            src / f"shard-{i}.mp4",
            work / f"blender-shard-{i}" / f"shard-{i}.mp4",
        ] + sorted(work.rglob(f"shard-{i}.mp4"))
        found = next((p for p in candidates if p.exists()), None)
        if found is None:
            raise FileNotFoundError(f"Missing shard-{i}.mp4 in {src}")
        st = probe_video(found)
        nf = int(st["nb_read_frames"])
        total_frames += nf
        assert st["width"] == 1080 and st["height"] == 1920, f"Bad resolution on shard {i}: {st}"
        assert st["pix_fmt"] == "yuv420p", f"Bad pix_fmt on shard {i}: {st}"
        shards.append(found)
        print(
            f"  [shard {i:02d}] {nf:3d}f | {st['width']}x{st['height']} {st['pix_fmt']} | "
            f"{found.stat().st_size / 1e6:5.2f} MB | {found.relative_to(src)}",
            flush=True,
        )

    print(f"[ok] All {args.shards} shards verified: {total_frames} total frames", flush=True)
    if args.expected_frames > 0:
        assert total_frames == args.expected_frames, f"Expected {args.expected_frames} frames, got {total_frames}"

    # 3. Locate master-mix.wav, .ass, .srt
    audio = next(work.rglob("master-mix.wav"))
    ass_src = next(work.rglob("*.ass"))
    srt_src = next(work.rglob("*.srt"))
    print(f"[audio] {audio.relative_to(work)} ({audio.stat().st_size / 1e6:.2f} MB)", flush=True)
    print(f"[subs]  ASS={ass_src.name} | SRT={srt_src.name}", flush=True)

    # Copy subtitles into canonical export/subtitles/
    sub_out_dir = repo / "export" / "subtitles"
    sub_out_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy2(srt_src, sub_out_dir / f"{args.slug}.srt")
    shutil.copy2(ass_src, sub_out_dir / f"{args.slug}.ass")

    # Write concat.txt with forward slashes
    concat_file = work / "concat.txt"
    lines = []
    for p in shards:
        escaped = p.as_posix().replace("'", "'\\''")
        lines.append(f"file '{escaped}'")
    concat_file.write_text("\n".join(lines) + "\n", encoding="utf-8")

    out_dir = repo / "export" / "shorts-9x16"
    out_dir.mkdir(parents=True, exist_ok=True)
    clean_mp4 = out_dir / f"{args.slug}-clean.mp4"
    final_mp4 = out_dir / f"{args.slug}.mp4"

    # 4. Lossless video concat + AAC 192k 48kHz audio mux -> clean MP4
    print(f"[mux] Building clean MP4 -> {clean_mp4}", flush=True)
    subprocess.run(
        [
            "ffmpeg", "-nostdin", "-y", "-v", "error",
            "-f", "concat", "-safe", "0", "-i", str(concat_file),
            "-i", str(audio),
            "-map", "0:v:0", "-map", "1:a:0",
            "-c:v", "copy",
            "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
            "-shortest", "-movflags", "+faststart",
            str(clean_mp4),
        ],
        check=True,
    )

    # 5. Burn native 1080x1920 Lilita One karaoke ASS captions (cwd trick avoids Windows C:\ escaping bugs)
    burn_dir = work / "burn"
    fonts_dir = burn_dir / "fonts"
    fonts_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy2(ass_src, burn_dir / "karaoke.ass")
    for font_file in (repo / "assets" / "fonts").glob("*.ttf"):
        shutil.copy2(font_file, fonts_dir / font_file.name)

    print(f"[burn] Burning native 1080x1920 Lilita One karaoke captions -> {final_mp4}", flush=True)
    subprocess.run(
        [
            "ffmpeg", "-nostdin", "-y", "-v", "error",
            "-i", str(clean_mp4),
            "-vf", "ass=karaoke.ass:fontsdir=fonts",
            "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p",
            "-c:a", "copy",
            "-movflags", "+faststart",
            str(final_mp4),
        ],
        cwd=str(burn_dir),
        check=True,
    )

    # Also copy final MP4 + clean MP4 right into src folder for easy user access
    shutil.copy2(final_mp4, src / f"{args.slug}.mp4")
    shutil.copy2(clean_mp4, src / f"{args.slug}-clean.mp4")

    # 6. Full ffprobe + EBU R128 loudness & true-peak check
    info = probe_all(final_mp4)
    v_st = next(s for s in info["streams"] if s["codec_type"] == "video")
    a_st = next(s for s in info["streams"] if s["codec_type"] == "audio")
    dur = float(info["format"]["duration"])
    size_mb = int(info["format"]["size"]) / 1e6
    print("\n=== FINAL MP4 FFPROBE VERIFICATION ===", flush=True)
    print(f"File:       {final_mp4}", flush=True)
    print(f"Duration:   {dur:.3f}s | Size: {size_mb:.2f} MB", flush=True)
    print(f"Video:      {v_st['codec_name']} {v_st['width']}x{v_st['height']} {v_st['pix_fmt']} @ {v_st['r_frame_rate']} fps", flush=True)
    print(f"Audio:      {a_st['codec_name']} {a_st['sample_rate']} Hz ({a_st['channels']} ch)", flush=True)
    assert v_st["width"] == 1080 and v_st["height"] == 1920 and v_st["pix_fmt"] == "yuv420p"
    assert a_st["codec_name"] == "aac" and int(a_st["sample_rate"]) == 48000

    ebur = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(final_mp4), "-af", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    )
    print("\n=== EBU R128 LOUDNESS & TRUE PEAK ===", flush=True)
    for ln in ebur.stderr.splitlines()[-14:]:
        print(ln, flush=True)

    # Extract 6 visual QC frames from the final captioned MP4 (including shard boundaries & karaoke captions!)
    qc_dir = repo / "projects" / args.slug / "qc"
    qc_dir.mkdir(parents=True, exist_ok=True)
    qc_sheet = qc_dir / "final-mp4-qc-sheet.png"
    sample_times = [2.5, 20.98, 52.1, 74.0, 141.0, 162.8]
    thumbs = []
    for idx, ts in enumerate(sample_times):
        t_img = work / f"qc_{idx}.png"
        subprocess.run(
            ["ffmpeg", "-nostdin", "-y", "-v", "error", "-ss", f"{ts:.2f}", "-i", str(final_mp4),
             "-frames:v", "1", "-vf", "scale=360:640", str(t_img)],
            check=True,
        )
        thumbs.append(t_img)
    subprocess.run(
        [
            "ffmpeg", "-nostdin", "-y", "-v", "error",
            "-i", str(work / "qc_%d.png"),
            "-vf", "tile=3x2:padding=6:margin=8:color=0x0b1018",
            "-frames:v", "1", str(qc_sheet),
        ],
        check=True,
    )
    print(f"\n[qc] Saved final MP4 visual verification sheet -> {qc_sheet}", flush=True)

    if not args.keep_work:
        shutil.rmtree(work, ignore_errors=True)
    print("[DONE] Episode merge and verification complete!", flush=True)


if __name__ == "__main__":
    main()
