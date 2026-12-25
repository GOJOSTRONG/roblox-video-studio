#!/usr/bin/env python3
"""Stitch the 32 preview shards + matching 8 audio clips + rebased ASS karaoke captions into final preview MP4."""
import argparse, re, subprocess
from pathlib import Path

PREVIEW_CLIPS = [
    ("bow_and_vault",  38.90,  46.00),
    ("shield_split",   51.80,  55.20),
    ("shin_flurry",    62.90,  66.00),
    ("snap_pillar",   101.90, 105.50),
    ("palm_qi",       125.80, 129.40),
    ("cyan_catch",    140.40, 142.30),
    ("plum_slide_qi", 148.90, 151.10),
    ("low_qi_finale", 154.60, 160.10),
]


def parse_ass_time(ts):
    h, m, s = ts.strip().split(":")
    return int(h) * 3600 + int(m) * 60 + float(s)


def fmt_ass_time(sec):
    cs = max(0, int(round(sec * 100)))
    h, cs = divmod(cs, 360000)
    m, cs = divmod(cs, 6000)
    s, cs = divmod(cs, 100)
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def rebase_ass(src_ass, dst_ass):
    lines = Path(src_ass).read_text(encoding="utf-8").splitlines()
    out = []
    for ln in lines:
        if not ln.startswith("Dialogue:"):
            out.append(ln)
    offset = 0.0
    for _, a, b in PREVIEW_CLIPS:
        dur = b - a
        for ln in lines:
            if not ln.startswith("Dialogue:"):
                continue
            parts = ln.split(",", 9)
            st, en = parse_ass_time(parts[1]), parse_ass_time(parts[2])
            if en <= a or st >= b:
                continue
            nst = max(0.0, st - a) + offset
            nen = min(dur, en - a) + offset
            if nen - nst < 0.03:
                continue
            parts[1] = fmt_ass_time(nst)
            parts[2] = fmt_ass_time(nen)
            out.append(",".join(parts))
        offset += dur
    Path(dst_ass).write_text("\n".join(out) + "\n", encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--work-dir", required=True)
    ap.add_argument("--shards", type=int, default=32)
    ap.add_argument("--audio", required=True)
    ap.add_argument("--ass", required=True)
    ap.add_argument("--fonts-dir", required=True)
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    work = Path(args.work_dir).resolve()
    out_mp4 = Path(args.out).resolve()
    out_mp4.parent.mkdir(parents=True, exist_ok=True)

    concat_txt = out_mp4.parent / "preview_concat.txt"
    with open(concat_txt, "w", encoding="utf-8") as f:
        for i in range(args.shards):
            p = work / f"preview-shard-{i}" / f"preview-shard-{i}.mp4"
            assert p.exists() and p.stat().st_size > 1000, f"Missing preview shard: {p}"
            f.write(f"file '{p}'\n")

    fps_rate = subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=r_frame_rate", "-of", "default=noprint_wrappers=1:nokey=1",
        str(work / "preview-shard-0" / "preview-shard-0.mp4"),
    ]).decode().strip()

    filter_parts = []
    concat_ins = []
    for idx, (_, a, b) in enumerate(PREVIEW_CLIPS):
        d = b - a
        fi = min(0.04, d * 0.1)
        fo = min(0.04, d * 0.1)
        filter_parts.append(
            f"[0:a]atrim=start={a:.4f}:end={b:.4f},asetpts=PTS-STARTPTS,"
            f"afade=t=in:st=0:d={fi:.3f},afade=t=out:st={d-fo:.3f}:d={fo:.3f}[a{idx}]"
        )
        concat_ins.append(f"[a{idx}]")
    fc = ";".join(filter_parts) + f";{''.join(concat_ins)}concat=n={len(PREVIEW_CLIPS)}:v=0:a=1," \
         "aresample=192000,alimiter=limit=-2.8dB:attack=1:release=60:level=disabled,aresample=48000[aout]"

    preview_aac = out_mp4.parent / "preview_audio.m4a"
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error",
        "-i", args.audio, "-filter_complex", fc, "-map", "[aout]",
        "-c:a", "aac", "-b:a", "256k", "-ar", "48000", str(preview_aac),
    ], check=True)

    preview_ass = out_mp4.parent / "preview.ass"
    rebase_ass(args.ass, preview_ass)

    clean_mp4 = out_mp4.parent / "preview_clean.mp4"
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error",
        "-f", "concat", "-safe", "0", "-i", str(concat_txt),
        "-i", str(preview_aac), "-map", "0:v:0", "-map", "1:a:0",
        "-c:v", "copy", "-c:a", "copy", "-shortest", "-movflags", "+faststart", str(clean_mp4),
    ], check=True)

    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error",
        "-i", str(clean_mp4),
        "-vf", f"scale=1080:1920:flags=lanczos,ass='{preview_ass}':fontsdir='{args.fonts_dir}'",
        "-r", fps_rate, "-vsync", "cfr",
        "-c:v", "libx264", "-crf", "13", "-preset", "medium", "-pix_fmt", "yuv420p",
        "-c:a", "copy", "-movflags", "+faststart", str(out_mp4),
    ], check=True)

    print(f"[PREVIEW STITCH OK] {out_mp4} ({out_mp4.stat().st_size/1e6:.2f} MB, fps={fps_rate})", flush=True)


if __name__ == "__main__":
    main()
