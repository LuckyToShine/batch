# batch: design system

Five short stories, broken and written with the `bravo` skill, each previewed as an **asset and
colour palette page**: palette swatches, the story's visual assets and the characters' Kokoro voice
lines, closing with the `bravo` credit and a clap. There is no video render; every asset is built so
it can be dropped into a HyperFrames composition later.

The system is Material 3 Expressive, taken from the kit in `./assets/m3/` (unpacked from
`kitm3.zip`): seed `#6750A4`, Claro (light) and Oscuro (dark).

## Files

| Path | What |
| --- | --- |
| `./assets/m3/` | The M3 Expressive kit as shipped: `theme/m3-theme.css`, `theme/m3-masks.css`, `lib/m3-shapes.js` (shape paths), `lib/m3-motion.js` (GSAP springs), `previews/*.html` |
| `./styles/m3-tokens.css` | Seed roles for `[data-theme="light"]` and `[data-theme="dark"]`, shape, motion and spacing tokens |
| `./styles/preview.css` | Shared components: top bar, pill buttons, theme toggle, chips, cards, swatches, asset grid, voice rows, progress, FAB, shapes, `bravo` credit, hub cards |
| `./scripts/preview.js` | Theme toggle, swatch copy, shape morphs, voice playback, "Play all" then clap |
| `./scripts/voice-lines.py` | `lines.json` to normalized Kokoro WAVs + `audio/manifest.json` |
| `./scripts/build-clap.sh` | BBC clap (local only) or synthetic applause preview |
| `./scripts/contrast.py` | WCAG contrast ratio of two hex colours |
| `./stories/<slug>/` | One story: `index.html`, `palette.json`, `lines.json`, `audio/*.wav`, `audio/manifest.json` |

## Colour

Roles come from the kit (`--primary`, `--on-primary`, `--primary-container`, … `--surface-container-highest`).
The theme is `data-theme` on `<html>`, set by the Claro / Oscuro toggle and remembered in `localStorage`.

Each story adds a **sub-palette harmonized with `#6750A4`**: its hues lean toward the seed (shifted
toward violet, chroma kept moderate) so the stories sit together in the hub. Every story defines, for
light **and** dark:

| Token | Use |
| --- | --- |
| `--story-accent` / `--on-story-accent` | Buttons, play buttons, badges, shapes |
| `--story-container` / `--on-story-container` | Tonal cards, FAB, playing voice row |
| `--story-1` … `--story-n` | Story-specific colours used by its SVG assets (3 to 6) |
| `--char-<name>` / `--on-char-<name>` | One badge colour pair per character |

Rules:
- Text pairs reach **4.5:1** (WCAG AA) in both themes; large display text and badges at least **3:1**.
  Check with `python3 ./scripts/contrast.py '#fg' '#bg'` and write the ratio into `palette.json`.
- SVG assets use `var(--story-*)` and kit roles for fills so they follow the theme toggle.

### `palette.json`

```json
{
  "story": "GET OUT",
  "slug": "01-get-out",
  "seed": "#6750A4",
  "tokens": [
    {
      "name": "Ghost glow",
      "var": "--story-accent",
      "light": "#5b4b9a",
      "dark": "#cbbcff",
      "on": "--on-story-accent",
      "contrast": { "light": "7.12:1 on #ffffff", "dark": "8.40:1 on #2a1f5c" },
      "use": "Ghost body, play buttons"
    }
  ]
}
```

## Shape

Corner scale `--m3-shape-xs` (4 px) to `--m3-shape-xxl` (48 px) and `--m3-shape-full`. Pills for
buttons and badges, `xl` (28 px) for cards, `xxl` for the credit card. Expressive shapes come from
`./assets/m3/lib/m3-shapes.js` (`window.M3Shapes`, 100×100 paths): `soft-burst`, `burst`,
`sided-cookie4/9/12`, `heart`, `gem`, `flower`, `sunny`, `very-sunny`, `puffy-diamond`, `pentagon`,
`clamshell`, `leaf-clover4`, `oval`, `pill`, `arch`, `fan`, `boom`, `soft-boom`, `diamond`,
`triangle`, `semicircle`, `square`, `circle`.

A morphable shape is `<svg class="shape-svg" viewBox="0 0 100 100" data-shapes="soft-burst,sided-cookie9,heart"><path/></svg>`;
`preview.js` fills the path and builds a paused GSAP timeline that morphs through the list on click.

## Motion

Expressive springs, from the kit's `lib/m3-motion.js`:

| Token | GSAP ease | CSS approximation | Use |
| --- | --- | --- | --- |
| spatialFast | `elastic.out(1, 0.6)` | `--m3-spring-fast` | Presses, shape morphs |
| spatial | `back.out(1.7)` | `--m3-spring` | Entrances, hover lift |
| spatialSoft | `back.out(1.15)` | `--m3-spring-soft` | Large surfaces |
| effects | `power2.out` | `--m3-effects` | Colour and opacity, never bouncy |

Seek-safe rule: motion that could end up in a video is a `gsap.timeline({ paused: true })`, never
`requestAnimationFrame`, timers or CSS keyframe loops. Pages only `restart()` those timelines on input.
Hover and press feedback may use CSS transitions (UI only, never rendered).

## Type

Google Sans Flex (variable, from the kit's CDN source), `font-stretch` 110–115% and weight 800 for
display text. Body 1rem / 1.5.

## Audio

- Voices: Kokoro-82M via `node ~/.claude/skills/hyperframes/scripts/plugin-cli.mjs tts` with
  `HYPERFRAMES_PYTHON=./.venv-kokoro/bin/python`. `./scripts/voice-lines.py` normalizes every line
  (`highpass=f=80,loudnorm=I=-16:TP=-1.5:LRA=11`, 24 kHz mono) and measures it with `ffprobe`.
- `text` is the caption on the page; `tts` is the phonetic spelling Kokoro reads: numbers and
  acronyms spelled out ("Day 214" → "Day two hundred fourteen"), ALL-CAPS shouting written in
  normal case with punctuation for emphasis (Kokoro may spell out capitals as letters).
- Clap: `./assets/audio/clap-final.wav` (from your local BBC download, never committed) else
  `./assets/audio/clap-preview.wav` (synthetic). See `./assets/audio/BBC-CLAP-ATTRIBUTION.md`.

## Page markup contract

Every story page (`./stories/<slug>/index.html`) is self-contained HTML with only relative paths:

```html
<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>GET OUT · Assets & palette</title>
  <link rel="stylesheet" href="../../styles/m3-tokens.css" />
  <link rel="stylesheet" href="../../styles/preview.css" />
  <style>
    [data-theme="light"] { --story-accent: #…; --on-story-accent: #…; --story-container: #…; … }
    [data-theme="dark"]  { --story-accent: #…; … }
  </style>
</head>
<body>
  <header class="top-bar">
    <a class="crumb" href="../../index.html">batch</a> <span>/</span> <b>GET OUT</b>
    <span class="spacer"></span>
    <div class="theme-toggle" role="group" aria-label="Theme">
      <button data-set-theme="light" aria-pressed="true">Claro</button>
      <button data-set-theme="dark" aria-pressed="false">Oscuro</button>
    </div>
  </header>
  <main class="page">
    <section class="hero">…eyebrow, h1, .riddle, morphable hero shape…</section>
    <section class="section" id="palette"><h2>Palette</h2><div class="swatches">
      <button class="swatch" data-hex="#5b4b9a" data-var="--story-accent"
              style="--sw: var(--story-accent); --sw-on: var(--on-story-accent)">
        <span class="fill">Aa <small>7.1:1</small></span>
        <span class="meta"><b>Ghost glow</b><code>--story-accent</code><code>#5b4b9a / #cbbcff</code>
          <span class="contrast">7.12:1 on --on-story-accent</span></span>
      </button>
    </div></section>
    <section class="section" id="assets"><h2>Assets</h2><div class="assets">
      <figure class="asset"><div class="stage"><svg viewBox="…" role="img" aria-label="…">…</svg></div>
        <figcaption><b>Ceiling ghost</b><span>Inflated, night 1</span></figcaption></figure>
    </div></section>
    <section class="section" id="voices"><h2>Voices <small>Kokoro-82M</small></h2>
      <button class="btn tonal" data-play-all>Play all, then clap</button>
      <div class="voices">
        <div class="voice" style="--badge: var(--char-ghost); --badge-on: var(--on-char-ghost)">
          <span class="badge">GHOST</span>
          <div><q>GET. OUT.</q><span class="meta">am_onyx · 0.83 s</span><div class="progress"><i></i></div></div>
          <button class="play" aria-label="Play GHOST: GET. OUT."><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button>
          <audio preload="none" src="audio/01-ghost-get-out.wav"></audio>
        </div>
      </div>
    </section>
    <footer class="bravo-credit">…see below…</footer>
  </main>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/gsap.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/MorphSVGPlugin.min.js"></script>
  <script src="../../assets/m3/lib/m3-shapes.js"></script>
  <script src="../../scripts/preview.js"></script>
</body>
</html>
```

The page ends with the `bravo` credit footer, the same on every page (paths relative to the page):

```html
<footer class="bravo-credit" id="credit">
  <svg class="shape-svg burst" viewBox="0 0 100 100" data-shapes="soft-burst,sided-cookie12,burst,flower" aria-label="Clap burst"><path/></svg>
  <div>
    <h2>Bravo!</h2>
    <p>Stories broken &amp; written with the <code>bravo</code> skill.</p>
    <button class="btn" data-clap>Play Bravo Clap</button>
    <p class="bbc-note">Clap: BBC Sound Effects (<a href="https://sound-effects.bbcrewind.co.uk/">sound-effects.bbcrewind.co.uk</a>),
      RemArc licence, kept local and never redistributed here; this public copy plays a synthetic FFmpeg applause.
      See <a href="../../assets/audio/BBC-CLAP-ATTRIBUTION.md">BBC-CLAP-ATTRIBUTION.md</a>.</p>
  </div>
  <audio id="bravo-clap" preload="auto">
    <source src="../../assets/audio/clap-final.wav" type="audio/wav" />
    <source src="../../assets/audio/clap-preview.wav" type="audio/wav" />
  </audio>
</footer>
```

## SVG asset rules

- Inline SVG, hand-written, flat M3 shapes: rounded geometry, no gradients beyond one subtle fill,
  2–3 px strokes only where needed, fills from `var(--story-*)` / kit roles so both themes work.
- Every SVG has `role="img"` and an `aria-label`. Ids inside SVGs are prefixed with the story slug
  number (`s01-…`) so pages never collide when assets are reused in one composition.
- Character silhouettes read at 64 px: big simple shapes, one defining prop each.
- No emoji as icons, no raster images, no external fetches besides the CDN scripts above.
