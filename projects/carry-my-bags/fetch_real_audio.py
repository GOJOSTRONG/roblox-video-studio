#!/usr/bin/env python3
"""
Real Studio Foley SFX & Acoustic Music Fetcher for 'Carry My Bags (Part 1)'.

Uses Wikimedia Commons official MediaWiki API (CC0 / Public Domain / CC-BY
real recorded foley & acoustic/orchestral music) + preserves already-cached
Openverse/Freesound clips + copies 9 curated local studio MP3 hits.
Filters out pronunciation/spoken-article clips automatically and verifies
every downloaded clip via FFmpeg + ffprobe.
"""
import json
import os
import re
import shutil
import subprocess
import time
import urllib.parse
import urllib.request

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
SFX_DIR = os.path.join(PROJ_DIR, "assets", "sfx")
BGM_DIR = os.path.join(PROJ_DIR, "assets", "bgm")
BUNDLED_DIR = os.path.expanduser("~/.agents/skills/media-use/audio/assets/sfx")
os.makedirs(SFX_DIR, exist_ok=True)
os.makedirs(BGM_DIR, exist_ok=True)

HEADERS = {"User-Agent": "AntigravityVideoStudio/1.0 (https://github.com/GOJOSTRONG/roblox-video-studio)"}

BUNDLED_COPIES = [
    "impact-bass-1.mp3",
    "impact-bass-2.mp3",
    "riser.mp3",
    "whoosh-cinematic.mp3",
    "whoosh-short.mp3",
    "ping.mp3",
    "error.mp3",
    "glitch-1.mp3",
    "glitch-2.mp3",
]

# Reject spoken dictionary/Wikipedia voice recordings
BAD_TITLE_RE = re.compile(
    r"(^File:[a-z]{2}(-[a-z]{2})?[-_ ]|-article\.|pronunciation|spoken|wikipedia|librivox|speech|lecture|interview|reading|audiobook|poem|chapter)",
    re.IGNORECASE,
)

# (cue_name, search_queries_list, trim_sec)
FOLEY_SPECS = [
    ("portal_hum",      ["sci-fi hum drone", "electronic drone ambient"],                 8.0),
    ("mud_splash",      ["water splash puddle", "splash water"],                          2.4),
    ("bag_thud",        ["thud impact drop", "heavy drop sound"],                         2.0),
    ("mock_laugh",      ["laughing laughter", "evil laugh"],                              3.2),
    ("campfire",        ["campfire sound ambience", "fire crackling fireplace"],         14.0),
    ("cave_drip",       ["water drop drip", "dripping water"],                            8.0),
    ("metal_scrape",    ["sword metal scrape", "knife sharpen metal", "metal clang"],     5.5),
    ("coins_clink",     ["coins clinking", "coin drop metal", "coins sound"],             3.5),
    ("camera_shutter",  ["camera shutter click", "shutter slr camera"],                   2.0),
    ("alley_rain",      ["rain thunder steps", "heavy rain sound"],                      14.0),
    ("heavy_scrape",    ["metal drag scrape", "door creak heavy metal"],                  3.8),
    ("electric_spark",  ["electric spark zap", "electricity buzz crackle"],               2.8),
    ("lid_slam",        ["door slam heavy", "metal door shut"],                           2.4),
    ("gasp",            ["gasp breath", "sigh breath human"],                             2.0),
    ("morning_birds",   ["birds singing morning", "birdsong forest"],                    11.0),
    ("wind_chime",      ["wind chimes", "chime bell gentle"],                             6.0),
    ("whispers",        ["whispering crowd", "crowd murmur"],                             8.0),
    ("stone_footsteps", ["footsteps stone", "footsteps walking"],                         6.5),
    ("heartbeat",       ["heartbeat sound", "heart beat pulse"],                          8.0),
    ("heavy_breathing", ["heavy breathing", "breathing panting"],                         5.0),
    ("stone_impact",    ["punch hit impact", "rock hit smash"],                           2.0),
    ("fire_roar",       ["fire roar flames", "bonfire blaze"],                            9.0),
    ("rock_crack",      ["rock breaking smash", "stone crumble crack"],                   3.5),
    ("war_horn",        ["horn medieval brass", "foghorn horn blast"],                    6.0),
    ("battle_crowd",    ["battle sword army", "soldiers marching"],                      11.0),
    ("arrow_whoosh",    ["arrow bow shoot", "whoosh swoosh"],                             2.2),
    ("metal_shatter",   ["glass shatter break", "sword clash metal"],                     2.8),
    ("city_sirens",     ["police siren", "ambulance siren city"],                        10.0),
    ("monster_roar",    ["lion roar monster", "monster growl roar"],                      4.2),
    ("rubble_crash",    ["explosion crash debris", "building collapse crash"],            4.5),
    ("gravel_crunch",   ["footstep on gravel", "walking gravel"],                         6.0),
    ("final_drum",      ["taiko drum", "bass drum hit", "timpani hit"],                   3.5),
]

BGM_SPECS = [
    ("uneasy_strings",  ["cello dark suspense", "strings tension dramatic", "Kevin MacLeod dark"], 36.0),
    ("lonely_piano",    ["Distant Sad piano", "Sad walk with sad piano", "melancholy piano"],      36.0),
    ("soft_synth",      ["ambient synth pad space", "dark ambient drone"],                         36.0),
    ("bamboo_flute",    ["Classical Flute Music", "bamboo flute shakuhachi", "flute solo calm"],   30.0),
    ("war_drums",       ["Mountain Emperor", "war drums taiko", "Kevin MacLeod drums"],            40.0),
    ("epic_heroic",     ["Kevin MacLeod epic orchestral", "heroic orchestral symphony", "epic trailer music"], 48.0),
]


def allowed_license(lic_str):
    low = (lic_str or "").lower()
    if any(bad in low for bad in ("nc", "nd", "noncommercial", "fair use", "copyrighted")):
        return False
    return any(ok in low for ok in ("cc0", "public domain", "pd", "cc by", "cc-by"))


def search_commons(query):
    params = urllib.parse.urlencode({
        "action": "query",
        "format": "json",
        "list": "search",
        "srsearch": f'{query} intitle:/\\.(ogg|wav|mp3|flac)$/i',
        "srnamespace": 6,
        "srlimit": 12,
    })
    url = "https://commons.wikimedia.org/w/api.php?" + params
    data = json.loads(urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=16).read())
    titles = [x["title"] for x in data.get("query", {}).get("search", []) if not BAD_TITLE_RE.search(x["title"])]
    if not titles:
        return []
    # Fetch direct URLs & license metadata in one batch call
    p2 = urllib.parse.urlencode({
        "action": "query",
        "format": "json",
        "titles": "|".join(titles[:10]),
        "prop": "imageinfo",
        "iiprop": "url|mime|size|extmetadata",
    })
    d2 = json.loads(urllib.request.urlopen(urllib.request.Request("https://commons.wikimedia.org/w/api.php?" + p2, headers=HEADERS), timeout=16).read())
    pages = d2.get("query", {}).get("pages", {})
    out = []
    # Preserve search ranking order
    by_title = {p.get("title"): p for p in pages.values()}
    for t in titles[:10]:
        p = by_title.get(t)
        if not p:
            continue
        ii = (p.get("imageinfo") or [{}])[0]
        aud_url = ii.get("url") or ""
        mime = (ii.get("mime") or "").lower()
        size = int(ii.get("size") or 0)
        if not aud_url or size > 25_000_000 or size < 2500:
            continue
        if not (mime.startswith("audio/") or mime == "application/ogg"):
            continue
        meta = ii.get("extmetadata") or {}
        lic = (meta.get("LicenseShortName") or {}).get("value", "")
        artist = re.sub(r"<[^>]+>", "", (meta.get("Artist") or {}).get("value", "Wikimedia contributor")).strip()[:80]
        if not allowed_license(lic):
            continue
        out.append({
            "title": t.replace("File:", ""),
            "url": aud_url,
            "license": lic,
            "creator": artist or "Wikimedia contributor",
            "page_url": f"https://commons.wikimedia.org/wiki/{urllib.parse.quote(t.replace(' ', '_'))}",
        })
    return out


def download_and_normalize(url, out_mp3, trim_sec, bitrate="128k"):
    tmp = out_mp3 + ".raw"
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=25) as resp:
        raw = resp.read()
    if len(raw) < 1500:
        raise RuntimeError("Audio too small")
    with open(tmp, "wb") as f:
        f.write(raw)
    try:
        subprocess.run([
            "ffmpeg", "-y", "-v", "error", "-i", tmp,
            "-t", f"{trim_sec:.2f}",
            "-ar", "48000", "-ac", "2",
            "-af", "silenceremove=start_periods=1:start_duration=0.05:start_threshold=-52dB",
            "-c:a", "libmp3lame", "-b:a", bitrate,
            out_mp3,
        ], check=True)
        p = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out_mp3],
            capture_output=True, text=True, check=True,
        )
        dur = float((p.stdout or "0").strip() or 0)
        if dur < 0.15:
            raise RuntimeError(f"Normalized audio too short ({dur:.2f}s)")
        return dur
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def fetch_group(specs, out_dir, is_bgm=False):
    manifest = {}
    credits = []
    for name, queries, trim_sec in specs:
        out_mp3 = os.path.join(out_dir, f"{name}.mp3")
        if os.path.exists(out_mp3) and os.path.getsize(out_mp3) > 2500:
            p = subprocess.run(
                ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out_mp3],
                capture_output=True, text=True,
            )
            dur = float((p.stdout or "1").strip() or 1)
            print(f"  [CACHED] {name:18s} {dur:5.2f}s")
            manifest[name] = {"file": os.path.basename(out_mp3), "duration": round(dur, 2), "cached": True}
            continue
        ok = False
        for q in queries:
            try:
                cands = search_commons(q)
                for cand in cands[:4]:
                    try:
                        dur = download_and_normalize(cand["url"], out_mp3, trim_sec, bitrate="160k" if is_bgm else "128k")
                        lic = cand["license"]
                        print(f"  [OK]     {name:18s} {dur:5.2f}s | {lic:12s} | {cand['title'][:42]}")
                        manifest[name] = {
                            "file": os.path.basename(out_mp3),
                            "duration": round(dur, 2),
                            "license": lic,
                            "title": cand["title"],
                            "creator": cand["creator"],
                            "source": cand["page_url"],
                        }
                        if "cc0" not in lic.lower() and "public domain" not in lic.lower() and "pd" not in lic.lower():
                            credits.append(f'- "{cand["title"]}" by {cand["creator"]} ({lic}) — {cand["page_url"]}')
                        ok = True
                        break
                    except Exception:
                        continue
            except Exception as e:
                print(f"  [WARN]   {name:18s} ({q}): {e}")
            if ok:
                break
            time.sleep(0.15)
        if not ok:
            print(f"  [MISS]   {name:18s}")
            manifest[name] = {"file": None, "duration": 0.0, "missing": True}
    return manifest, credits


def main():
    print("[1/3] Copying 9 curated studio MP3 hits...")
    for fn in BUNDLED_COPIES:
        src = os.path.join(BUNDLED_DIR, fn)
        dst = os.path.join(SFX_DIR, fn)
        if os.path.exists(src):
            shutil.copy2(src, dst)

    print("[2/3] Fetching 32 real recorded foley SFX clips via Wikimedia Commons (CC0/PD/CC-BY)...")
    sfx_man, sfx_cred = fetch_group(FOLEY_SPECS, SFX_DIR, is_bgm=False)

    print("[3/3] Fetching 6 real acoustic/orchestral music stems via Wikimedia Commons...")
    bgm_man, bgm_cred = fetch_group(BGM_SPECS, BGM_DIR, is_bgm=True)

    full_man = {"sfx": sfx_man, "bgm": bgm_man, "bundled": BUNDLED_COPIES}
    with open(os.path.join(SFX_DIR, "audio_manifest.json"), "w", encoding="utf-8") as f:
        json.dump(full_man, f, indent=2)

    all_cred = sfx_cred + bgm_cred
    with open(os.path.join(SFX_DIR, "CREDITS.md"), "w", encoding="utf-8") as f:
        f.write("# Audio Credits (Carry My Bags — Part 1)\n\n")
        if all_cred:
            f.write("The following CC-BY recordings from Wikimedia Commons / Freesound are used:\n\n")
            f.write("\n".join(all_cred) + "\n")
        else:
            f.write("All foley SFX and acoustic music stems are CC0 / Public Domain or bundled royalty-free studio assets.\n")

    ok_sfx = sum(1 for v in sfx_man.values() if not v.get("missing"))
    ok_bgm = sum(1 for v in bgm_man.values() if not v.get("missing"))
    print(f"\n[SUMMARY] Real Foley: {ok_sfx}/{len(FOLEY_SPECS)} | Real Music Stems: {ok_bgm}/{len(BGM_SPECS)} | Credits: {len(all_cred)}")


if __name__ == "__main__":
    main()
