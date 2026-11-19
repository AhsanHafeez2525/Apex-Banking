"""Convert docs/security.md and docs/testing.md into PDF sections (9 and 10).

The Markdown files are the single source; this only translates the subset of Markdown they use:
headings, paragraphs, bullet lists, tables, code blocks and blockquotes.
"""
import html
import os
import re

from reportlab.lib.units import mm
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.platypus import Paragraph, PageBreak, Preformatted, Spacer

DOCS = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SECTIONS = [(9, "Security", "security.md"), (10, "Testing", "testing.md")]
REPLACE = {"↔": "&lt;-&gt;", "≥": "&gt;=", "≤": "&lt;=", "✓": "Yes"}
TOTAL_W = 174 * mm
CELL_FONT, CELL_SIZE = "Helvetica", 8.6


def inline(s):
    s = html.escape(s, quote=False)
    s = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", s)
    s = re.sub(r"`([^`]+)`", r'<font face="Courier">\1</font>', s)
    s = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", s)
    s = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<i>\1</i>", s)
    for a, b in REPLACE.items():
        s = s.replace(a, b)
    return s


def plain(s):
    return re.sub(r"<[^>]+>", "", html.unescape(s))


def col_widths(rows):
    n = len(rows[0])
    mins, weights = [], []
    for i in range(n):
        texts = [plain(r[i]) for r in rows]
        longest_word = max((w for t in texts for w in t.split()), key=len, default="")
        head_w = stringWidth(texts[0], "Helvetica-Bold", CELL_SIZE)
        word_w = stringWidth(longest_word, CELL_FONT, CELL_SIZE)
        mins.append(max(head_w, word_w) + 12)
        weights.append(min(max(len(t) for t in texts), 70))
    spare = max(TOTAL_W - sum(mins), 0)
    total_wt = sum(weights) or 1
    return [m + spare * w / total_wt for m, w in zip(mins, weights)]


def split_row(line):
    cells = line.strip().strip("|").split("|")
    return [c.strip() for c in cells]


def convert(path, sec_no, sec_title, s):
    P, H1, H2, NOTE, MONO = s["P"], s["H1"], s["H2"], s["NOTE"], s["MONO"]
    H3 = ParagraphStyle("H3", parent=H2, fontSize=11.5, leading=14, textColor=H1.textColor,
                        spaceBefore=8, spaceAfter=3)
    table, bullets = s["table"], s["bullets"]

    out = [PageBreak(), Paragraph(f"{sec_no}. {sec_title}", H1)]
    with open(path, encoding="utf-8") as fh:
        lines = fh.read().splitlines()

    i, para = 0, []

    def flush():
        if para:
            text = " ".join(para)
            style = NOTE if text.startswith("**Status:**") else P
            out.append(Paragraph(inline(text), style))
            para.clear()

    while i < len(lines):
        line = lines[i]
        st = line.strip()
        if st.startswith("```"):
            flush()
            j = i + 1
            block = []
            while j < len(lines) and not lines[j].strip().startswith("```"):
                block.append(lines[j])
                j += 1
            out.append(Preformatted("\n".join(block), MONO))
            i = j + 1
            continue
        if st.startswith("# "):
            flush()
        elif st.startswith("## ") or st.startswith("### "):
            flush()
            level = 2 if st.startswith("## ") else 3
            text = st[level + 1:]
            text = re.sub(r"^(\d+(?:\.\d+)*)\.?\s+", lambda m: f"{sec_no}.{m.group(1)} ", text)
            out.append(Paragraph(inline(text), H2 if level == 2 else H3))
        elif st.startswith("|"):
            flush()
            rows = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                cells = split_row(lines[i])
                if not all(re.fullmatch(r":?-{3,}:?", c) for c in cells):
                    rows.append([inline(c) for c in cells])
                i += 1
            out.append(table(rows, col_widths(rows)))
            out.append(Spacer(1, 6))
            continue
        elif st.startswith("- "):
            flush()
            items = []
            while i < len(lines) and lines[i].strip().startswith("- "):
                items.append(inline(lines[i].strip()[2:]))
                i += 1
            out += bullets(items)
            out.append(Spacer(1, 4))
            continue
        elif st.startswith("> "):
            flush()
            out.append(Paragraph(inline(st[2:]), NOTE))
        elif not st:
            flush()
        else:
            para.append(st)
        i += 1
    flush()
    return out


def build_md_sections(s):
    out = []
    for no, title, fname in SECTIONS:
        out += convert(os.path.join(DOCS, fname), no, title, s)
    return out
