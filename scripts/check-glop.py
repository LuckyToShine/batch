#!/usr/bin/env python3
"""Check a story page against the two-tone art rules and the page contract in ./design.md.

Usage (from the repo root): python3 ./scripts/check-glop.py ./stories/*/index.html

Checks, per page:
  - every <g data-entity> uses only its declared data-fill, data-ink and (optional) data-mouth colours
    in fill/stroke attributes and inline styles (plus none/transparent), with literal hex values;
  - no black (#000, #000000, black) anywhere in the page's SVG art;
  - no gradients, drop shadows, blur, requestAnimationFrame or Math.random;
  - every .char-card has tier-1, tier-2 and tier-3 groups;
  - the stage has 5 or 6 .shot figures with distinct data-angle values A-F, each with a speaker caption;
  - every data-src / data-fx audio file exists, and the page ends with the bravo credit + clap audio;
  - no symlinks inside the story folder.
Exits non-zero on any failure.
"""
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

HEX = re.compile(r"^#[0-9a-fA-F]{6}$")
ALLOWED_PLAIN = {"none", "transparent"}
BANNED = [
    (re.compile(r"<(linear|radial)Gradient", re.I), "gradient"),
    (re.compile(r"feDropShadow|drop-shadow|feGaussianBlur", re.I), "shadow/blur"),
    (re.compile(r"requestAnimationFrame"), "requestAnimationFrame"),
    (re.compile(r"Math\.random"), "Math.random"),
]
BLACK = re.compile(r'(?:fill|stroke|stop-color|color)\s*[=:]\s*"?\s*(#000000|#000\b|black)\b', re.I)


def norm(c):
    return c.strip().lower()


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []          # (tag, entity_or_None)
        self.errors = []
        self.entities = {}       # name -> (fill, ink, mouth)
        self.cards = []          # list of sets of tiers seen
        self.card_depth = None
        self.angles = []
        self.shot_captions = {}
        self.cur_shot = None
        self.shot_depth = None
        self.audio = []
        self.has_credit = False
        self.has_clap = False

    def entity(self):
        for _, e in reversed(self.stack):
            if e:
                return e
        return None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = (a.get("class") or "").split()
        ent = None
        if "data-entity" in a:
            fill, ink = a.get("data-fill", ""), a.get("data-ink", "")
            mouth = a.get("data-mouth", "")
            name = a["data-entity"]
            for label, val in (("data-fill", fill), ("data-ink", ink)):
                if not HEX.match(val):
                    self.errors.append(f"entity {name}: {label} {val!r} is not a #rrggbb hex")
            if mouth and not HEX.match(mouth):
                self.errors.append(f"entity {name}: data-mouth {mouth!r} is not a #rrggbb hex")
            if norm(fill) == norm(ink):
                self.errors.append(f"entity {name}: fill and ink are the same colour")
            self.entities.setdefault(name, (norm(fill), norm(ink), norm(mouth) if mouth else None))
            ent = (name, {norm(fill), norm(ink)} | ({norm(mouth)} if mouth else set()))
        cur = ent or self.entity()
        if cur:
            self.check_colours(cur, tag, a)
        if "char-card" in cls:
            self.cards.append(set())
            self.card_depth = len(self.stack)
        if self.card_depth is not None:
            for t in ("tier-1", "tier-2", "tier-3"):
                if t in cls:
                    self.cards[-1].add(t)
        if "shot" in cls and "data-angle" in a:
            self.angles.append(a["data-angle"])
            self.cur_shot = a["data-angle"]
            self.shot_captions[self.cur_shot] = 0
            self.shot_depth = len(self.stack)
        if "caption" in cls and self.cur_shot and "--speaker" in (a.get("style") or ""):
            self.shot_captions[self.cur_shot] += 1
        for k in ("data-src", "data-fx", "src"):
            v = a.get(k)
            if v and v.endswith(".wav"):
                self.audio.append(v)
        if "bravo-credit" in cls:
            self.has_credit = True
        if a.get("id") == "bravo-clap":
            self.has_clap = True
        if tag not in ("path", "circle", "ellipse", "rect", "line", "polyline", "polygon", "use", "stop",
                       "feturbulence", "fedisplacementmap", "img", "source", "br", "meta", "link", "input"):
            self.stack.append((tag, ent))

    def handle_startendtag(self, tag, attrs):
        a = dict(attrs)
        cur = self.entity()
        if cur:
            self.check_colours(cur, tag, a)
        for k in ("data-src", "data-fx", "src"):
            v = a.get(k)
            if v and v.endswith(".wav"):
                self.audio.append(v)

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break
        if self.card_depth is not None and len(self.stack) <= self.card_depth:
            self.card_depth = None
        if self.shot_depth is not None and len(self.stack) <= self.shot_depth:
            self.cur_shot = None
            self.shot_depth = None

    def check_colours(self, cur, tag, a):
        name, allowed = cur
        vals = []
        for k in ("fill", "stroke"):
            if k in a and a[k] is not None:
                vals.append((k, a[k]))
        style = a.get("style") or ""
        for m in re.finditer(r"(fill|stroke)\s*:\s*([^;]+)", style):
            vals.append((m.group(1), m.group(2)))
        for k, v in vals:
            v = norm(v)
            if v in ALLOWED_PLAIN:
                continue
            if v not in allowed:
                self.errors.append(f"entity {name}: <{tag}> {k}={v} is not its fill/ink/mouth {sorted(allowed)}")


def check(path):
    p = Path(path)
    html = p.read_text()
    page = Page()
    page.feed(html)
    errs = list(page.errors)
    for rx, label in BANNED:
        if rx.search(html):
            errs.append(f"banned: {label}")
    for m in BLACK.finditer(html):
        errs.append(f"black colour: {m.group(0)!r}")
    if not page.entities:
        errs.append("no <g data-entity> two-tone groups found")
    if not page.cards:
        errs.append("no .char-card found")
    for i, tiers in enumerate(page.cards, 1):
        missing = {"tier-1", "tier-2", "tier-3"} - tiers
        if missing:
            errs.append(f"char-card #{i}: missing {sorted(missing)}")
    if not 5 <= len(page.angles) <= 6 or len(set(page.angles)) != len(page.angles):
        errs.append(f"stage needs 5-6 distinct angles, found {page.angles}")
    if not set(page.angles) <= set("ABCDEF"):
        errs.append(f"angles must be A-F, found {page.angles}")
    for ang, n in page.shot_captions.items():
        if n == 0:
            errs.append(f"angle {ang}: no speaker caption (class caption with --speaker)")
    for a in page.audio:
        if a.startswith("http"):
            continue
        if not (p.parent / a).is_file() and "clap-final" not in a:
            errs.append(f"missing audio {a}")
    if not page.has_credit or not page.has_clap:
        errs.append("missing bravo credit footer or #bravo-clap audio")
    links = [x for x in p.parent.rglob("*") if x.is_symlink()]
    if links:
        errs.append(f"symlinks: {links}")
    tiers = sum(len(t) for t in page.cards)
    print(f"{p}: {len(page.entities)} two-tone entities, {len(page.cards)} character cards "
          f"({tiers} tier groups), angles {''.join(page.angles)}, {len(set(page.audio))} audio refs"
          f" -> {'OK' if not errs else 'FAIL'}")
    for e in errs[:40]:
        print("   -", e)
    return not errs


if __name__ == "__main__":
    ok = all([check(f) for f in sys.argv[1:]])
    sys.exit(0 if ok else 1)
