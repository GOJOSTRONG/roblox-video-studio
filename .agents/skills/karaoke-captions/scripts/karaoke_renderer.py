#!/data/data/com.termux/files/usr/bin/env python3
"""
Container-less Big Bold Karaoke Subtitle Renderer (Pillow).
Takes Edge TTS WordBoundary (or Whisper) word timestamps, groups them into punchy
3-4 word display chunks without crossing segment boundaries, and renders oversized
outlined typography with vivid active-word color highlight + bounce pop (ZERO box/container).
"""

import os
import re
from PIL import ImageDraw, ImageFont

DEFAULT_FONTS = [
    os.path.expanduser("~/video-studio/assets/fonts/LilitaOne-Regular.ttf"),
    "/system/fonts/Roboto-Black.ttf",
    "/system/fonts/Roboto-Bold.ttf",
    "/system/fonts/DroidSans-Bold.ttf",
]


def load_display_font(size: int, font_path: str = None):
    candidates = ([font_path] if font_path else []) + DEFAULT_FONTS
    for p in candidates:
        if p and os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def normalize_words(raw_words: list) -> list:
    """
    Merge split TTS acronym tokens like ['C', 'P', 'S'] or 'C.P.S.' into crisp display 'CPS',
    preserving exact earliest start and latest end timestamp.
    """
    out = []
    i = 0
    n = len(raw_words)
    while i < n:
        w = dict(raw_words[i])
        t_clean = w["text"].strip()
        # Handle 3 separate WordBoundary tokens: C / P / S
        if (
            i + 2 < n
            and t_clean.upper().rstrip(".") == "C"
            and raw_words[i + 1]["text"].strip().upper().rstrip(".") == "P"
            and raw_words[i + 2]["text"].strip().upper().rstrip(".,!?") == "S"
            and raw_words[i + 2]["seg"] == w["seg"]
        ):
            tail_punct = ""
            m = re.search(r"([,!?]+)$", raw_words[i + 2]["text"].strip())
            if m:
                tail_punct = m.group(1)
            out.append({
                "text": "CPS" + tail_punct,
                "start": w["start"],
                "end": raw_words[i + 2]["end"],
                "seg": w["seg"],
                "tag": w.get("tag", "act1"),
            })
            i += 3
            continue

        # Handle single token C.P.S. -> CPS
        t_clean = re.sub(r"\bC\.P\.S\.?", "CPS", t_clean, flags=re.IGNORECASE)
        w["text"] = t_clean
        out.append(w)
        i += 1
    return out


def build_karaoke_chunks(raw_words: list, max_words: int = 4, max_chars: int = 20, max_lines: int = 2) -> list:
    """
    Group word-level timestamps into short, balanced phrase chunks (2-4 words)
    respecting segment boundaries and intra-sentence comma pauses (gap > 0.18s)
    while avoiding awkward 1-word orphans.
    Returns list of chunks: {start, end, tag, words:[{text, start, end}]}
    """
    words = normalize_words(raw_words)

    # First split into natural spoken phrases (segment boundary or real comma pause > 0.18s)
    phrases = []
    cur = []
    for w in words:
        if cur and (w["seg"] != cur[-1]["seg"] or (w["start"] - cur[-1]["end"]) > 0.18):
            phrases.append(cur)
            cur = []
        cur.append(w)
    if cur:
        phrases.append(cur)

    chunks = []
    for ph in phrases:
        # Greedily break phrase into balanced chunks (never leaving a 1-word orphan if phrase >= 4 words)
        sub = []
        i = 0
        m = len(ph)
        while i < m:
            rem = m - i
            if rem <= max_words:
                take = rem
                # If remaining fits char budget or is <= 3 words, take all
                if rem > 3 and sum(len(x["text"]) + 1 for x in ph[i:i + rem]) > max_chars + 4:
                    take = rem // 2
            else:
                take = max_words
                while take > 2 and sum(len(x["text"]) + 1 for x in ph[i:i + take]) > max_chars:
                    take -= 1
                # Avoid leaving a lone 1-word orphan at the end of a phrase
                if rem - take == 1 and take >= 3:
                    take -= 1
            sub.append(ph[i:i + take])
            i += take

        for grp in sub:
            chunks.append({
                "start": grp[0]["start"],
                "end": grp[-1]["end"] + 0.12,
                "seg": grp[0]["seg"],
                "tag": grp[0].get("tag", "act1"),
                "words": grp,
            })

    # Clamp each chunk's end so it never overlaps the next chunk's start
    for idx in range(len(chunks) - 1):
        if chunks[idx]["end"] > chunks[idx + 1]["start"] - 0.02:
            chunks[idx]["end"] = max(chunks[idx]["words"][-1]["end"], chunks[idx + 1]["start"] - 0.02)
    return chunks


def draw_karaoke_captions(
    frame_rgba,
    t: float,
    chunks: list,
    y_center: int = None,
    font_size: int = None,
    font_path: str = None,
    upper: bool = True,
    act1_highlight=(255, 224, 51, 255),
    reveal_highlight=(255, 48, 68, 255),
    special_highlight=(56, 208, 255, 255),
):
    """
    Draw container-less, big bold display captions with thick black outline,
    crisp drop shadow, and vivid active-word color highlight + upward pop bounce.
    """
    W, H = frame_rgba.size
    if font_size is None:
        font_size = max(34, int(round(W * 0.068)))  # ~49px @ 720w, ~73px @ 1080w!
    if y_center is None:
        y_center = int(round(H * 0.765))

    active_chunk = None
    for ch in chunks:
        if ch["start"] <= t <= ch["end"]:
            active_chunk = ch
            break
    if active_chunk is None:
        return

    font_base = load_display_font(font_size, font_path)
    font_pop = load_display_font(int(round(font_size * 1.13)), font_path)
    stroke_w = max(4, int(round(font_size * 0.135)))
    sh_dx = max(2, int(round(font_size * 0.07)))
    sh_dy = max(4, int(round(font_size * 0.12)))
    max_line_w = int(W * 0.84)
    space_w = int(round(font_size * 0.28))

    d = ImageDraw.Draw(frame_rgba, "RGBA")
    words = active_chunk["words"]
    is_reveal = (active_chunk.get("tag") == "reveal")

    # Determine which word is actively spoken (fallback to last started word inside chunk)
    active_idx = 0
    for idx, w in enumerate(words):
        if t >= w["start"] - 0.02:
            active_idx = idx

    # Wrap words into 1 or 2 balanced lines (auto-shrink rare ultra-long hyphenated words so they never clip)
    lines = []
    cur_line = []
    cur_w = 0
    for idx, w in enumerate(words):
        disp = w["text"].upper() if upper else w["text"]
        f_use = font_pop if idx == active_idx else font_base
        bb = d.textbbox((0, 0), disp, font=f_use, stroke_width=stroke_w)
        ww = bb[2] - bb[0]
        if ww > max_line_w:
            shrink = max_line_w / max(1, ww)
            f_use = load_display_font(max(24, int(round(font_size * shrink))), font_path)
            bb = d.textbbox((0, 0), disp, font=f_use, stroke_width=stroke_w)
            ww = bb[2] - bb[0]
        if cur_line and cur_w + space_w + ww > max_line_w:
            lines.append(cur_line)
            cur_line = [(idx, disp, ww, f_use)]
            cur_w = ww
        else:
            cur_line.append((idx, disp, ww, f_use))
            cur_w = (cur_w + space_w + ww) if cur_w > 0 else ww
    if cur_line:
        lines.append(cur_line)

    line_h = int(round(font_size * 1.24))
    total_h = len(lines) * line_h
    start_y = y_center - total_h // 2

    # Highlight special impact keywords in electric cyan/gold when active
    special_kw = {"MILLION", "TRILLION", "CPS", "100,000", "THOUSAND", "HUNDRED", "GOLD", "RARE", "COMMON"}

    for li, line in enumerate(lines):
        total_w = sum(item[2] for item in line) + space_w * max(0, len(line) - 1)
        x = (W - total_w) // 2
        cy = start_y + li * line_h + line_h // 2

        for idx, disp, ww, f_use in line:
            is_act = (idx == active_idx)
            w_meta = words[idx]
            cx = x + ww // 2

            # Subtle elastic pop lift on the exact active word!
            lift = 0
            if is_act:
                dt_w = max(0.0, t - w_meta["start"])
                lift = -int(round(font_size * 0.11 * max(0.35, 1.0 - min(1.0, dt_w / 0.14) * 0.65)))
                clean_k = re.sub(r"[^A-Z0-9]", "", disp.upper())
                if is_reveal:
                    fill_col = reveal_highlight
                elif clean_k in special_kw:
                    fill_col = special_highlight
                else:
                    fill_col = act1_highlight
            else:
                fill_col = (255, 255, 255, 255) if idx > active_idx else (240, 244, 248, 255)

            # 1. Crisp solid black drop shadow (zero background box!)
            d.text((cx + sh_dx, cy + lift + sh_dy), disp, font=f_use, fill=(0, 0, 0, 220),
                   stroke_width=stroke_w, stroke_fill=(0, 0, 0, 210), anchor="mm")
            # 2. Main word with chunky black outline & vivid active color!
            d.text((cx, cy + lift), disp, font=f_use, fill=fill_col,
                   stroke_width=stroke_w, stroke_fill=(8, 10, 14, 255), anchor="mm")
            x += ww + space_w
