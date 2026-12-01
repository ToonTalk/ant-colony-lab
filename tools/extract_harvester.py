"""Cut the harvester ant sheets (walking, carrying a seed) and the queen into one atlas.

The sheets are 4x2 grids of 512-pixel frames on a clear ground, head up. The queen is one picture, the same way.
Each frame is measured with its legs and antennae worn away, then scaled and placed so that the body runs from
row 64 to row 172 of a 200-pixel tile, down the middle: the same place and length as the playground's ant
(tools/extract_topdown.py), so the page can draw either with the same numbers. The carrying frames take their
place from the walking frames, since the seed would otherwise count as part of the head.
The queen goes in the third row, 1.15 times a worker's length (QUEEN.long in src/harvester-page.js), her middle
at the middle of the tile. Beside her is a worker's body with no legs, which the page draws pale for a pupa. Writes build/harvester-atlas.webp + .json and build/harvester-preview.png.

Run:  python tools/extract_harvester.py
"""
import json, pathlib
import numpy as np
from PIL import Image

root = pathlib.Path(__file__).resolve().parent.parent
WALK, CARRY, QUEEN = root / "harvester-walk-source.png", root / "harvester-carry-source.png", root / "harvester-queen-source.webp"
TILE, TOP, TIP = 200, 64, 172          # the body runs from row TOP to row TIP of a tile
QUEEN_LONG = 1.15


def erode(m, r):
    for _ in range(r):
        n = m.copy()
        n[1:, :] &= m[:-1, :]; n[:-1, :] &= m[1:, :]
        n[:, 1:] &= m[:, :-1]; n[:, :-1] &= m[:, 1:]
        m = n
    return m


def body(alpha, er):
    """Front of the head, tip of the gaster and the middle line of the body, with legs and antennae worn away."""
    b = erode(alpha > 100, er)
    ys, xs = np.nonzero(b)
    keep = np.abs(xs - np.median(xs)) < alpha.shape[1] * 0.2          # a thick leg joint off to the side is not the body
    ys, xs = ys[keep], xs[keep]
    mids = [(xs[ys == y].min() + xs[ys == y].max()) / 2 for y in np.unique(ys)]
    return ys.min() - er, ys.max() + er, float(np.median(mids))


def solid(im):
    """The sheets' bodies are a little see-through (alpha about 250, some of it lower). Make the inside solid and
    leave only the edge soft."""
    a = np.asarray(im).copy(); al = a[..., 3].astype(np.float64)
    a[..., 3] = np.clip((al - 20) * 255 / 180, 0, 255).round().astype(np.uint8)
    return Image.fromarray(a, "RGBA")


def place(cell, top, tip, mid, long, cy):
    """Scale the cell so the body is `long` pixels and put its middle at (TILE / 2, cy) of a tile."""
    s = long / (tip - top)
    small = cell.resize((round(cell.width * s), round(cell.height * s)), Image.LANCZOS)
    tile = Image.new("RGBA", (TILE, TILE), (0, 0, 0, 0))
    tile.paste(small, (round(TILE / 2 - mid * s), round(cy - (top + tip) / 2 * s)))      # onto a clear tile, so a plain copy
    return tile, s


atlas = Image.new("RGBA", (TILE * 8, TILE * 3), (0, 0, 0, 0))
walk, carry = solid(Image.open(WALK).convert("RGBA")), solid(Image.open(CARRY).convert("RGBA"))
F = walk.width // 4
er = max(6, round(F * 0.03))
cells = lambda im: [im.crop(((f % 4) * F, (f // 4) * F, (f % 4 + 1) * F, (f // 4 + 1) * F)) for f in range(8)]
found = [body(np.asarray(c)[..., 3], er) for c in cells(walk)]
long_src = float(np.median([tip - top for top, tip, _ in found]))      # one length for all, so the ant does not pulse
for row, im in enumerate((walk, carry)):
    for f, cell in enumerate(cells(im)):
        top, tip, mid = found[f]
        mid_y = (top + tip) / 2
        tile, s = place(cell, mid_y - long_src / 2, mid_y + long_src / 2, mid, TIP - TOP, (TOP + TIP) / 2)
        atlas.paste(tile, (f * TILE, row * TILE))
        print(f"{'walk' if row == 0 else 'carry'} f{f + 1}: body rows {top}-{tip}, middle x {mid:.0f}, scale {s:.3f}, ant {tile.getbbox()}")

# The body alone, for the pupae: the first walking frame with its legs and antennae worn away (the page draws it pale).
cell = np.asarray(cells(walk)[0]).copy()
keep = erode(cell[..., 3] > 100, 6); keep = ~erode(~keep, 7)           # worn away, then grown back
cell[..., 3] = np.where(keep, cell[..., 3], 0)
top, tip, mid = found[0]; mid_y = (top + tip) / 2
atlas.paste(place(Image.fromarray(cell, "RGBA"), mid_y - long_src / 2, mid_y + long_src / 2, mid, TIP - TOP, (TOP + TIP) / 2)[0], (TILE, 2 * TILE))

# The queen: her picture has a clear ground already, like the sheets.
queen = solid(Image.open(QUEEN).convert("RGBA"))
H, W = queen.height, queen.width
qtop, qtip, qmid = body(np.asarray(queen)[..., 3], max(6, round(W * 0.012)))
qtile, qs = place(queen, qtop, qtip, qmid, (TIP - TOP) * QUEEN_LONG, TILE / 2)
# her red, pulled toward the workers', so she is plainly their mother and not another kind of ant
A = np.asarray(atlas).astype(np.float64); Q = np.asarray(qtile).astype(np.float64)
dark = lambda px: (px[..., 3] > 200) & (px[..., :3].mean(-1) < 130)
wm, qm = A[:TILE][dark(A[:TILE])][:, :3].mean(0), Q[dark(Q)][:, :3].mean(0)
gain = wm / qm
Q[..., :3] = np.clip(Q[..., :3] * gain, 0, 255)
atlas.paste(Image.fromarray(Q.round().astype(np.uint8), "RGBA"), (0, 2 * TILE))
print(f"queen: body rows {qtop}-{qtip} of {H}, middle x {qmid:.0f}, scale {qs:.3f}, in her tile {qtile.getbbox()}; color gain {gain.round(2)}")

atlas.save(root / "build" / "harvester-atlas.webp", "WEBP", quality=90, alpha_quality=100, method=6)
(root / "build" / "harvester-atlas.json").write_text(json.dumps({"tile": TILE, "rows": ["walk", "carry", "queen, then a body with no legs"], "frames": 8, "facing": "up", "body_rows": [TOP, TIP], "queen_long": QUEEN_LONG}))
prev = Image.new("RGBA", atlas.size, (196, 160, 110, 255)); prev.alpha_composite(atlas)
prev.convert("RGB").save(root / "build" / "harvester-preview.png")
print("wrote build/harvester-atlas.webp", (root / "build" / "harvester-atlas.webp").stat().st_size // 1024, "KB")
