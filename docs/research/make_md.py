"""Build a Markdown replica of the research PDF from the same story that make_pdf.py builds.

Usage: python make_md.py <output.md>
"""
import html
import os
import re
import runpy
import sys

from reportlab.platypus import (SimpleDocTemplate, Paragraph, Table, Preformatted,
                                KeepTogether)

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1]

# Run make_pdf.py without building the PDF, then reuse its story.
SimpleDocTemplate.build = lambda *a, **k: None
sys.argv = [os.path.join(HERE, "make_pdf.py"), os.devnull]
story = runpy.run_path(os.path.join(HERE, "make_pdf.py"))["story"]


def md(text):
    t = re.sub(r'<font face="Courier">(.*?)</font>', r"`\1`", text)
    t = re.sub(r"<font[^>]*>(.*?)</font>", r"\1", t)
    t = re.sub(r"</?b>", "**", t)
    t = re.sub(r"</?i>", "*", t)
    t = t.replace("&bull;&nbsp; ", "")
    t = html.unescape(t).replace(" ", " ")
    t = re.sub(r"\*\*\s*\*\*", "", t)
    return " ".join(t.split())


def cell(p):
    return md(p.text).replace("|", "\\|")


HEADINGS = {"H0": "#", "H1": "##", "H2": "###", "H3": "####"}
lines = []


def emit(f):
    is_bullet = isinstance(f, Paragraph) and f.text.startswith("&bull;")
    if not is_bullet and lines and lines[-1].startswith("- "):
        lines.append("")
    if isinstance(f, KeepTogether):
        for sub in f._content:
            emit(sub)
    elif isinstance(f, Preformatted):
        lines.extend(["```text", *f.lines, "```", ""])
    elif isinstance(f, Paragraph):
        name = f.style.name
        raw = f.text
        if name in HEADINGS:
            lines.extend([f"{HEADINGS[name]} {md(raw)}", ""])
        elif raw.startswith("&bull;"):
            lines.append(f"- {md(raw)}")
        elif name == "NOTE":
            lines.extend([f"> {md(raw)}", ""])
        else:
            if lines and lines[-1].startswith("- "):
                lines.append("")
            lines.extend([md(raw), ""])
    elif isinstance(f, Table):
        rows = [[cell(c) for c in row] for row in f._cellvalues]
        if lines and lines[-1].startswith("- "):
            lines.append("")
        header_row = f._cellvalues[0][0].style.name == "CELLB"
        if not header_row:
            rows = [["Aspect", "Detail"]] + rows
        lines.append("| " + " | ".join(rows[0]) + " |")
        lines.append("|" + "|".join("---" for _ in rows[0]) + "|")
        for r in rows[1:]:
            lines.append("| " + " | ".join(r) + " |")
        lines.append("")
    # Spacer / PageBreak have no Markdown equivalent.


for f in story:
    emit(f)

text = re.sub(r"\n{3,}", "\n\n", "\n".join(lines)).strip() + "\n"
with open(OUT, "w", encoding="utf-8") as fh:
    fh.write(text)
print("ok", OUT, len(text.splitlines()), "lines")
