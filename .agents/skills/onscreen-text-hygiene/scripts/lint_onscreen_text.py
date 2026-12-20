#!/data/data/com.termux/files/usr/bin/env python3
"""
Pre-Render On-Screen Text Hygiene Linter.
Scans HyperFrames HTML compositions and Python render scripts inside a project
directory to detect leaked meta/prompt/clue/director jargon in visible text.

Exits 0 if clean, 1 if any forbidden on-screen leaks are detected.
"""

import ast
import os
import re
import sys
from html.parser import HTMLParser

# Patterns banned from visible on-screen text (case-insensitive)
BANNED_PATTERNS = [
    ("clue_spoiler", r"\bclue\s*#?\d*\b"),
    ("clue_spoiler", r"\bforeshadow(?:ing)?\b"),
    ("clue_spoiler", r"\bplot\s*twist\b|\bdecoy\s*(?:twist|reveal)\b|\btrue\s*twist\b"),
    ("clue_spoiler", r"\bshaking\s+muddy\s+hands\b|\bhidden\s+luck\s+roll\b"),
    ("prompt_role", r"\bmc\b"),
    ("prompt_role", r"\b(?:main\s+character|protagonist|antagonist|side\s+character|npc)\b"),
    ("prompt_role", r"\bbully\s+classmates?\b"),
    ("prompt_role", r"\bledger\s+[ab]\b|\bact\s+[123]\b|\bscene\s+\d+\b|\bbeat\s+\d+\b"),
    ("camera_jargon", r"\bcameraman(?:\s+pov)?\b|\baf-?lock\b|\bzoom\s+\d+(?:\.\d+)?x\b"),
    ("camera_jargon", r"\breaction\s+cam\b|\bmc\s+reaction\b|\bsilence\s+drop\b|\bsafe\s+zone\b"),
    ("emotion_label", r"^(?:chill|humiliated|nervous\.{0,3}|smug\s+win|pure\s+dread|wait\.{0,3}\s*what\??)$"),
    ("status_overexplain", r"\bpurr(?:\s+status)?\s*:\s*stopped\b|\bhunger\s*:\s*100%"),
    ("tts_stage_cue", r"\[(?:pause|silence|sfx|bgm|whispers?|cut)[^\]]*\]"),
    ("tts_phonetic_hack", r"\bC\.P\.S\."),
]

COMPILED = [(cat, re.compile(pat, re.IGNORECASE)) for cat, pat in BANNED_PATTERNS]


class VisibleHtmlTextExtractor(HTMLParser):
    def __init__(self):
        super().__init__()
        self._skip_depth = 0
        self.chunks = []

    def handle_starttag(self, tag, attrs):
        if tag.lower() in ("script", "style", "title"):
            self._skip_depth += 1

    def handle_endtag(self, tag):
        if tag.lower() in ("script", "style", "title") and self._skip_depth > 0:
            self._skip_depth -= 1

    def handle_data(self, data):
        if self._skip_depth == 0:
            txt = " ".join(data.split())
            if txt:
                self.chunks.append((self.getpos()[0], txt))


def check_text(path, lineno, text, findings):
    for cat, rx in COMPILED:
        m = rx.search(text)
        if m:
            findings.append((path, lineno, cat, m.group(0), text[:90]))


def scan_html(path, findings):
    content = open(path, encoding="utf-8", errors="ignore").read()
    parser = VisibleHtmlTextExtractor()
    parser.feed(content)
    for lineno, txt in parser.chunks:
        check_text(path, lineno, txt, findings)


def scan_python(path, findings):
    """Inspect string constants passed to text-drawing calls or CAPTION/MOOD tables."""
    src = open(path, encoding="utf-8", errors="ignore").read()
    try:
        tree = ast.parse(src, filename=path)
    except SyntaxError:
        return

    text_funcs = {"draw_outlined_text", "text", "multiline_text"}
    for node in ast.walk(tree):
        # 1. Direct draw text calls
        if isinstance(node, ast.Call):
            fname = ""
            if isinstance(node.func, ast.Name):
                fname = node.func.id
            elif isinstance(node.func, ast.Attribute):
                fname = node.func.attr
            if fname in text_funcs:
                for arg in node.args:
                    if isinstance(arg, ast.Constant) and isinstance(arg.value, str):
                        check_text(path, arg.lineno, arg.value.strip(), findings)
        # 2. Caption/HUD/text variable assignments (top-level or local)
        elif isinstance(node, ast.Assign):
            targets = []
            for t in node.targets:
                if isinstance(t, ast.Name):
                    targets.append(t.id)
                elif isinstance(t, ast.Tuple):
                    targets.extend(e.id for e in t.elts if isinstance(e, ast.Name))
            keys = ("CAPTION", "MOOD", "LABEL", "HUD", "SIGN", "TITLE", "CB_", "TXT", "MSG", "TEXT", "BADGE", "HEADER")
            if any(k in t.upper() for t in targets for k in keys):
                for sub in ast.walk(node.value):
                    if isinstance(sub, ast.Constant) and isinstance(sub.value, str):
                        check_text(path, sub.lineno, sub.value.strip(), findings)


def scan_target(target_path):
    findings = []
    if os.path.isfile(target_path):
        files = [target_path]
    else:
        files = []
        for root, dirs, fnames in os.walk(target_path):
            dirs[:] = [d for d in dirs if d not in ("node_modules", ".git", "__pycache__", "qc")]
            for fn in sorted(fnames):
                if fn == "preview-player.html":
                    continue
                if fn.endswith((".html", ".py")):
                    files.append(os.path.join(root, fn))

    for fp in files:
        if fp.endswith(".html"):
            scan_html(fp, findings)
        elif fp.endswith(".py"):
            scan_python(fp, findings)
    return findings


def main():
    if len(sys.argv) < 2:
        print("Usage: lint_onscreen_text.py <project_dir_or_file>", file=sys.stderr)
        sys.exit(2)

    target = sys.argv[1]
    findings = scan_target(target)
    if not findings:
        print(f"[PASS] Zero leaked meta/clue/prompt on-screen text found in {target}")
        sys.exit(0)

    print(f"[FAIL] Found {len(findings)} leaked on-screen text issue(s) in {target}:\n")
    for path, lineno, cat, match, snippet in findings:
        rel = os.path.relpath(path)
        print(f"  - {rel}:{lineno} [{cat}] matched '{match}' in: {snippet!r}")
    sys.exit(1)


if __name__ == "__main__":
    main()
