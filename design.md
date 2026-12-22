# batch: design system

Five short comedy stories, broken and written with the `bravo` skill. Each story has one preview page
showing its two-tone palette, its character and prop turnarounds, a multi-angle camera stage with the
Kokoro voice lines, and the `bravo` credit with a clap. There is no video render. Every piece of art is
built so it can be dropped into a HyperFrames composition later.

Two visual domains, never mixed:

| Domain | Owns | Built from |
| --- | --- | --- |
| **UI chrome: Material 3 Expressive** | page layout, app bar, palette board, chips, buttons, cards, FAB menu, progress, morphing shapes, credit | BeerCSS 5.0.3 + the kit in `./assets/m3/` (from `kitm3.zip`) + `./styles/m3-tokens.css` + `./styles/stage.css` |
| **Story art: two-tone ink** (Glopsicle-style) | everything inside `.art` panels and `.viewport` frames | hand-written inline SVG, rules below |

The UI never draws story art. The art never uses UI colours. Neither uses Corporate Memphis
(see [Banned](#banned)).

## Files

| Path | What |
| --- | --- |
| `./assets/m3/` | The M3 Expressive kit as shipped: `theme/m3-theme.css`, `lib/m3-shapes.js` (`window.M3Shapes`), `lib/m3-motion.js`, `previews/*.html` |
| `./styles/m3-tokens.css` | Exact seed roles for `.m3-light` (Claro) and `.m3-dark` (Oscuro), shape, motion and stage tokens |
| `./styles/stage.css` | Layout + every page component class named below |
| `./scripts/m3-components.js` | Theme, FAB menu, tier chips, boil chip, FX chip, copy, morphs, angle tabs, voice player, clap |
| `./scripts/glopsicle-boil.js` | Deterministic 8 fps line boil (`#glop-boil` filter), stepped shake and snap helpers |
| `./scripts/check-glop.py` | Gate: `python3 ./scripts/check-glop.py ./stories/<slug>/index.html` must print `OK` |
| `./scripts/voice-lines.py`, `./scripts/contrast.py`, `./scripts/build-clap.sh` | Kokoro lines, WCAG ratio, clap |
| `./stories/<slug>/` | `index.html`, `palette.json`, `thumb.svg`, `lines.json`, `audio/*.wav` + `manifest.json`, optional `audio/fx/*.wav` |

## Colour: UI (Material 3, seed `#6750A4`)

| Role | Claro | Oscuro |
| --- | --- | --- |
| `--surface` | `#FEF7FF` | `#141218` |
| `--surface-container-low` | `#F7F2FA` | `#1D1B20` |
| `--surface-container` | `#F3EDF7` | `#211F26` |
| `--surface-container-high` | `#ECE6F0` | `#2B2930` |
| `--primary` / `--on-primary` | `#6750A4` / `#FFFFFF` | `#D0BCFF` / `#381E72` |
| `--primary-container` / `--on-primary-container` | `#EADDFF` / `#21005D` | `#4F378B` / `#EADDFF` |
| `--secondary-container` / `--on-secondary-container` | `#E8DEF8` / `#4A4458` | `#4A4458` / `#E8DEF8` |
| `--on-surface` / `--on-surface-variant` | `#1D1B20` / `#49454F` | `#E6E0E9` / `#CAC4D0` |

The theme is a class on `<body>` (`m3-light` / `m3-dark`), toggled by any `[data-toggle-theme]` button
and saved in `localStorage` (`batch-theme`). Cards step tonally (`surface-container-low` → `-container` →
`-high`) with **no drop shadows**. Stories do **not** recolour the UI; their colour lives in the art and
the palette board.

## Colour: story art (two-tone)

**Every character and every foreground prop is exactly two colours:**

1. **Fill**: one saturated, flat, unshaded colour filling the whole silhouette.
2. **Ink**: a dark shade of the **same hue**, used for every outline, fold, wrinkle, eyelid, finger,
   tooth line and texture hatch. Never black.

The only third colour: **inside a wide-open mouth**, one intermediate dark tone of the same hue
(`data-mouth`). Teeth and tongue highlights stay in the fill colour.

**Backgrounds** are flat and quiet: one sky/wall tone + one floor/horizon tone, desaturated and dark
enough that the fills pop (they sit on the obsidian stage frame `#0B0910`), plus at most a few thin
texture lines or one flat light source (a lamp, a window, a cream sun). No black, no gradients.

## Shape and motion (UI)

Corners: `--m3-shape-xl` 28 px cards, `--m3-shape-xxl` 48 px stage/credit/hero, `9999px` pills.
Morphing shapes: `<svg class="m3-morph" viewBox="0 0 100 100" data-shapes="sided-cookie9,soft-burst,gem"><path/></svg>`
(names from `./assets/m3/lib/m3-shapes.js`: `soft-burst`, `burst`, `sided-cookie4/9/12`, `heart`, `gem`,
`flower`, `sunny`, `very-sunny`, `puffy-diamond`, `pentagon`, `clamshell`, `leaf-clover4`, `oval`, `pill`,
`arch`, `fan`, `boom`, `soft-boom`, `diamond`, `triangle`, `semicircle`, `square`, `circle`). A static
kit shape anywhere: `<path data-shape="gem"/>`. Morphs are paused GSAP timelines (MorphSVG, eases from
`m3-motion.js`: `elastic.out(1, 0.6)`, `back.out(1.7)`) restarted on click. Never `requestAnimationFrame`.

## Art rules

### Silhouette vs. face

- **Bodies are absurdly simple**: pill, thumb, block, refrigerator, noodle, puffy parka-blob, bedsheet
  blob. No necks, no outfits, no clothing blocks, no hair tufts, no accessories beyond the one defining
  prop the brief names (glasses, headset, scarf). Stubby mitten or 3-nub hands in wide shots. One
  oversized facial anchor (bulbous nose, wide jaw, boxy head).
- **Faces carry the acting**, in three tiers. Every character has all three:
  - **Tier 1 Deadpan**: heavy flat upper lids drooping to half over tiny dot pupils, a flat brow bar,
    a straight mouth, slight slump, minimal lines.
  - **Tier 2 Tense**: narrowed asymmetric lids, knit brows, 2–4 tight under-eye stress creases,
    pinched grimace, crossed arms or slump.
  - **Tier 3 Rotoscope**: the body stays simple; the face explodes into near-realistic detail:
    bulging eyes with pinprick pupils and radial vein lines, forehead furrows, nasolabial folds,
    crow's-feet, eye bags; an unhinged jaw or clenched grimace with **individually drawn upper and
    lower teeth, gumline, wrinkled lip corners**, tongue, uvula, a thin drool strand; and where a hand
    acts (pointing, clutching, grabbing) a **huge foreshortened hand** with knuckle wrinkles, palm
    creases, bent thumb and fingernails, pushed at the lens.
- **Off-model stretch**: on sudden shouts a body may stretch tall and narrow with a vertical O or
  rectangular shout mouth, then snap back on the next cut.

### Line

- `stroke-linecap="round"` and `stroke-linejoin="round"` everywhere.
- Outer silhouette 2.5–4.5 px, inner wrinkles/teeth/creases 1.2–2.2 px, varied by hand.
- Organic, slightly imperfect Béziers (`c`/`s`/`q` paths). Use `<circle>`/`<ellipse>` only for pupils,
  dots and eyeballs, never to build a body. No `<rect>` + `<circle>` stick figures.

### Markup

Wrap every character or prop instance in an entity group. All colours inside are **literal hex** from
its declared pair (the checker enforces this):

```html
<g class="boil" data-entity="ghost" data-fill="#B8FFE6" data-ink="#0F4F44" data-mouth="#1F7A68"
   stroke-linecap="round" stroke-linejoin="round">
  <path d="…" fill="#B8FFE6" stroke="#0F4F44" stroke-width="4"/>
  <g class="tier tier-1">…deadpan face…</g>
  <g class="tier tier-2">…tense face…</g>
  <g class="tier tier-3">…rotoscope face (mouth cavity fill="#1F7A68")…</g>
</g>
```

- `class="boil"` on entity groups (and texture lines) applies the line boil.
- `class="shake"` on a tier-3 group inside a shot makes it micro-shake when that shot plays.
- In camera shots, draw only the tier the beat needs (no `tier-*` classes required there).
- Ids inside SVGs are prefixed with the story number (`s01-…`).
- Every SVG has `role="img"` and an `aria-label` describing the shot or asset.

## Camera grammar

Each story stages **6 shots** (5 minimum), each a 400×500 (4:5) SVG inside the wavy-top viewport:

| Angle | Shot |
| --- | --- |
| **A** | Extreme top-down / bird's-eye establishing: tiny figures in vast empty space |
| **B** | Flat 2D side-profile wide: slapstick, body-language contrast, a dry sight-gag in a corner |
| **C** | Medium two-shot behind a foreground anchor (bed edge, belt, counter, bench, sill) across the bottom third |
| **D** | Extreme over-the-shoulder: one character's giant profile fills 35–40% of the left or right edge, the other acts in the midground |
| **E** | Dutch / low angle: horizon tilted 15–20°, camera behind a foreground shoulder looking UP at a looming tier-3 character |
| **F** | Tight solo deadpan reaction or overhead punchline insert |

Each shot links to one or more Kokoro lines. Hold poses; cut in one frame (`steps(1)`); put a visible
**beat** (`0.4–0.8 s`) before punchlines.

### Captions

Centred under the viewport, on the obsidian frame, coloured in the **speaker's fill hex**. Lowercase for
deadpan or mumbled delivery, ALL CAPS for shouts, dry parentheticals as `.caption.paren`
(`(groan of slight inconvenience)`, `(tiny, to nobody)`, `(long squeak of glass)`).

## Line boil and timing

`./scripts/glopsicle-boil.js` injects one filter, `#glop-boil` (`feTurbulence type="fractalNoise"
baseFrequency="0.025" numOctaves="2"` into `feDisplacementMap scale="1.8"`), and steps its seed through
`[1, 7, 19]` at 8 fps on a paused GSAP timeline registered as `window.__timelines["glop-boil"]` (480
fixed steps, 60 s). The page's `Line boil 8 fps` chip plays/pauses it; a video would seek it or call
`GlopBoil.addBoil(tl, start, duration)`. `GlopBoil.shake(tl, el, start, dur)` adds a 3 px stepped shake
at 12 fps. No `Math.random`, no `requestAnimationFrame`.

## Audio

- Voices: the existing normalized Kokoro WAVs in `./stories/<slug>/audio/` are kept as they are.
  Durations are in `audio/manifest.json`.
- Optional FX companions (never replacing the clean file): `./stories/<slug>/audio/fx/<id>-fx.wav`,
  made with FFmpeg from the clean file, for lines that call for it (ghost boom, kiosk/PA, radio).
  Reference them with `data-fx`; the `FX voices` chip chooses FX or clean. Normalize FX files with
  `loudnorm=I=-16:TP=-1.5:LRA=11` too.
- Clap: `./assets/audio/clap-final.wav` (your local BBC download, never committed) else
  `./assets/audio/clap-preview.wav` (synthetic). See `./assets/audio/BBC-CLAP-ATTRIBUTION.md`.

## Page contract

A story page contains **only** these five parts, in order:

1. App bar (title, riddle chip, theme FAB) + FAB menu.
2. Palette board.
3. Cast and props (turnarounds, tier chips, boil chip).
4. Camera stage.
5. `bravo` credit with the clap.

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>GET OUT · batch</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/beercss@5.0.3/dist/cdn/beer.min.css" />
  <link rel="stylesheet" href="../../assets/m3/theme/m3-theme.css" />
  <link rel="stylesheet" href="../../styles/m3-tokens.css" />
  <link rel="stylesheet" href="../../styles/stage.css" />
</head>
<body class="m3-light">
  <div class="app-bar">
    <a class="crumb" href="../../index.html">batch</a><span>/</span>
    <h1 class="title">GET OUT</h1>
    <span class="chip"><i>psychology</i><span>The ghost thinks it wants an empty house. It has had one for 90 years.</span></span>
    <span class="spacer"></span>
    <button class="m3-fab small" data-toggle-theme aria-label="Switch theme"><i>dark_mode</i></button>
  </div>

  <main class="wrap">
    <section class="sec" id="palette">
      <div class="sec-head"><svg class="m3-morph" viewBox="0 0 100 100" data-shapes="sided-cookie9,soft-burst"><path/></svg>
        <h2>Palette</h2><p>Fill + same-hue ink, one pair per entity</p></div>
      <div class="swatch-board">
        <article class="swatch-card" style="--fill:#B8FFE6; --ink:#0F4F44">
          <svg class="token" viewBox="0 0 100 100" aria-hidden="true"><path class="outer" data-shape="sided-cookie9"/><path class="inner" data-shape="soft-burst" transform="translate(32 32) scale(0.36)"/></svg>
          <h3>GHOST</h3>
          <div class="hexes"><button class="chip" data-copy="#B8FFE6">#B8FFE6</button><button class="chip" data-copy="#0F4F44">#0F4F44</button></div>
          <p class="ratio">ink on fill 8.9:1 · mouth #1F7A68</p>
        </article>
        <!-- one card per character, prop and background pair -->
      </div>
    </section>

    <section class="sec" id="cast">
      <div class="sec-head"><svg class="m3-morph" viewBox="0 0 100 100" data-shapes="gem,heart"><path/></svg><h2>Cast &amp; props</h2></div>
      <div class="toolbar">
        <button class="chip" data-toggle-boil><span class="m3-reveal"><i>check</i></span><span>Line boil 8 fps</span></button>
      </div>
      <div class="cast">
        <article class="char-card" data-tier="1">
          <header>
            <h3>GHOST</h3>
            <span class="pair"><i style="background:#B8FFE6"></i>#B8FFE6 <i style="background:#0F4F44"></i>#0F4F44</span>
            <div class="tiers">
              <button class="chip" data-set-tier="1"><span class="m3-reveal"><i>check</i></span><span>Tier 1: Deadpan</span></button>
              <button class="chip" data-set-tier="2"><span class="m3-reveal"><i>check</i></span><span>Tier 2: Tense</span></button>
              <button class="chip" data-set-tier="3"><span class="m3-reveal"><i>check</i></span><span>Tier 3: Rotoscope</span></button>
            </div>
          </header>
          <div class="turnaround">
            <figure><div class="art"><svg viewBox="0 0 300 300" role="img" aria-label="Ghost, front">…entity with tier-1/2/3…</svg></div><figcaption>Front</figcaption></figure>
            <figure><div class="art"><svg viewBox="0 0 300 300" role="img" aria-label="Ghost, profile">…</svg></div><figcaption>Profile</figcaption></figure>
            <figure><div class="art"><svg viewBox="0 0 300 300" role="img" aria-label="Ghost, inflated">…</svg></div><figcaption>Inflated variant</figcaption></figure>
          </div>
        </article>
      </div>
      <div class="props">
        <article class="prop-card">
          <header><h3>Cereal box</h3><span class="pair"><i style="background:#FFD29D"></i>#FFD29D <i style="background:#7A4212"></i>#7A4212</span></header>
          <div class="art"><svg viewBox="0 0 300 300" role="img" aria-label="Dry cereal box">…</svg></div>
          <p>Dinner, three weeks running.</p>
        </article>
      </div>
    </section>

    <section class="sec" id="stage">
      <div class="sec-head"><svg class="m3-morph" viewBox="0 0 100 100" data-shapes="soft-burst,flower"><path/></svg>
        <h2>Camera angles</h2><p>Click a shot or a tab; play each beat</p></div>
      <article class="stage">
        <div class="toolbar">
          <button data-play-all><i>play_circle</i><span>Play all angles, then clap</span></button>
          <button class="chip" data-toggle-fx><span class="m3-reveal"><i>check</i></span><span>FX voices</span></button>
        </div>
        <div class="angle-tabs" role="tablist">
          <button data-angle="A" role="tab"><span>A · Bird's-eye</span></button>
          <!-- B … F -->
        </div>
        <div class="shots">
          <figure class="shot" data-angle="A">
            <div class="label"><b>A</b> Bird's-eye · 1 a.m., the silent room</div>
            <div class="viewport">
              <div class="vp-art"><svg viewBox="0 0 400 500" role="img" aria-label="…">…background + entities…</svg></div>
              <div class="captions">
                <p class="caption" style="--speaker:#B8FFE6" data-src="audio/01-ghost-get-out.wav" data-fx="audio/fx/01-ghost-get-out-fx.wav" data-dur="1.093"><span class="who">GHOST</span>GET. OUT.</p>
                <span class="beat" data-beat="0.6">beat 0.6 s</span>
                <p class="caption" style="--speaker:#F5B8FF" data-src="audio/02-milo-yeah-youre-right.wav" data-dur="3.029"><span class="who">MILO</span>yeah. you're right. i haven't been out in three weeks.</p>
                <p class="caption paren">(groan of slight inconvenience)</p>
              </div>
            </div>
            <div class="shot-bar">
              <button data-play><i>play_arrow</i><span>Play voice</span></button>
              <progress class="m3-progress wavy" value="0" max="100"></progress>
              <span class="time">0.0 s</span>
            </div>
          </figure>
          <!-- B … F -->
        </div>
      </article>
    </section>

    <article class="bravo-credit" id="credit">
      <svg class="m3-morph" viewBox="0 0 100 100" data-shapes="soft-burst,sided-cookie12,burst,flower" aria-label="Clap burst"><path/></svg>
      <div>
        <h2>Bravo!</h2>
        <p>Stories broken &amp; written with the <code>bravo</code> skill.</p>
        <div class="clap-row">
          <button data-clap><i>celebration</i><span>Play Bravo Clap</span></button>
          <progress class="m3-progress wavy" data-clap-progress value="0" max="100"></progress>
        </div>
        <p class="bbc-note">Clap: BBC Sound Effects (<a href="https://sound-effects.bbcrewind.co.uk/">sound-effects.bbcrewind.co.uk</a>),
          RemArc licence, kept local and never redistributed here; this public copy plays a synthetic FFmpeg applause.
          See <a href="../../assets/audio/BBC-CLAP-ATTRIBUTION.md">BBC-CLAP-ATTRIBUTION.md</a>.</p>
      </div>
      <audio id="bravo-clap" preload="auto">
        <source src="../../assets/audio/clap-final.wav" type="audio/wav" />
        <source src="../../assets/audio/clap-preview.wav" type="audio/wav" />
      </audio>
    </article>
  </main>

  <div class="m3-fab-corner">
    <div class="m3-fab-menu">
      <button class="m3-menu-item" data-toggle-theme><i>dark_mode</i><span>Oscuro</span></button>
      <button class="m3-menu-item" data-go="../../index.html"><i>home</i><span>Back to hub</span></button>
      <button class="m3-menu-item" data-go="#credit"><i>celebration</i><span>Bravo credit</span></button>
    </div>
    <button class="m3-fab large" aria-label="Menu"><i>menu</i></button>
  </div>

  <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/gsap.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/MorphSVGPlugin.min.js"></script>
  <script src="../../assets/m3/lib/m3-shapes.js"></script>
  <script src="../../scripts/glopsicle-boil.js"></script>
  <script src="../../scripts/m3-components.js"></script>
</body>
</html>
```

Notes:
- Icons are Material Symbols ligatures (`<i>check</i>`), loaded by BeerCSS. No emoji.
- Do not use the class `page` (BeerCSS hides it) or put extra BeerCSS layout tags (`nav`, `aside`) at body level.
- `palette.json` lists every entity pair: `{"story","slug","entities":[{"name","role":"character|prop|background","fill","ink","mouth?","contrast":"ink on fill N:1","caption_contrast":"fill on #0B0910 N:1"}]}`.
- `thumb.svg` is a standalone 400×500 copy of the story's best shot (literal colours, no filter, no
  scripts) for the hub card.

## Banned

Corporate Memphis and generic SaaS art, anywhere:
- lineless pastel people, tiny heads, giant noodle or swooping rubber limbs;
- multi-coloured outfits, layered clothing blocks, hair tufts, decorative accessories;
- gradients, radial glows, drop shadows, blur, airbrushed shading on bodies or props;
- floating abstract blobs, confetti, leaves, generic flat icons standing in for story art;
- uniform-stroke `<circle>` + `<rect>` stick people;
- black (`#000`) outlines or fills in the art;
- generic white/grey cards that are not the kit's M3 surfaces.

`python3 ./scripts/check-glop.py ./stories/<slug>/index.html` enforces the colour, gradient, black,
tier, angle, caption, audio and credit rules. It must print `OK`.
