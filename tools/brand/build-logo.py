"""Build the Happiness logo ("the Arch") as outline-only SVG files.

The mark is the arch that frames every cake on the site, a serif H and a rose cherry on top.
Letters are converted to paths from the site's own fonts, so the files need no font to render.

Run from the repo root:  python -B tools/brand/build-logo.py
Needs: fontTools and brotli (pip install fonttools brotli).
Writes: images/brand/*.svg and images/icon.svg. PNG and ICO sizes are rendered from these (see README).
"""

from __future__ import annotations

import io
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "images" / "brand"

PLUM, CREAM, ROSE, PINK, INK, INK2, MIST, PAPER = (
    "#2E1A26",
    "#FBEFF1",
    "#9C4F6E",
    "#F0B9C6",
    "#3E2433",
    "#6E5662",
    "#E6CFD8",
    "#FBF6F1",
)
ARCH = "M12 124a4 4 0 0 1-4-4V58a42 42 0 0 1 84 0v62a4 4 0 0 1-4 4z"
ARCH_SQUARE = "M8 124V58a42 42 0 0 1 84 0v66z"
TAGLINE = "עוגות בנטו · באר שבע"


def load(name: str, weight: int) -> TTFont:
    font = TTFont(ROOT / "fonts" / name)
    return (
        instancer.instantiateVariableFont(font, {"wght": weight})
        if "fvar" in font
        else font
    )


def outline(
    font: TTFont, text: str, size: float, x: float, baseline: float, rtl: bool = False
) -> tuple[str, float]:
    """Return (path data, advance width) for text set at size, starting at x on the baseline."""
    glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
    scale = size / font["head"].unitsPerEm
    parts, pen_x = [], x
    for ch in reversed(text) if rtl else text:
        name = cmap[ord(ch)]
        pen = SVGPathPen(glyphs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
        glyphs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, pen_x, baseline)))
        parts.append(pen.getCommands())
        pen_x += glyphs[name].width * scale
    return "".join(parts), pen_x - x


def centred(font: TTFont, text: str, size: float, cx: float, baseline: float) -> str:
    _, width = outline(font, text, size, 0, baseline)
    return outline(font, text, size, cx - width / 2, baseline)[0]


def mark(arch: str, letter: str, cherry: str, h_path: str, arch_d: str = ARCH) -> str:
    return (
        f'<path d="{arch_d}" fill="{arch}"/><circle cx="50" cy="9" r="8" fill="{cherry}"/>'
        f'<path d="{h_path}" fill="{letter}"/>'
    )


def svg(view: str, body: str, title: str) -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}" width="{view.split()[2]}" height="{view.split()[3]}" '
        f'role="img" aria-label="{title}">'
        f"<title>{title}</title>{body}</svg>\n"
    )


def lockup(serif: TTFont, sans: TTFont, h_path: str, reversed_: bool) -> str:
    word, word_w = outline(serif, "Happiness", 62, 126, 88)
    dot, dot_w = outline(serif, ".", 62, 126 + word_w, 88)
    tag, tag_w = outline(sans, TAGLINE, 19.5, 0, 121, rtl=True)
    tag = outline(sans, TAGLINE, 19.5, 126 + word_w + dot_w - tag_w - 2, 121, rtl=True)[
        0
    ]
    width = round(126 + word_w + dot_w + 12)
    colours = (
        (PINK, PLUM, CREAM, CREAM, PINK, MIST)
        if reversed_
        else (PLUM, CREAM, ROSE, INK, ROSE, INK2)
    )
    arch, letter, cherry, ink, accent, soft = colours
    body = (
        f'<g transform="translate(6 12)">{mark(arch, letter, cherry, h_path)}</g>'
        f'<path d="{word}" fill="{ink}"/><path d="{dot}" fill="{accent}"/><path d="{tag}" fill="{soft}"/>'
    )
    return svg(f"0 0 {width} 150", body, "Happiness, עוגות בנטו, באר שבע")


def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with io.open(path, "w", encoding="utf-8", newline="\n") as handle:
        handle.write(text)
    print(f"wrote {path.relative_to(ROOT)} ({len(text)} bytes)")


def main() -> None:
    serif = load("frank-ruhl-libre-500-900.woff2", 700)
    sans = load("assistant-400-700.woff2", 600)
    h_path = centred(serif, "H", 66, 50, 104)

    write(
        OUT / "mark.svg",
        svg("0 0 100 124", mark(PLUM, CREAM, ROSE, h_path), "Happiness"),
    )
    write(
        OUT / "mark-reversed.svg",
        svg("0 0 100 124", mark(PINK, PLUM, CREAM, h_path), "Happiness"),
    )
    write(OUT / "lockup.svg", lockup(serif, sans, h_path, False))
    write(OUT / "lockup-reversed.svg", lockup(serif, sans, h_path, True))
    # Tab icon: the mark centred in a square, so it is not squeezed.
    write(
        ROOT / "images" / "icon.svg",
        svg(
            "0 0 124 124",
            f'<g transform="translate(12 0)">{mark(PLUM, CREAM, ROSE, h_path)}</g>',
            "Happiness",
        ),
    )
    # Square tiles for app icons and profile pictures: the mark on blush, with safe padding for round crops.
    tile = (
        f'<rect width="200" height="200" fill="#F3E3E5"/>'
        f'<g transform="translate(44 30) scale(1.12)">{mark(PLUM, CREAM, ROSE, h_path)}</g>'
    )
    write(OUT / "tile.svg", svg("0 0 200 200", tile, "Happiness"))
    # The sprite symbol used in index.html and 404.html (copy the inner markup when the mark changes).
    write(
        OUT / "mark-symbol.txt",
        mark(
            PLUM,
            CREAM,
            ROSE,
            h_path,
        )
        + "\n",
    )


if __name__ == "__main__":
    main()
