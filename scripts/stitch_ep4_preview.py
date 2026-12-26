#!/usr/bin/env python3
"""Stitch Episode 4's 32 preview shards + matching 8 audio clips + rebased ASS captions into 30s 60fps MP4."""
import argparse, json, subprocess
from pathlib import Path


def build_ep4_preview_clips(timing_path):
    timing = json.loads(Path(timing_path).read_text(encoding="utf-8"))
    seg = {s["id"]: s for s in timing["script"]}
    drops = timing["drops"]
    dur_total = float(timing["duration"])
    c = lambda t: max(0.0, min(dur_total, round(float(t), 2)))
    return [
        ("doors_pack_walkin",    c(seg["e4_s01_doors"]["start"] + 1.2), c(seg["e4_s01_pack"]["start"] + 2.8)),
        ("retest_e12_crack",     c(seg["e4_s05_e12"]["start"] + 0.4),   c(seg["e4_s05_e12"]["end"])),
        ("crystal_shatter_seal", c(drops["crystal"][0]),                c(drops["crystal"][1] + 3.55)),
        ("two_finger_catch",     c(seg["e4_s09_catch"]["start"] - 0.3), c(seg["e4_s09_surge"]["start"] + 1.2)),
        ("halberd_vault_flip",   c(seg["e4_s10_sweep"]["end"] - 1.2),   c(seg["e4_s10_vault"]["start"] + 2.6)),
        ("storm_vs_palm_qi",     c(drops["counter"][0]),                c(seg["e4_s12_shatter"]["start"] + 1.8)),
        ("chairman_balcony",     c(seg["e4_s14_heir"]["start"] + 0.4),  c(seg["e4_s14_heir"]["start"] + 3.2)),
        ("midnight_tom_warning", c(seg["e4_s16_tom"]["end"] - 3.4),     c(seg["e4_s16_tom"]["end"])),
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


def rebase_ass(src_ass, dst_ass, clips):
    lines = Path(src_ass).read_text(encoding="utf-8").splitlines()
    out = [ln for ln in lines if not ln.startswith("Dialogue:")]
    offset = 0.0
    for _, a, b in clips:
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
    ap.add_argument("--timing", required=True)
    ap.add_argument("--shards", type=int, default=32)
    ap.add_argument("--audio", required=True)
    ap.add_argument("--ass", required=True)
    ap.add_argument("--fonts-dir", required=True)
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    clips = build_ep4_preview_clips(args.timing)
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

    filter_parts, concat_ins = [], []
    for idx, (_, a, b) in enumerate(clips):
        d = b - a
        fi = min(0.04, d * 0.1)
        fo = min(0.04, d * 0.1)
        filter_parts.append(
            f"[0:a]atrim=start={a:.4f}:end={b:.4f},asetpts=PTS-STARTPTS,"
            f"afade=t=in:st=0:d={fi:.3f},afade=t=out:st={d-fo:.3f}:d={fo:.3f}[a{idx}]"
        )
        concat_ins.append(f"[a{idx}]")
    fc = ";".join(filter_parts) + f";{''.join(concat_ins)}concat=n={len(clips)}:v=0:a=1," \
         "aresample=192000,alimiter=limit=-2.8dB:attack=1:release=60:level=disabled,aresample=48000[aout]"

    preview_aac = out_mp4.parent / "preview_audio.m4a"
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error",
        "-i", args.audio, "-filter_complex", fc, "-map", "[aout]",
        "-c:a", "aac", "-b:a", "256k", "-ar", "48000", str(preview_aac),
    ], check=True)

    preview_ass = out_mp4.parent / "preview.ass"
    rebase_ass(args.ass, preview_ass, clips)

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

    tot_s = sum(b - a for _, a, b in clips)
    print(f"[EP4 PREVIEW STITCH OK] {out_mp4} ({out_mp4.stat().st_size/1e6:.2f} MB, {tot_s:.2f}s @ fps={fps_rate})", flush=True)


if __name__ == "__main__":
    main()
