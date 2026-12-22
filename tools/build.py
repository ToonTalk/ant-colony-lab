"""Inline the sprite atlases into the page and write both editions.

  python tools/build.py
    ant-colony-lab.html  the claude.ai artifact (no document skeleton; Aunt Hillary speaks via the viewer's claude.ai account)
    index.html           the GitHub Pages site (full document; Aunt Hillary speaks via Gemini Nano or the visitor's own key)
    build/preview.html   a copy of the site page for the local test server
    ant-colony-lab-canvas.html  the Gemini Canvas copy (the site page; Aunt Hillary speaks via Gemini on the visitor's Google account;
                                it can hand over its own code for a Canvas of the reader's own: tools/canvas-own.mjs, which needs node)
Run tools/extract_topdown.py, tools/extract_harvester.py and tools/extract_extras.py first if the source sheets change.
The page is src/index.src.html, with src/harvester.js, src/harvester-page.js and src/harvester-3d.js put into its script.
Its error-reports block (consent-first error reports, on toontalk.github.io only) goes into index.html and build/preview.html
alone: the artifact and the Canvas copy are built without it, and so are byte for byte what they were before it came.
"""
import base64, pathlib, re, subprocess

root = pathlib.Path(__file__).resolve().parent.parent
b = root / "build"
uri = lambda p: "data:image/webp;base64," + base64.b64encode(p.read_bytes()).decode()
src = (root / "src" / "index.src.html").read_text(encoding="utf-8")
# Consent-first error reports are for the site alone (on toontalk.github.io only): the artifact and the Canvas copy leave
# their block out, from its begin line to its end line and the newline after it. This comes before any other change,
# so those two come out as they did before the block was there.
REPORTS = re.compile(r"^<!-- error-reports: begin[^\n]*\n.*?^<!-- error-reports: end -->\n", re.S | re.M)
assert len(REPORTS.findall(src)) == 1 and src.count("<!-- error-reports: begin") == 1 and src.count("<!-- error-reports: end -->") == 1, "the error-reports block, once"
bare = REPORTS.sub("", src)
assert "error-reports" not in bare and "SENTRY_DSN" not in bare and "__reportOn" not in bare

PUT = {        # the pictures and the harvester scripts, put into the page
    "%%ATLAS%%": uri(b / "topdown-atlas.webp"),
    "%%HATLAS%%": uri(b / "harvester-atlas.webp"),      # the harvester ants and their queen (tools/extract_harvester.py)
    "%%FOOD%%": uri(b / "food-atlas.webp"),
    "%%SPIDER%%": uri(b / "spider-atlas.webp"),
    "%%ANTEATER%%": uri(b / "anteater-atlas.webp"),
    "%%EXTRAS%%": (b / "extras.json").read_text(encoding="utf-8").replace("\n", ""),
    "/*%%HARVESTER%%*/": (root / "src" / "harvester.js").read_text(encoding="utf-8"),            # the harvester ant engine
    "/*%%HARVESTER_PAGE%%*/": (root / "src" / "harvester-page.js").read_text(encoding="utf-8"),  # and how the page uses it
    "/*%%HARVESTER_LIFE%%*/": (root / "src" / "harvester-life.js").read_text(encoding="utf-8"),  # the same ground at life size, with a camera
    "/*%%HARVESTER_MODEL%%*/": (root / "src" / "harvester-model.js").read_text(encoding="utf-8"),  # the close-up harvester ant, in 3D
    "/*%%HARVESTER_GROUND%%*/": (root / "src" / "harvester-ground.js").read_text(encoding="utf-8"),  # its ground, stones, grass and sky
    "/*%%HARVESTER_3D%%*/": (root / "src" / "harvester-3d.js").read_text(encoding="utf-8"),      # the view from the ground, in 3D
}
def fill(s):
    for key, val in PUT.items():
        assert s.count(key) == 1, key
        s = s.replace(key, val)
    assert s.count('"%%EDITION%%"') == 1
    return s
src, bare = fill(src), fill(bare)

def to_site(s):      # the artifact and the Canvas copy have no folder beside them, so their guide links go to the site
    for name in ("student-guide.html", "teacher-guide.html", "making-of.html", "prompts.html"):
        assert ('href="%s"' % name) in s, name
        s = s.replace('href="%s' % name, 'href="https://toontalk.github.io/ant-colony-lab/%s' % name)    # also a link to a part, such as #playground
    return s

art = to_site(bare.replace('"%%EDITION%%"', '"artifact"'))
# claude.ai asks every artifact for a short description of itself (what it is, what you do in it, how it looks), after its title
SEARCH = ("A simulated ant colony to experiment on: red harvester ants that follow field studies, beside playground ants with made-up rules. "
          "Drop food, disturb the nest, follow one ant in 3D or at life size, run Science lab experiments with charts, "
          "and talk with Aunt Hillary, the talking colony from Gödel, Escher, Bach. Ants on sandy ground seen from above; an ant farm or colony simulator.")
assert art.count("</title>") == 1 and len(SEARCH) < 600
art = art.replace("</title>", '</title>\n<meta name="claude:search" content="%s">' % SEARCH)
(root / "ant-colony-lab.html").write_text(art, encoding="utf-8", newline="\n")     # LF on every machine
print("wrote ant-colony-lab.html", len(art) // 1024, "KB")

def document(site):      # the site page as a whole document
    head, body = site.split("<style>", 1)       # title, meta and font links go in <head>
    return ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
        '<meta name="description" content="A simulated ant colony to experiment on: red harvester ants that follow field studies, beside playground ants with made-up rules, a Science lab, and Aunt Hillary, the talking colony from Gödel, Escher, Bach.">\n'
        '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Cellipse cx=%2216%22 cy=%2222%22 rx=%225%22 ry=%227%22 fill=%22%232a1a10%22/%3E%3Ccircle cx=%2216%22 cy=%2212%22 r=%223.4%22 fill=%22%23a8431c%22/%3E%3Ccircle cx=%2216%22 cy=%226.5%22 r=%223%22 fill=%22%23a8431c%22/%3E%3C/svg%3E">\n'
        + head.strip() + "\n<style>\n[hidden]{display:none!important}\n" + body.split("</style>", 1)[0]
        + "</style>\n</head>\n<body>\n" + body.split("</style>", 1)[1].strip() + "\n</body>\n</html>\n")

page = document(src.replace('"%%EDITION%%"', '"site"'))
(root / "index.html").write_text(page, encoding="utf-8", newline="\n")
(b / "preview.html").write_text(page, encoding="utf-8", newline="\n")
print("wrote index.html", len(page) // 1024, "KB")

# The Gemini Canvas copy: the site page, with Gemini on the visitor's Google account and links to the site.
# Paste it into a Canvas's code view. Not tracked by git, like the artifact.
canvas = document(to_site(bare.replace('"%%EDITION%%"', '"canvas"')))
# A public Canvas link is a snapshot of the code, so a copy that named its own link could never be found at it (the
# link is made after the code). The Canvas copy's footer therefore says where else the lab is, and the artifact's
# note, which is never shown here, loses the link too. This keeps the file the same whatever the link is.
ALSO = re.compile(r'<br>Also on <a href="(https://claude\.ai/artifact/\w+)" target="_blank" rel="noopener">claude\.ai</a>, where Aunt Hillary speaks through Claude on your claude\.ai account, '
                  r'and in <a href="https://share\.gemini\.google/\w+" target="_blank" rel="noopener">Gemini Canvas</a>, where she speaks through Gemini on your Google account, with no key')
assert len(ALSO.findall(canvas)) == 1, "the footer's line about the other homes"
canvas = ALSO.sub(lambda m: '<br>Also on <a href="https://toontalk.github.io/ant-colony-lab/" target="_blank" rel="noopener">the web</a>, where Aunt Hillary speaks through the AI built into '
                            'desktop Chrome or Edge, or with your own key, and on <a href="%s" target="_blank" rel="noopener">claude.ai</a>, where she speaks through Claude on your claude.ai account' % m.group(1), canvas)
OWN = re.compile(r'https://share\.gemini\.google/\w+')
assert len(OWN.findall(canvas)) == 1, "one link left, in the artifact's note"
canvas = OWN.sub("https://gemini.google.com/", canvas)
(root / "ant-colony-lab-canvas.html").write_text(canvas, encoding="utf-8", newline="\n")
# For some Google accounts Gemini refuses a shared Canvas link and answers in a Canvas the reader made, so the copy is
# given its own code to hand over ("Copy the code", with the steps). It is the last step: the code must be the file.
subprocess.run(["node", str(root / "tools" / "canvas-own.mjs"), str(root / "ant-colony-lab-canvas.html"), "Ant Colony Lab"], check=True)
canvas = (root / "ant-colony-lab-canvas.html").read_text(encoding="utf-8")
print("wrote ant-colony-lab-canvas.html", len(canvas) // 1024, "KB")
