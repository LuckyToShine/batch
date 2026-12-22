#!/usr/bin/env python3
"""Build one HyperFrames film project per story from its preview page.

Reads stories/<slug>/index.html (shot art, caption order, beats, voice clips)
and writes films/<slug>/ : index.html (root: scene hosts + voice/clap audio),
compositions/*.html (title, one scene per shot, bravo end card) and
assets/audio/ (copies of the clips used; no symlinks).

Usage: python3 scripts/build-films.py [slug ...]   (default: every story)
Render: cd films/<slug> && node ~/.claude/skills/hyperframes/scripts/plugin-cli.mjs render -o renders/<slug>.mp4
"""
import html
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
W, H = 1080, 1350  # 4:5, the stage viewport's ratio
FRAME = "#0B0910"
SEEDS = [1, 7, 19]
BOIL_STEP = 1 / 8  # 8 fps line boil
SHAKE = [(1.4, -0.9), (-1.1, 0.7), (0.8, 1.2), (-1.3, -0.6), (0.5, -1.2), (-0.6, 1.0)]
LEAD, GAP, PAREN, TAIL = 0.5, 0.3, 1.4, 0.6
TITLE_DUR, BRAVO_DUR = 2.6, 5.8
ART_FONT = "Nunito, sans-serif"  # bundled stand-in for the pages' handwriting stacks


def probe(path: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        capture_output=True, text=True, check=True,
    ).stdout
    return round(float(out), 3)


def attr(tag: str, name: str):
    m = re.search(rf'{name}="([^"]*)"', tag)
    return html.unescape(m.group(1)) if m else None


def parse_story(page: Path):
    s = page.read_text()
    title = html.unescape(re.search(r'<h1 class="title">(.*?)</h1>', s).group(1))
    riddle = re.search(r'<span class="chip"><i>psychology</i><span>(.*?)</span>', s)
    riddle = html.unescape(riddle.group(1)) if riddle else ""
    shots = []
    for body in re.findall(r'<figure class="shot[^"]*"(.*?)</figure>', s, re.S):
        angle = re.search(r'data-angle="([A-F])"', body).group(1)
        art = re.search(r'<div class="vp-art">(.*?)</div>\s*<div class="captions">', body, re.S).group(1).strip()
        caps = re.search(r'<div class="captions">(.*?)</div>', body, re.S).group(1)
        items = []
        for m in re.finditer(r'<p class="caption([^"]*)"([^>]*)>(.*?)</p>|<span class="beat" data-beat="([\d.]+)"', caps, re.S):
            if m.group(4):
                items.append({"kind": "beat", "dur": float(m.group(4))})
                continue
            cls, tag, inner = m.group(1), m.group(2), m.group(3)
            who = re.search(r'<span class="who">(.*?)</span>', inner)
            text = html.unescape(re.sub(r"<[^>]+>", "", re.sub(r'<span class="who">.*?</span>', "", inner))).strip()
            if "paren" in cls:
                items.append({"kind": "paren", "text": text})
            else:
                speaker = re.search(r"--speaker:\s*(#[0-9A-Fa-f]{6})", tag).group(1)
                items.append({
                    "kind": "line", "text": text, "who": html.unescape(who.group(1)) if who else "",
                    "speaker": speaker, "src": attr(tag, "data-fx") or attr(tag, "data-src"),
                })
        shots.append({"angle": angle, "art": art, "items": items})
    return title, riddle, shots


def prefix_art(art: str, sid: str) -> str:
    """Make in-art ids unique in the assembled film and swap fonts for a bundled one."""
    for old in set(re.findall(r' id="([^"]+)"', art)):
        art = art.replace(f' id="{old}"', f' id="{sid}-{old}"')
        art = art.replace(f"url(#{old})", f"url(#{sid}-{old})").replace(f'href="#{old}"', f'href="#{sid}-{old}"')
    art = re.sub(r'font-family="[^"]*"', f'font-family="{ART_FONT}"', art)
    art = re.sub(r"font-family:[^;\"]*", f"font-family:{ART_FONT}", art)
    return art


def shot_scene(sid: str, shot: dict, story_dir: Path, audio_dir: Path):
    """Return (scene html, duration, [(abs-offset, audio rel path, dur)])."""
    t, caps, voices, shakes = LEAD, [], [], []
    for it in shot["items"]:
        if it["kind"] == "beat":
            t += it["dur"]
            continue
        if it["kind"] == "paren":
            caps.append({**it, "start": t})
            t += max(PAREN, 0.5 + 0.3 * len(it["text"].split()))
            continue
        src = story_dir / it["src"]
        dur = probe(src)
        dest = audio_dir / src.name
        if not dest.exists():
            shutil.copyfile(src, dest)
        voices.append((t, f"assets/audio/{src.name}", dur))
        caps.append({**it, "start": t})
        shakes.append((t, dur))
        t += max(dur + GAP, 0.5 + 0.3 * len(it["text"].split()))
    total = round(t - GAP + TAIL if voices or caps else 3.0, 3)
    for i, c in enumerate(caps):
        end = caps[i + 1]["start"] if i + 1 < len(caps) else total - 0.04
        c["dur"] = round(end - c["start"], 3)

    cap_html = []
    for i, c in enumerate(caps):
        cid = f"{sid}-cap{i + 1}"
        if c["kind"] == "paren":
            body = f'<p class="paren">{html.escape(c["text"])}</p>'
        else:
            body = (f'<p class="who" style="color:{c["speaker"]}">{html.escape(c["who"])}</p>'
                    f'<p class="line" style="color:{c["speaker"]}">{html.escape(c["text"])}</p>')
        cap_html.append(
            f'<div id="{cid}" class="cap clip" data-start="{c["start"]:.3f}" data-duration="{c["dur"]:.3f}" '
            f'data-track-index="2"><div class="cap-in">{body}</div></div>')

    js = [f'const tl = gsap.timeline({{ paused: true }});',
          f'tl.fromTo("#{sid}-cam", {{ scale: 1 }}, {{ scale: 1.035, duration: {total:.3f}, ease: "none" }}, 0);']
    k = 0
    step = 0.0
    while step < total:
        js.append(f'tl.set("#{sid}-noise", {{ attr: {{ seed: {SEEDS[k % 3]} }} }}, {step:.3f});')
        k += 1
        step += BOIL_STEP
    for i, c in enumerate(caps):
        js.append(f'tl.fromTo("#{sid}-cap{i + 1} .cap-in", {{ y: 14, opacity: 0 }}, '
                  f'{{ y: 0, opacity: 1, duration: 0.18, ease: "power3.out" }}, {c["start"]:.3f});')
    if "shake" in shot["art"]:
        for start, dur in shakes:
            n = int(dur * 12)
            for j in range(n):
                x, y = SHAKE[j % len(SHAKE)]
                js.append(f'tl.set("#{sid}-art .shake", {{ x: {x}, y: {y} }}, {start + j / 12:.3f});')
            js.append(f'tl.set("#{sid}-art .shake", {{ x: 0, y: 0 }}, {start + n / 12:.3f});')
    js.append(f'window.__timelines["{sid}"] = tl;')

    scene = f"""<template>
  <style>
    #root {{ position: absolute; inset: 0; background: {FRAME}; overflow: hidden; }}
    #{sid}-frame {{
      position: absolute; left: 108px; top: 44px; width: 864px; height: 1080px;
      overflow: hidden; border-radius: 10px 10px 22px 22px; background: {FRAME};
      -webkit-mask:
        radial-gradient(circle at 50% 100%, #000 18px, transparent 18.5px) 0 0 / 36px 18px repeat-x,
        linear-gradient(#000 0 0) 0 17px / 100% 100% no-repeat;
      mask:
        radial-gradient(circle at 50% 100%, #000 18px, transparent 18.5px) 0 0 / 36px 18px repeat-x,
        linear-gradient(#000 0 0) 0 17px / 100% 100% no-repeat;
    }}
    #{sid}-cam {{ position: absolute; inset: 0; transform-origin: 50% 55%; }}
    #{sid}-art svg {{ display: block; width: 864px; height: 1080px; }}
    #{sid}-art .boil {{ filter: url(#{sid}-boil); }}
    #{sid}-caps .cap {{
      position: absolute; left: 60px; right: 60px; top: 1150px; height: 170px;
      display: flex; align-items: center; justify-content: center; text-align: center;
    }}
    #{sid}-caps .cap-in {{ width: 100%; }}
    #{sid}-caps p {{ margin: 0; }}
    #{sid}-caps .who {{ font: 700 28px/1.2 Outfit, sans-serif; letter-spacing: 0.16em; text-transform: uppercase; opacity: 0.85; margin-bottom: 8px; }}
    #{sid}-caps .line {{ font: 700 46px/1.15 Outfit, sans-serif; text-wrap: balance; }}
    #{sid}-caps .paren {{ font: italic 400 36px/1.2 Nunito, sans-serif; color: #B9B0C8; }}
  </style>
  <div id="root" data-composition-id="{sid}" data-width="{W}" data-height="{H}">
    <svg width="0" height="0" style="position:absolute" aria-hidden="true">
      <filter id="{sid}-boil" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence id="{sid}-noise" type="fractalNoise" baseFrequency="0.025" numOctaves="2" seed="1" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="1.8" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </svg>
    <div id="{sid}-frame"><div id="{sid}-cam"><div id="{sid}-art" data-layout-ignore>{prefix_art(shot["art"], sid)}</div></div></div>
    <div id="{sid}-caps">
      {chr(10).join("      " + c for c in cap_html).strip()}
    </div>
  </div>
  <script>
    {chr(10).join("    " + line for line in js).strip()}
  </script>
</template>
"""
    return scene, total, voices


def title_scene(num: int, title: str, riddle: str, accent: str, dur: float) -> str:
    return f"""<template>
  <style>
    #root {{ position: absolute; inset: 0; background: {FRAME}; overflow: hidden; }}
    #title-wrap {{ position: absolute; left: 108px; right: 108px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center; gap: 28px; }}
    #title-num {{ font: 700 28px/1 Outfit, sans-serif; letter-spacing: 0.2em; color: #CAC4D0; }}
    #title-name {{ transform-origin: 0 50%; font: 900 128px/0.95 Outfit, sans-serif; color: {accent}; letter-spacing: -0.02em; }}
    #title-riddle {{ font: 400 40px/1.3 Nunito, sans-serif; color: #E6E0E9; max-width: 800px; }}
  </style>
  <div id="root" data-composition-id="title" data-width="{W}" data-height="{H}">
    <div id="title-wrap">
      <p id="title-num" style="margin:0">{num:02d} / 05 · BATCH</p>
      <h1 id="title-name" style="margin:0">{html.escape(title)}</h1>
      <p id="title-riddle" style="margin:0">{html.escape(riddle)}</p>
    </div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    tl.fromTo("#title-name", {{ scale: 1 }}, {{ scale: 1.03, duration: {dur:.2f}, ease: "none" }}, 0);
    tl.fromTo("#title-riddle", {{ y: 20, opacity: 0 }}, {{ y: 0, opacity: 1, duration: 0.4, ease: "power3.out" }}, 0.3);
    window.__timelines["title"] = tl;
  </script>
</template>
"""


# M3 "cookie" shape: 12 scallops round a circle, built once here so the film needs no shape library.
def cookie_path(cx=150, cy=150, r=118, depth=14, lobes=12, steps=96) -> str:
    import math
    pts = []
    for i in range(steps):
        a = 2 * math.pi * i / steps
        rr = r + depth * math.cos(lobes * a)
        pts.append(f"{cx + rr * math.cos(a):.1f} {cy + rr * math.sin(a):.1f}")
    return "M" + " L".join(pts) + " Z"


def bravo_scene() -> str:
    return f"""<template>
  <style>
    #root {{ position: absolute; inset: 0; background: {FRAME}; overflow: hidden; }}
    #bravo-card {{ position: absolute; left: 80px; right: 80px; top: 300px; height: 750px; border-radius: 48px; background: #4F378B; }}
    #bravo-shape {{ position: absolute; left: 50%; top: 70px; width: 300px; height: 300px; margin-left: -150px; }}
    #bravo-text {{ position: absolute; left: 60px; right: 60px; top: 410px; text-align: center; }}
    #bravo-head {{ font: 900 120px/1 Outfit, sans-serif; color: #EADDFF; margin: 0; }}
    #bravo-sub {{ font: 400 36px/1.3 Nunito, sans-serif; color: #EADDFF; margin: 24px 0 0; }}
    #bravo-note {{ font: 400 28px/1.4 Nunito, sans-serif; color: #CCC2DC; margin: 28px 0 0; }}
  </style>
  <div id="root" data-composition-id="bravo" data-width="{W}" data-height="{H}">
    <div id="bravo-card">
      <svg id="bravo-shape" viewBox="0 0 300 300" aria-hidden="true"><path id="bravo-cookie" d="{cookie_path()}" fill="#D0BCFF"/></svg>
      <div id="bravo-text">
        <h1 id="bravo-head">Bravo!</h1>
        <p id="bravo-sub">Stories broken &amp; written with the bravo skill.</p>
        <p id="bravo-note">Clap: synthetic FFmpeg applause (BBC Sound Effects version kept local, RemArc licence).</p>
      </div>
    </div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    tl.fromTo("#bravo-card", {{ y: 80, opacity: 0 }}, {{ y: 0, opacity: 1, duration: 0.5, ease: "back.out(1.4)" }}, 0.1);
    tl.fromTo("#bravo-shape", {{ scale: 0.4, rotation: -90 }}, {{ scale: 1, rotation: 0, duration: 0.7, ease: "back.out(1.8)" }}, 0.3);
    tl.fromTo("#bravo-cookie", {{ rotation: 0 }}, {{ svgOrigin: "150 150", rotation: 45, duration: {BRAVO_DUR - 1.1:.2f}, ease: "none" }}, 1.0);
    tl.fromTo("#bravo-head", {{ y: 30, opacity: 0 }}, {{ y: 0, opacity: 1, duration: 0.35, ease: "power3.out" }}, 0.55);
    tl.fromTo("#bravo-sub", {{ y: 20, opacity: 0 }}, {{ y: 0, opacity: 1, duration: 0.35, ease: "power3.out" }}, 0.8);
    tl.fromTo("#bravo-note", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.4, ease: "power1.out" }}, 1.1);
    window.__timelines["bravo"] = tl;
  </script>
</template>
"""


def build(story_dir: Path, num: int):
    slug = story_dir.name
    out = ROOT / "films" / slug
    if out.exists():
        for sub in ("compositions", "assets"):
            shutil.rmtree(out / sub, ignore_errors=True)
    (out / "compositions").mkdir(parents=True, exist_ok=True)
    audio_dir = out / "assets" / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)

    title, riddle, shots = parse_story(story_dir / "index.html")
    first_line = next(i for s in shots for i in s["items"] if i["kind"] == "line")
    title_dur = round(max(TITLE_DUR, 1.3 + 0.3 * len(riddle.split())), 2)
    (out / "compositions" / "title.html").write_text(title_scene(num, title, riddle, first_line["speaker"], title_dur))

    hosts, audios = [], []
    t = title_dur
    hosts.append(("title", 0.0, title_dur))
    for i, shot in enumerate(shots, 1):
        sid = f"shot{i}"
        scene, dur, voices = shot_scene(sid, shot, story_dir, audio_dir)
        (out / "compositions" / f"{sid}.html").write_text(scene)
        hosts.append((sid, t, dur))
        for off, src, vdur in voices:
            audios.append((f"vo{len(audios) + 1}", t + off, vdur, src, 1))
        t += dur
    (out / "compositions" / "bravo.html").write_text(bravo_scene())
    shutil.copyfile(ROOT / "assets/audio/clap-preview.wav", audio_dir / "clap-preview.wav")
    clap = probe(audio_dir / "clap-preview.wav")
    hosts.append(("bravo", t, BRAVO_DUR))
    audios.append(("clap", t + 0.4, clap, "assets/audio/clap-preview.wav", 2))
    total = round(t + BRAVO_DUR, 3)

    host_html = "\n".join(
        f'      <div id="{h}" data-composition-id="{h}" data-composition-src="compositions/{h}.html" '
        f'data-start="{s:.3f}" data-duration="{d:.3f}" data-track-index="1" data-track-kind="graphics" '
        f'data-width="{W}" data-height="{H}"></div>' for h, s, d in hosts)
    audio_html = "\n".join(
        f'      <audio id="{a}" class="clip" src="{src}" data-start="{s:.3f}" data-duration="{d:.3f}" '
        f'data-track-index="{lane + 1}" data-volume="1"></audio>' for a, s, d, src, lane in audios)
    (out / "index.html").write_text(f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={W}, height={H}" />
    <title>{html.escape(title)} · batch film</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ width: {W}px; height: {H}px; overflow: hidden; background: {FRAME}; }}
    </style>
  </head>
  <body>
    <!-- Generated by scripts/build-films.py from stories/{slug}/index.html; edit the story page and rebuild. -->
    <div id="root" data-composition-id="main" data-start="0" data-duration="{total:.3f}" data-width="{W}" data-height="{H}">
{host_html}
{audio_html}
    </div>
    <script>
      window.__timelines["main"] = gsap.timeline({{ paused: true }});
    </script>
  </body>
</html>
""")
    (out / "hyperframes.json").write_text(json.dumps({
        "$schema": "https://hyperframes.heygen.com/schema/hyperframes.json",
        "paths": {"blocks": "compositions", "components": "compositions/components", "assets": "assets"},
        "authoringSkill": "hyperframes",
    }, indent=2) + "\n")
    return slug, total, len(shots), len(audios) - 1


def main():
    wanted = set(sys.argv[1:])
    stories = sorted(p for p in (ROOT / "stories").iterdir() if (p / "index.html").exists())
    for num, d in enumerate(stories, 1):
        if wanted and d.name not in wanted:
            continue
        slug, total, n, v = build(d, num)
        assert n >= 5 and v > 0, f"{slug}: {n} shots, {v} voice clips"
        print(f"{slug}: {total:.1f} s, {n} shots, {v} voice clips")


if __name__ == "__main__":
    main()
