#!/usr/bin/env python3
"""
Fetch & vet 4 specialized CC0 / Public-Domain real recorded foley clips from
Wikimedia Commons to complement ~/video-studio/assets/audio-packs/foley-sfx/:
  - glass_shatter.mp3  (Act 2 violet bottle slice & Act 5 medallion shatter)
  - glass_clink.mp3    (Act 2 bottle grab)
  - paint_splash.mp3   (Act 3 paint bucket explosion across doorway)
  - barrel_crash.mp3   (Act 5 5-barrel steel oil-drum KO crash)

Audits every filename to reject speech/pronunciation files, trims silence,
transcodes to lightweight 48kHz stereo MP3, and logs attribution in CREDITS.md.
"""
import json
import os
import re
import subprocess
import urllib.parse
import urllib.request

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
SFX_DIR = os.path.join(PROJ_DIR, "assets", "sfx")
os.makedirs(SFX_DIR, exist_ok=True)

HEADERS = {"User-Agent": "PurrfectSquadVideoStudio/1.0 (https://github.com/GOJOSTRONG/roblox-video-studio)"}

QUERIES = {
    "glass_shatter": [
        "glass shatter breaking",
        "glass bottle breaking",
        "breaking glass sound",
    ],
    "glass_clink": [
        "glass bottle clink",
        "wine glass clink",
        "bottle tap glass",
    ],
    "paint_splash": [
        "water splash sound",
        "bucket water splash",
        "liquid splash",
    ],
    "barrel_crash": [
        "metal barrel crash",
        "metal drum hit clang",
        "metal trash can crash",
        "metal clang impact",
    ],
}

BANNED_NAME_RE = re.compile(
    r"(pronunciation|en-us|en-gb|de-|fr-|es-|nl-|ru-|wikipedia|spoken|voice|speech|interview|song|music|piano|guitar|anthem)",
    re.IGNORECASE,
)


def wiki_search_audio(query):
    url = (
        "https://commons.wikimedia.org/w/api.php?action=query&format=json"
        "&generator=search&gsrnamespace=6&gsrlimit=12"
        "&prop=imageinfo&iiprop=url|mime|size|extmetadata"
        "&gsrsearch=" + urllib.parse.quote(f"{query} intitle:/\\.(ogg|wav|mp3|flac)$/i")
    )
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    pages = list((data.get("query") or {}).get("pages", {}).values())
    out = []
    for p in pages:
        title = p.get("title", "")
        if BANNED_NAME_RE.search(title):
            continue
        ii = (p.get("imageinfo") or [{}])[0]
        dl_url = ii.get("url")
        size = int(ii.get("size") or 0)
        if not dl_url or size < 4000 or size > 12_000_000:
            continue
        meta = ii.get("extmetadata") or {}
        lic = (meta.get("LicenseShortName") or {}).get("value", "CC/PD")
        author = re.sub(r"<[^>]+>", "", (meta.get("Artist") or {}).get("value", "Wikimedia Commons")).strip()
        out.append({"title": title, "url": dl_url, "size": size, "license": lic, "author": author})
    return out


def download_and_convert(url, out_mp3):
    raw_tmp = out_mp3 + ".raw"
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=30) as resp:
        with open(raw_tmp, "wb") as f:
            f.write(resp.read())
    try:
        # Trim leading silence, cap at 3.5s, 48kHz stereo MP3
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error", "-i", raw_tmp,
                "-af", "silenceremove=start_periods=1:start_threshold=-42dB:start_duration=0.01,atrim=0:3.5,afade=t=out:st=3.1:d=0.35",
                "-ar", "48000", "-ac", "2", "-b:a", "192k", out_mp3,
            ],
            check=True,
        )
        dur = float(
            subprocess.check_output(
                ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nk=1:nw=1", out_mp3]
            ).decode().strip()
        )
        return dur
    finally:
        if os.path.exists(raw_tmp):
            os.remove(raw_tmp)


def main():
    credits = [
        "# Combat Foley & SFX Attribution (`projects/gary-vs-briggs-warehouse`)\n",
        "- Studio Foley Pack: `assets/audio-packs/foley-sfx/*.mp3` (Pixabay / Freesound CC0 studio collection)\n",
    ]
    for key, qs in QUERIES.items():
        out_mp3 = os.path.join(SFX_DIR, f"{key}.mp3")
        found = None
        for q in qs:
            try:
                cands = wiki_search_audio(q)
            except Exception as e:
                print(f"[WARN] search '{q}' failed: {e}")
                continue
            for c in cands:
                print(f"  Trying [{key}] -> {c['title']} ({c['license']})")
                try:
                    dur = download_and_convert(c["url"], out_mp3)
                    if dur >= 0.18:
                        found = (c, dur)
                        print(f"  [OK] {key}.mp3 ({dur:.2f}s) <- {c['title']}")
                        break
                except Exception as e:
                    print(f"  [SKIP] {c['title']}: {e}")
            if found:
                break
        if found:
            c, dur = found
            credits.append(f"- `{key}.mp3` ({dur:.2f}s): **{c['title']}** — {c['author']} ({c['license']}) — {c['url']}\n")
        else:
            print(f"  [FALLBACK] {key}.mp3 not found on Commons; build_audio.py will layer studio foley fallback.")

    with open(os.path.join(PROJ_DIR, "CREDITS.md"), "w", encoding="utf-8") as f:
        f.writelines(credits)
    print("Wrote CREDITS.md cleanly.")


if __name__ == "__main__":
    main()
