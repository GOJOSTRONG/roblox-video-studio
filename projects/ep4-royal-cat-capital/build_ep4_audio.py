#!/usr/bin/env python3
"""
Episode 4 Voiceover + High-Dopamine 144 BPM BGM + Real PurrfectHarvest SFX Master Builder.

1. Synthesizes timed Edge TTS voiceover from script-timed-ep4.json (+ chipmunk sparkle)
2. Normalizes phonetic C.P.S. -> CPS in vo-words-ep4.json & export/subtitles/ep4-royal-cat-capital.srt
3. Generates 144 BPM Hyper-Phonk / Kawaii Future-Bass Dopamine BGM locked to the exact silence drop & HUSS! beat
4. Layers real PurrfectHarvest_Promo SFX + studio SFX kit, masters to -14 LUFS, and hard-zeros the 0.55s silence drop!
"""
import array
import json
import os
import re
import subprocess
import sys
import wave
import numpy as np

STUDIO_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
AUDIO_DIR = os.path.join(PROJ_DIR, "assets", "audio")
os.makedirs(AUDIO_DIR, exist_ok=True)

TTS_SCRIPT = os.path.join(STUDIO_DIR, ".agents", "skills", "edge-tts-voiceover", "scripts", "tts_timed.py")
DOPAMINE_GEN = os.path.join(STUDIO_DIR, "scripts", "generate_dopamine_bgm.py")
SUITE_SFX = os.path.join(STUDIO_DIR, ".agents", "skills", "roblox-shorts-skill-suite", "template", "audio", "sfx-kit")
PROMO_SFX = os.path.join(STUDIO_DIR, "PurrfectHarvest_Promo", "Assets", "Audio")

SCRIPT_JSON = os.path.join(PROJ_DIR, "script-timed-ep4.json")
VO_RAW = os.path.join(AUDIO_DIR, "vo-ep4-raw.wav")
VO_CHIP = os.path.join(AUDIO_DIR, "vo-ep4-chipmunk.wav")
WORDS_JSON = os.path.join(AUDIO_DIR, "vo-words-ep4.json")
SRT_OUT = os.path.join(STUDIO_DIR, "export", "subtitles", "ep4-royal-cat-capital.srt")
BGM_WAV = os.path.join(AUDIO_DIR, "ep4-dopamine-bgm.wav")
MIX_RAW = os.path.join(AUDIO_DIR, "ep4-master-raw.wav")
MIX_OUT = os.path.join(AUDIO_DIR, "ep4-master-mix.wav")
SR = 48000


def find_ffmpeg():
    try:
        subprocess.run(["ffmpeg", "-version"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
        return "ffmpeg"
    except Exception:
        base = os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "WinGet", "Packages")
        for r, _, files in os.walk(base):
            if "ffmpeg.exe" in files:
                return os.path.join(r, "ffmpeg.exe")
    raise RuntimeError("ffmpeg not found")


FFMPEG = find_ffmpeg()
os.environ["PATH"] = os.path.dirname(FFMPEG) + os.pathsep + os.environ.get("PATH", "")


def load_wav(path):
    with wave.open(path, "rb") as w:
        sr, ch, nf = w.getframerate(), w.getnchannels(), w.getnframes()
        raw = np.frombuffer(w.readframes(nf), dtype="<i2").astype(np.float32) / 32768.0
    data = np.stack([raw, raw], axis=1) if ch == 1 else raw.reshape(-1, ch)[:, :2]
    if sr != SR:
        new_n = int(round(len(data) * SR / sr))
        t0, t1 = np.linspace(0, 1, len(data)), np.linspace(0, 1, new_n)
        data = np.stack([np.interp(t1, t0, data[:, 0]), np.interp(t1, t0, data[:, 1])], axis=1)
    return data


def clean_caption(t):
    t = re.sub(r"\bC\.P\.S\.?", "CPS", t)
    t = re.sub(r"\bV\.I\.P\.?", "VIP", t)
    return t


def main():
    print("[1/4] Synthesizing Episode 4 energetic voiceover...", flush=True)
    subprocess.run([
        sys.executable, TTS_SCRIPT, SCRIPT_JSON,
        "--out-wav", VO_RAW, "--out-json", WORDS_JSON, "--out-srt", SRT_OUT, "--concurrency", "4"
    ], check=True)

    # Apply crisp 1.09x chipmunk sparkle matching Mayor Gary's series voice!
    subprocess.run([
        FFMPEG, "-y", "-v", "error", "-i", VO_RAW,
        "-af", "asetrate=48000*1.09,aresample=48000,atempo=0.91743119",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", VO_CHIP,
    ], check=True)

    # Normalize phonetic C.P.S. -> CPS in JSON & SRT
    with open(WORDS_JSON, encoding="utf-8") as f:
        wd = json.load(f)
    for seg in wd["segments"]:
        if "text" in seg:
            seg["text"] = clean_caption(seg["text"])
    for w in wd.get("words", []):
        if "text" in w:
            w["text"] = clean_caption(w["text"])
    with open(WORDS_JSON, "w", encoding="utf-8") as f:
        json.dump(wd, f, indent=2, ensure_ascii=False)
    with open(SRT_OUT, encoding="utf-8") as f:
        srt_txt = f.read()
    with open(SRT_OUT, "w", encoding="utf-8") as f:
        f.write(clean_caption(srt_txt))

    sm = {s["id"]: s for s in wd["segments"]}
    vo = load_wav(VO_CHIP)
    n_samples = len(vo)
    dur = n_samples / SR
    drop_s0, drop_s1 = sm["drop"]["start"], sm["drop"]["end"]
    huss_s = sm["e4_13"]["start"]

    print("[2/4] Synthesizing 144 BPM Hyper-Phonk / Kawaii Future-Bass Dopamine BGM...", flush=True)
    subprocess.run([
        sys.executable, DOPAMINE_GEN,
        "--out", BGM_WAV,
        "--duration", f"{dur:.3f}",
        "--silence-start", f"{drop_s0:.3f}",
        "--silence-end", f"{drop_s1:.3f}",
        "--huss-start", f"{huss_s:.3f}",
        "--bpm", "144",
    ], check=True)

    print("[3/4] Mixing Voiceover + Dopamine BGM + Official PurrfectHarvest Game SFX...", flush=True)
    bgm = load_wav(BGM_WAV)
    if len(bgm) < n_samples:
        bgm = np.pad(bgm, ((0, n_samples - len(bgm)), (0, 0)))
    bgm = bgm[:n_samples]

    # Dynamic ducking: keep dopamine beat punchy & exciting (-12 dB under voice, surging cleanly in gaps & Super-Drop!)
    t_arr = np.arange(n_samples, dtype=np.float32) / SR
    vo_env = np.abs(vo[:, 0])
    win = int(SR * 0.12)
    smooth_env = np.convolve(vo_env, np.ones(win, dtype=np.float32) / win, mode="same")
    bgm_gain = np.where(smooth_env > 0.015, 0.28, 0.44).astype(np.float32)
    # Extra dopamine punch right on the Super-Drop explosion!
    bgm_gain[t_arr >= drop_s1] *= 1.18
    bgm_gain = np.convolve(bgm_gain, np.ones(win, dtype=np.float32) / win, mode="same")
    bgm *= bgm_gain[:, None]

    sfx = np.zeros((n_samples, 2), dtype=np.float32)

    def put_sfx(folder, fname, at_s, gain=0.45):
        p = os.path.join(folder, fname)
        if not os.path.exists(p):
            return
        d = load_wav(p)
        pk = max(0.001, float(np.max(np.abs(d))))
        d = (d / pk) * gain
        i0 = int(round(at_s * SR))
        i1 = min(n_samples, i0 + len(d))
        if i1 > i0 and i0 >= 0:
            sfx[i0:i1] += d[: i1 - i0]

    # Official PurrfectHarvest_Promo SFX + Studio Kit hits!
    put_sfx(SUITE_SFX, "whoosh-1.wav", sm["e4_01"]["start"], 0.36)
    put_sfx(SUITE_SFX, "hit.wav", sm["e4_01"]["start"] + 2.8, 0.44)
    put_sfx(SUITE_SFX, "snap.wav", sm["e4_02"]["start"] + 0.3, 0.36)
    put_sfx(PROMO_SFX, "HatchTextShine.wav", sm["e4_03"]["start"] + 1.8, 0.40)
    put_sfx(SUITE_SFX, "camera.wav", sm["e4_04"]["start"] + 0.3, 0.34)
    put_sfx(SUITE_SFX, "pop.wav", sm["e4_05"]["start"] + 0.25, 0.34)
    put_sfx(SUITE_SFX, "ting.wav", sm["e4_06"]["start"] + 1.4, 0.38)
    put_sfx(PROMO_SFX, "CatMeow_Kitten.wav", sm["e4_06"]["end"] - 0.8, 0.42)
    put_sfx(PROMO_SFX, "HatchFakeoutPulse.wav", sm["e4_07"]["start"] + 2.0, 0.46)
    put_sfx(SUITE_SFX, "pop.wav", sm["e4_08"]["start"] + 2.6, 0.40)
    # Riser leading straight into the 0.55s silence vacuum!
    riser_p = os.path.join(PROMO_SFX, "HatchTensionRiser.wav")
    if os.path.exists(riser_p):
        r_len = len(load_wav(riser_p)) / SR
        put_sfx(PROMO_SFX, "HatchTensionRiser.wav", max(0.0, drop_s0 - r_len), 0.38)

    # SUPER-DROP DETONATION!
    put_sfx(PROMO_SFX, "HatchShatterBoom.wav", sm["e4_10"]["start"], 0.62)
    put_sfx(PROMO_SFX, "HatchTextExplode.wav", sm["e4_10"]["start"] + 0.08, 0.48)
    put_sfx(PROMO_SFX, "HatchFanfare_High.wav", sm["e4_11"]["start"] + 0.25, 0.46)
    put_sfx(PROMO_SFX, "CatMeow_Mystic.wav", sm["e4_11"]["start"] + 1.4, 0.42)
    put_sfx(SUITE_SFX, "whoosh-2.wav", sm["e4_12"]["start"] + 0.3, 0.38)
    put_sfx(PROMO_SFX, "HatchTextShine.wav", sm["e4_12"]["start"] + 2.2, 0.38)

    # 3-hit HUSS! HUSS! HUSS!
    hdur = max(0.9, sm["e4_13"]["end"] - huss_s)
    for k, wf in enumerate(("whoosh-1.wav", "whoosh-2.wav", "whoosh-3.wav")):
        put_sfx(SUITE_SFX, wf, huss_s + k * (hdur / 3.1), 0.50)
        put_sfx(SUITE_SFX, "hit.wav", huss_s + k * (hdur / 3.1) + 0.03, 0.36)

    put_sfx(PROMO_SFX, "CatPurr_Soft.wav", sm["e4_14"]["start"] + 1.2, 0.42)
    put_sfx(SUITE_SFX, "whoosh-3.wav", sm["e4_15"]["start"] + 2.0, 0.42)
    put_sfx(SUITE_SFX, "break.wav", sm["e4_15"]["start"] + 2.6, 0.44)
    put_sfx(SUITE_SFX, "pop.wav", sm["e4_16"]["start"] + 1.4, 0.44)
    put_sfx(SUITE_SFX, "snap.wav", sm["e4_16"]["start"] + 2.6, 0.42)
    put_sfx(SUITE_SFX, "whoosh-3.wav", sm["e4_16"]["end"] - 0.8, 0.46)
    put_sfx(SUITE_SFX, "camera.wav", sm["e4_17"]["start"] + 1.6, 0.36)
    put_sfx(PROMO_SFX, "CatMeow_Kitten.wav", sm["e4_17"]["end"] - 1.2, 0.38)

    # Enforce hard digital zero silence across drop window on ALL buses!
    d0 = max(0, int(round((drop_s0 - 0.02) * SR)))
    d1 = min(n_samples, int(round((drop_s1 + 0.01) * SR)))
    vo[d0:d1] = 0.0
    bgm[d0:d1] = 0.0
    sfx[d0:d1] = 0.0

    mix = np.tanh((vo * 1.15 + bgm + sfx) * 1.05) * 0.92
    with wave.open(MIX_RAW, "wb") as wf:
        wf.setparams((2, 2, SR, n_samples, "NONE", "NONE"))
        wf.writeframes(np.clip(mix * 32767.0, -32767, 32767).astype("<i2").tobytes())

    print("[4/4] Mastering Episode 4 audio to -14 LUFS...", flush=True)
    subprocess.run([
        FFMPEG, "-loglevel", "error", "-y", "-i", MIX_RAW,
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_OUT,
    ], check=True)

    # Re-zero silence window after loudnorm so the 0.55s vacuum stays 100% silent!
    final = load_wav(MIX_OUT)
    final[d0:d1] = 0.0
    with wave.open(MIX_OUT, "wb") as wf:
        wf.setparams((2, 2, SR, len(final), "NONE", "NONE"))
        wf.writeframes(np.clip(final * 32767.0, -32767, 32767).astype("<i2").tobytes())

    print(f"[DONE] Episode 4 Master Audio -> {MIX_OUT} ({dur:.2f}s, 144 BPM Dopamine BGM, zeroed drop {drop_s0:.2f}..{drop_s1:.2f}s)")


if __name__ == "__main__":
    main()
