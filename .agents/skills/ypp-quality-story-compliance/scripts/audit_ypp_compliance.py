#!/usr/bin/env python3
"""
Automated YouTube Partner Program (YPP) Quality, Brand-Safety & Anti-Template Auditor.
Zero external dependencies — runs on Termux, Linux, Windows, macOS, and GitHub Actions.

Usage:
  python3 audit_ypp_compliance.py projects/<slug> [--strict] [--json-out report.json]
"""
import argparse
import glob
import json
import os
import re
import sys

# Hard FAIL: advertiser-unfriendly / graphic distress / spam engagement-bait / deceptive real-footage claims
HARD_BANNED_PATTERNS = [
    (r"\b(suicide|self[- ]harm|kill(?:ed|ing)?\s+(?:him|her|my)self)\b", "Advertiser-unfriendly self-harm language"),
    (r"\b(bloody|gore|corpse|mutilat\w*|tortur\w*|beaten\s+to\s+death|starved\s+to\s+death)\b", "Graphic distress / yellow-icon trigger"),
    (r"\b(animal\s+abuse|kicked\s+the\s+cat|beat\s+the\s+cat)\b", "Animal cruelty trigger (brand-safety risk)"),
    (r"\b(subscribe\s+or\s+(?:you|bad\s+luck)|like\s+if\s+you\s+love\s+your\s+mom)\b", "Engagement-bait spam (YPP Inauthentic Content risk)"),
    (r"\b(real\s+cctv\s+footage|caught\s+on\s+real\s+camera|100%\s+real\s+unedited\s+footage)\b", "Deceptive real-footage claim on animated media"),
]

# Soft WARN: generic AI-slop clichés or weak hooks
SOFT_WARN_PATTERNS = [
    (r"\byou\s+won'?t\s+believe\s+what\s+happened\s+next\b", "Generic clickbait cliché — replace with witty specific hook"),
    (r"\bwait\s+(?:until|till)\s+the\s+end\b", "Overused Shorts filler — let the tension earn the watch"),
    (r"\bprepare\s+to\s+cry\b", "Telling emotion instead of earning it visually"),
    (r"\b(killed|murdered|dead\s+body)\b", "Harsh death phrasing — prefer tender brand-safe language ('passed away', 'never came home')"),
]


def tokenize_ngrams(text, n=5):
    words = re.findall(r"[a-z0-9']+", text.lower())
    if len(words) < n:
        return set()
    return {" ".join(words[i : i + n]) for i in range(len(words) - n + 1)}


def read_text_safe(path):
    try:
        with open(path, encoding="utf-8", errors="ignore") as f:
            return f.read()
    except OSError:
        return ""


def audit_project(proj_dir, strict=False):
    proj_dir = os.path.abspath(proj_dir)
    proj_slug = os.path.basename(proj_dir)
    studio_projects = os.path.dirname(proj_dir)

    failures = []
    warnings = []
    checks = []

    # 1. Gather spoken script sources
    tts_files = []
    for pat in ("script-tts*.txt", "script-timed*.json"):
        tts_files.extend(sorted(glob.glob(os.path.join(proj_dir, pat))))
    master_files = sorted(glob.glob(os.path.join(proj_dir, "script-master*.md")))

    if not tts_files:
        failures.append("Missing spoken script file (expected script-tts.txt or script-timed.json)")
    else:
        checks.append(f"Found spoken scripts: {', '.join(os.path.basename(p) for p in tts_files)}")

    spoken_blob = ""
    pause_count = 0
    word_count = 0

    for p in tts_files:
        raw = read_text_safe(p)
        if p.endswith(".json"):
            try:
                data = json.load(open(p, encoding="utf-8"))
                segs = data.get("segments", [])
                for s in segs:
                    txt = (s.get("text") or "").strip()
                    if txt:
                        spoken_blob += " " + txt
                    pause_val = float(s.get("pause", 0) or 0)
                    dur_val = float(s.get("silence", 0) or s.get("duration", 0) or 0)
                    if not txt and (pause_val >= 0.45 or dur_val >= 0.45):
                        pause_count += 1
                    elif pause_val >= 0.45:
                        pause_count += 1
            except Exception as e:
                failures.append(f"Invalid JSON in {os.path.basename(p)}: {e}")
        else:
            spoken_blob += " " + raw

    # Scan spoken text (deduplicated conceptually, still checked per file for clear reporting)
    scan_targets = [(os.path.basename(p), read_text_safe(p)) for p in tts_files]
    for fname, content in scan_targets:
        for pat, reason in HARD_BANNED_PATTERNS:
            m = re.search(pat, content, re.IGNORECASE)
            if m:
                failures.append(f"[{fname}] {reason}: matched '{m.group(0)}'")
        for pat, reason in SOFT_WARN_PATTERNS:
            m = re.search(pat, content, re.IGNORECASE)
            if m:
                warnings.append(f"[{fname}] {reason}: matched '{m.group(0)}'")

    # 2. Check pacing / pause discipline for emotional storytelling
    txt_primary = read_text_safe(tts_files[0]) if tts_files else ""
    if tts_files and tts_files[0].endswith(".json"):
        try:
            d = json.load(open(tts_files[0], encoding="utf-8"))
            txt_primary = " ".join((s.get("text") or "") for s in d.get("segments", []))
        except Exception:
            pass
    word_count = len(re.findall(r"[A-Za-z0-9']+", txt_primary))
    checks.append(f"Spoken word count: {word_count} words")
    if word_count < 60:
        warnings.append(f"Very short spoken script ({word_count} words) — verify narrative depth for YPP originality")
    if pause_count >= 1:
        checks.append(f"Intentional dramatic pauses detected: {pause_count}")
    else:
        warnings.append("No dramatic pause >=0.45s detected in script-timed.json")

    # 3. Anti-Template Similarity Audit against sibling episodes
    my_ngrams = tokenize_ngrams(txt_primary, n=5)
    if my_ngrams and os.path.isdir(studio_projects):
        for sib in sorted(os.listdir(studio_projects)):
            if sib == proj_slug:
                continue
            sib_dir = os.path.join(studio_projects, sib)
            if not os.path.isdir(sib_dir):
                continue
            for sp in glob.glob(os.path.join(sib_dir, "script-tts*.txt")):
                other_ngrams = tokenize_ngrams(read_text_safe(sp), n=5)
                if not other_ngrams:
                    continue
                overlap = len(my_ngrams & other_ngrams) / max(1, len(my_ngrams))
                if overlap > 0.25:
                    failures.append(
                        f"High script overlap ({overlap*100:.1f}%) with sibling '{sib}' — YPP Inauthentic Content risk"
                    )
                elif overlap > 0.12:
                    warnings.append(f"Moderate phrasing overlap ({overlap*100:.1f}%) with sibling '{sib}'")
        checks.append("Cross-episode anti-template originality check complete")

    # 4. Original Visual & Audio Production Signals
    webgl_dir = os.path.join(proj_dir, "webgl")
    has_scene = os.path.exists(os.path.join(webgl_dir, "scene.js")) or bool(
        glob.glob(os.path.join(webgl_dir, "scene*.js"))
    ) or bool(glob.glob(os.path.join(proj_dir, "render*.py")))
    has_audio_builder = bool(glob.glob(os.path.join(proj_dir, "build*audio*.py"))) or bool(
        glob.glob(os.path.join(proj_dir, "build*.py"))
    )
    if not has_scene:
        warnings.append("No custom scene/renderer script found yet inside project directory")
    else:
        checks.append("Custom visual scene renderer detected")
    if not has_audio_builder:
        warnings.append("No custom audio/score builder script found yet inside project directory")
    else:
        checks.append("Original audio/score builder detected")

    if master_files:
        checks.append(f"Director/Master script documentation present ({os.path.basename(master_files[0])})")

    status = "FAIL" if failures or (strict and warnings) else ("PASS_WITH_WARNINGS" if warnings else "PASS")
    return {
        "project": proj_slug,
        "status": status,
        "word_count": word_count,
        "pause_count": pause_count,
        "checks": checks,
        "warnings": warnings,
        "failures": failures,
    }


def main():
    ap = argparse.ArgumentParser(description="Audit a video project for YPP Quality & Brand-Safety compliance")
    ap.add_argument("project_dir", help="Path to projects/<slug>")
    ap.add_argument("--strict", action="store_true", help="Treat warnings as failures")
    ap.add_argument("--json-out", default="", help="Optional path to write JSON report")
    args = ap.parse_args()

    report = audit_project(args.project_dir, strict=args.strict)
    if args.json_out:
        os.makedirs(os.path.dirname(os.path.abspath(args.json_out)), exist_ok=True)
        with open(args.json_out, "w", encoding="utf-8") as f:
            json.dump(report, f, indent=2)

    print(f"=== YPP Compliance Audit: {report['project']} -> {report['status']} ===")
    for c in report["checks"]:
        print(f"  [OK]   {c}")
    for w in report["warnings"]:
        print(f"  [WARN] {w}")
    for e in report["failures"]:
        print(f"  [FAIL] {e}")

    sys.exit(0 if report["status"] != "FAIL" else 1)


if __name__ == "__main__":
    main()
