/* ==========================================================================
   M3 Expressive kit for HyperFrames: motion helpers (GSAP 3)
   Every helper ADDS tweens to a timeline you own, at an absolute time `at`
   (seconds, local to that timeline). Nothing here plays, loops forever or
   reads the clock, so HyperFrames can seek any frame.

   Load order: gsap.min.js, MorphSVGPlugin.min.js, m3-shapes.js, m3-motion.js
   ========================================================================== */
(function (g) {
  "use strict";
  var gsap = g.gsap;
  if (!gsap) throw new Error("m3-motion: load gsap.min.js first");
  if (g.MorphSVGPlugin) gsap.registerPlugin(g.MorphSVGPlugin);

  /* M3 Expressive motion, mapped to GSAP eases.
     spatial* = position, size, shape (springy). effects = color, opacity (no bounce). */
  var EASE = {
    spatialFast: "elastic.out(1, 0.6)",
    spatial: "back.out(1.7)",
    spatialSoft: "back.out(1.15)",
    effects: "power2.out",
    emphasized: "expo.out",
    standard: "power2.inOut",
    exit: "power2.in",
  };

  function $all(scope, sel) {
    if (!sel) return [];
    if (typeof sel !== "string") return sel.length !== undefined ? Array.prototype.slice.call(sel) : [sel];
    return Array.prototype.slice.call(scope.querySelectorAll(sel));
  }
  function one(scope, sel) {
    return typeof sel === "string" ? scope.querySelector(sel) : sel;
  }
  /* Resolve a theme token (e.g. "--primary") on an element to a real color,
     because GSAP cannot interpolate var(). */
  function token(el, name) {
    return getComputedStyle(el).getPropertyValue(name).trim();
  }
  function rgba(hex, a) {
    var h = hex.replace("#", "");
    if (h.length === 3) h = h.replace(/(.)/g, "$1$1");
    var n = parseInt(h, 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }
  function rem(n) {
    return n * parseFloat(getComputedStyle(document.documentElement).fontSize) + "px";
  }
  function corners(el, tl, at, dur, ease, r) {
    var v = Array.isArray(r) ? r : [r, r, r, r];
    tl.to(el, {
      borderTopLeftRadius: v[0],
      borderTopRightRadius: v[1],
      borderBottomRightRadius: v[2],
      borderBottomLeftRadius: v[3],
      duration: dur,
      ease: ease,
    }, at);
  }

  var M3 = {
    EASE: EASE,
    token: token,
    rem: rem,

    /* Springy entrance. targets: selector (inside scope), element or list. */
    enter: function (tl, scope, targets, at, o) {
      o = o || {};
      var els = $all(scope, targets);
      if (!els.length) return at;
      var stagger = o.stagger != null ? o.stagger : 0.08;
      tl.fromTo(els, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: EASE.effects, stagger: stagger }, at);
      tl.fromTo(els,
        { y: o.y != null ? o.y : 48, x: o.x || 0, scale: o.scale != null ? o.scale : 0.8, rotation: o.rotate || 0 },
        { y: 0, x: 0, scale: 1, rotation: 0, duration: o.duration || 0.7, ease: o.ease || EASE.spatial, stagger: stagger },
        at);
      return at + (els.length - 1) * stagger + (o.duration || 0.7);
    },

    /* Quick exit (accelerating). */
    exit: function (tl, scope, targets, at, o) {
      o = o || {};
      var els = $all(scope, targets);
      if (!els.length) return at;
      var stagger = o.stagger != null ? o.stagger : 0.04;
      tl.to(els, {
        opacity: 0, y: o.y != null ? o.y : -24, scale: o.scale != null ? o.scale : 0.92,
        duration: o.duration || 0.35, ease: EASE.exit, stagger: stagger,
      }, at);
      return at + (els.length - 1) * stagger + (o.duration || 0.35);
    },

    /* Expressive press: the pill squashes and its corners tighten, then springs back. */
    press: function (tl, scope, target, at, o) {
      o = o || {};
      var el = one(scope, target);
      if (!el) return at;
      var cs = getComputedStyle(el);
      var orig = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius];
      var tight = o.radius || rem(0.75);
      tl.to(el, { scale: o.squash || 0.92, duration: 0.12, ease: EASE.effects }, at);
      corners(el, tl, at, 0.12, EASE.effects, tight);
      tl.to(el, { scale: 1, duration: 0.7, ease: EASE.spatialFast }, at + 0.16);
      corners(el, tl, at + 0.16, 0.7, EASE.spatialFast, orig);
      return at + 0.86;
    },

    /* Connected button group: select item `index`. The selected item turns
       primary, goes fully round and gets wider. */
    select: function (tl, scope, group, index, at, o) {
      o = o || {};
      var g0 = one(scope, group);
      var items = $all(g0, "button");
      var dur = o.instant ? 0 : 0.55;
      var big = rem(2), small = rem(0.5);
      var sel = { bg: token(g0, "--primary"), fg: token(g0, "--on-primary") };
      var off = { bg: token(g0, "--secondary-container"), fg: token(g0, "--on-secondary-container") };
      items.forEach(function (b, i) {
        var on = i === index;
        var first = i === 0, last = i === items.length - 1;
        var r = on ? [big, big, big, big]
          : [first ? big : small, last ? big : small, last ? big : small, first ? big : small];
        var look = {
          backgroundColor: on ? sel.bg : off.bg, color: on ? sel.fg : off.fg,
          paddingLeft: on ? rem(1.75) : rem(1), paddingRight: on ? rem(1.75) : rem(1),
          borderTopLeftRadius: r[0], borderTopRightRadius: r[1], borderBottomRightRadius: r[2], borderBottomLeftRadius: r[3],
        };
        if (o.instant) { gsap.set(b, look); return; } /* first-frame state, outside the timeline */
        tl.to(b, { backgroundColor: look.backgroundColor, color: look.color, duration: dur * 0.6, ease: EASE.effects }, at);
        tl.to(b, { paddingLeft: look.paddingLeft, paddingRight: look.paddingRight, duration: dur, ease: EASE.spatial }, at);
        corners(b, tl, at, dur, EASE.spatial, r);
      });
      return at + dur;
    },

    /* Grow (open=true) or shrink an .m3-reveal box to its content width.
       The width is measured when the tween first renders (fonts are loaded by then). */
    reveal: function (tl, scope, target, open, at, o) {
      o = o || {};
      var el = one(scope, target);
      if (!el) return at;
      var dur = o.duration || 0.5;
      tl.to(el, {
        width: open ? function () { return el.scrollWidth + "px"; } : 0,
        duration: dur, ease: o.ease || (open ? EASE.spatial : EASE.standard),
      }, at);
      return at + dur;
    },

    /* Filter chip on/off: tonal fill plus a check icon that grows in. */
    chipToggle: function (tl, scope, target, on, at) {
      var chip = one(scope, target);
      if (!chip) return at;
      var sc = token(chip, "--secondary-container");
      var fg = token(chip, "--on-secondary-container");
      var line = token(chip, "--outline-variant");
      var onSurface = token(chip, "--on-surface-variant");
      tl.to(chip, {
        backgroundColor: on ? sc : rgba(sc, 0),
        borderColor: on ? sc : line,
        color: on ? fg : onSurface,
        duration: 0.25, ease: EASE.effects,
      }, at);
      tl.to(chip, { keyframes: [{ scale: 0.94, duration: 0.1 }, { scale: 1, duration: 0.5, ease: EASE.spatialFast }] }, at);
      var check = chip.querySelector(".m3-reveal");
      if (check) M3.reveal(tl, chip, check, on, at, { duration: 0.45 });
      return at + 0.6;
    },

    /* Remove an input chip: pop out, then close the gap it leaves. */
    chipRemove: function (tl, scope, target, at) {
      var chip = one(scope, target);
      if (!chip) return at;
      var gap = getComputedStyle(chip.parentElement).columnGap;
      tl.to(chip, { scale: 0.6, opacity: 0, duration: 0.22, ease: EASE.exit }, at);
      tl.to(chip, {
        width: 0, minWidth: 0, paddingLeft: 0, paddingRight: 0, borderWidth: 0, marginRight: gap && gap !== "normal" ? "-" + gap : 0,
        duration: 0.4, ease: EASE.standard,
      }, at + 0.18);
      return at + 0.6;
    },

    /* FAB menu open/close. The + turns into an x (45 deg), the FAB goes round
       and primary, items fan out from the bottom. */
    fabMenu: function (tl, scope, fab, items, open, at) {
      var f = one(scope, fab);
      var list = $all(scope, items);
      var icon = f.querySelector("i");
      var c = open
        ? { bg: token(f, "--primary"), fg: token(f, "--on-primary") }
        : { bg: token(f, "--primary-container"), fg: token(f, "--on-primary-container") };
      tl.to(f, { backgroundColor: c.bg, color: c.fg, duration: 0.25, ease: EASE.effects }, at);
      corners(f, tl, at, 0.6, EASE.spatial, open ? "50%" : rem(1.75));
      tl.to(f, { keyframes: [{ scale: 0.9, duration: 0.1 }, { scale: 1, duration: 0.6, ease: EASE.spatialFast }] }, at);
      if (icon) tl.to(icon, { rotation: open ? 45 : 0, duration: 0.6, ease: EASE.spatial }, at);
      var order = list.slice().reverse();
      if (open) {
        tl.fromTo(order, { opacity: 0, y: 40, scale: 0.7, transformOrigin: "100% 50%" },
          { opacity: 1, y: 0, scale: 1, duration: 0.55, ease: EASE.spatial, stagger: 0.07 }, at + 0.05);
      } else {
        tl.to(list, { opacity: 0, y: 30, scale: 0.8, duration: 0.25, ease: EASE.exit, stagger: 0.04 }, at);
      }
      return at + 0.7;
    },

    /* Tween a <progress> (linear or .circle) to `to` (0-100). Optional label:
       an element holding just the number (put the "%" outside it).
       No callbacks: HyperFrames seeks with events suppressed. */
    progress: function (tl, scope, target, to, at, o) {
      o = o || {};
      var el = one(scope, target);
      if (!el) return at;
      var dur = o.duration || 2;
      var ease = o.ease || EASE.standard;
      tl.to(el, { attr: { value: to }, "--_value": to, duration: dur, ease: ease }, at);
      var label = o.label ? one(scope, o.label) : null;
      if (label) tl.to(label, { innerText: to, snap: { innerText: 1 }, duration: dur, ease: ease }, at);
      return at + dur;
    },

    /* Flow the wave of a .wavy progress by `distance` px (linear). */
    wave: function (tl, scope, target, at, dur, o) {
      o = o || {};
      var els = $all(scope, target);
      if (!els.length) return at;
      tl.fromTo(els, { "--m3-wave": "0px" }, { "--m3-wave": (o.distance || -400) + "px", duration: dur, ease: "none" }, at);
      return at + dur;
    },

    /* Constant spin, `turns` full turns over `dur` seconds. */
    spin: function (tl, scope, target, at, dur, turns) {
      var els = $all(scope, target);
      if (!els.length) return at;
      tl.fromTo(els, { rotation: 0 }, { rotation: 360 * (turns || 1), duration: dur, ease: "none" }, at);
      return at + dur;
    },

    /* Morph an SVG <path> (viewBox 0 0 100 100) into a named M3 shape. */
    morph: function (tl, scope, path, shape, at, o) {
      o = o || {};
      var p = one(scope, path);
      var d = g.M3Shapes && g.M3Shapes[shape];
      if (!p || !d) throw new Error("m3-motion: unknown shape " + shape);
      var dur = o.duration || 0.6;
      var vars = { morphSVG: { shape: d }, duration: dur, ease: o.ease || EASE.spatial };
      if (o.fill) vars.fill = o.fill.charAt(0) === "-" ? token(p, o.fill) : o.fill;
      tl.to(p, vars, at);
      if (o.rotate) tl.to(p, { rotation: "+=" + o.rotate, svgOrigin: "50 50", duration: dur, ease: o.ease || EASE.spatial }, at);
      return at + dur;
    },

    /* Morph through a list of shapes, `step` seconds each. */
    shapeCycle: function (tl, scope, path, shapes, at, step, o) {
      o = o || {};
      var t = at;
      shapes.forEach(function (s, i) {
        var fill = o.fills ? o.fills[i % o.fills.length] : undefined;
        M3.morph(tl, scope, path, s, t, { duration: step * (o.morphShare || 0.8), ease: o.ease, rotate: o.rotate, fill: fill });
        t += step;
      });
      return t;
    },

    /* Give every <path data-shape="name"> inside scope its starting shape. */
    initShapes: function (scope) {
      $all(scope || document, "path[data-shape]").forEach(function (p) {
        p.setAttribute("d", g.M3Shapes[p.getAttribute("data-shape")]);
      });
    },

    /* Set an SVG path to a named shape right away (for the first frame). */
    setShape: function (scope, path, shape) {
      var p = one(scope, path);
      p.setAttribute("d", g.M3Shapes[shape]);
      return p;
    },
  };

  /* ------------------------------------------------------------------------
     Demo choreographies used by previews/*.html. Each fits in 6 s
     (in 0-0.8, hold, play, out at ~5.3). Use them as presets or as recipes.
     ------------------------------------------------------------------------ */
  M3.DURATION = 6;
  M3.demo = {
    buttons: function (tl, s, at) {
      M3.select(tl, s, "[data-m3=group]", 0, at, { instant: true });
      M3.enter(tl, s, "[data-m3=title]", at, { y: 30, scale: 1 });
      M3.enter(tl, s, "[data-m3=btn]", at + 0.15, { stagger: 0.1 });
      M3.enter(tl, s, "[data-m3=group]", at + 0.55);
      M3.press(tl, s, "[data-role=filled]", at + 1.5);
      M3.press(tl, s, "[data-role=tonal]", at + 2.1);
      M3.select(tl, s, "[data-m3=group]", 1, at + 2.9);
      M3.select(tl, s, "[data-m3=group]", 2, at + 3.9);
      M3.exit(tl, s, "[data-m3=title], [data-m3=btn], [data-m3=group]", at + 5.25);
    },

    chips: function (tl, s, at) {
      M3.enter(tl, s, "[data-m3=title]", at, { y: 30, scale: 1 });
      M3.enter(tl, s, "[data-m3=chip]", at + 0.15, { stagger: 0.06, y: 36 });
      M3.chipToggle(tl, s, "[data-role=rock]", true, at + 1.5);
      M3.chipToggle(tl, s, "[data-role=indie]", true, at + 2.0);
      M3.chipToggle(tl, s, "[data-role=rock]", false, at + 2.7);
      M3.chipRemove(tl, s, "[data-role=remove]", at + 3.3);
      M3.enter(tl, s, "[data-m3=chip-new]", at + 3.9, { y: 20, scale: 0.6, ease: EASE.spatialFast, duration: 0.8 });
      M3.chipToggle(tl, s, "[data-role=jazz]", true, at + 4.4);
      M3.exit(tl, s, "[data-m3=title], [data-m3=chip], [data-m3=chip-new]", at + 5.25, { stagger: 0.02 });
    },

    cards: function (tl, s, at) {
      M3.enter(tl, s, "[data-m3=title]", at, { y: 30, scale: 1 });
      var hero = s.querySelector("[data-m3=hero]");
      tl.fromTo(hero, { borderRadius: rem(4) }, { borderRadius: rem(1.75), duration: 0.9, ease: EASE.spatial }, at + 0.1);
      M3.enter(tl, s, hero, at + 0.1, { y: 120, scale: 0.88, duration: 0.9 });
      M3.enter(tl, s, "[data-m3=media]", at + 0.35, { scale: 0.3, rotate: -90, y: 0, ease: EASE.spatialFast, duration: 1 });
      M3.enter(tl, s, "[data-m3=line]", at + 0.5, { y: 16, scale: 1, stagger: 0.07 });
      M3.enter(tl, s, "[data-m3=card]", at + 0.6, { y: 100, stagger: 0.12 });
      /* container-transform style focus on the hero card */
      tl.to(hero, { scale: 1.035, duration: 0.6, ease: EASE.spatial }, at + 2.4);
      tl.to(hero, { borderRadius: rem(2.5), duration: 0.6, ease: EASE.spatial }, at + 2.4);
      tl.to(s.querySelectorAll("[data-m3=card]"), { y: 16, opacity: 0.55, duration: 0.5, ease: EASE.standard }, at + 2.4);
      M3.morph(tl, s, "[data-m3=media] path", "sunny", at + 2.4, { rotate: 45, duration: 0.7 });
      tl.to(hero, { scale: 1, borderRadius: rem(1.75), duration: 0.7, ease: EASE.spatial }, at + 3.7);
      tl.to(s.querySelectorAll("[data-m3=card]"), { y: 0, opacity: 1, duration: 0.6, ease: EASE.spatial }, at + 3.7);
      M3.morph(tl, s, "[data-m3=media] path", "soft-burst", at + 3.7, { rotate: 45, duration: 0.7 });
      M3.press(tl, s, "[data-role=card-btn]", at + 4.4);
      M3.exit(tl, s, "[data-m3=title], [data-m3=hero], [data-m3=card]", at + 5.25, { stagger: 0.06 });
    },

    fab: function (tl, s, at) {
      M3.enter(tl, s, "[data-m3=title]", at, { y: 30, scale: 1 });
      M3.enter(tl, s, "[data-m3=fab]", at + 0.1, { rotate: -90, scale: 0.3, y: 0, ease: EASE.spatialFast, duration: 0.9, stagger: 0.12 });
      M3.enter(tl, s, "[data-m3=efab]", at + 0.5, { y: 40 });
      M3.enter(tl, s, "[data-m3=menu-fab]", at + 0.6, { scale: 0.3, y: 0, rotate: -90, ease: EASE.spatialFast, duration: 0.9 });
      M3.reveal(tl, s, "[data-m3=efab] .m3-reveal", true, at + 1.4, { duration: 0.6 });
      M3.press(tl, s, "[data-m3=fab].large", at + 1.9, { radius: rem(1) });
      M3.fabMenu(tl, s, "[data-m3=menu-fab]", "[data-m3=menu-item]", true, at + 2.5);
      M3.reveal(tl, s, "[data-m3=efab] .m3-reveal", false, at + 3.6, { duration: 0.5 });
      M3.fabMenu(tl, s, "[data-m3=menu-fab]", "[data-m3=menu-item]", false, at + 4.3);
      M3.exit(tl, s, "[data-m3=title], [data-m3=fab], [data-m3=efab], [data-m3=menu-fab]", at + 5.25);
    },

    progress: function (tl, s, at) {
      M3.enter(tl, s, "[data-m3=title]", at, { y: 30, scale: 1 });
      M3.enter(tl, s, "[data-m3=prog-row]", at + 0.1, { y: 40, scale: 0.95, stagger: 0.1 });
      M3.progress(tl, s, "[data-m3=lin]", 100, at + 0.7, { duration: 3.6, label: "[data-m3=lin-label]", ease: "power1.inOut" });
      M3.progress(tl, s, "[data-m3=wavy]", 100, at + 0.8, { duration: 3.8, label: "[data-m3=wavy-label]", ease: "power2.inOut" });
      var rest = M3.DURATION - at; /* keep looping tweens inside the 6 s */
      M3.wave(tl, s, "[data-m3=wavy]", at, rest, { distance: -720 });
      M3.progress(tl, s, "[data-m3=circ]", 100, at + 0.9, { duration: 3.4, label: "[data-m3=circ-label]", ease: "power2.inOut" });
      M3.progress(tl, s, "[data-m3=circ-wavy]", 100, at + 1.0, { duration: 3.6, label: "[data-m3=circw-label]", ease: "power1.inOut" });
      M3.spin(tl, s, "[data-m3=circ-wavy]", at, rest, 1);
      /* loading indicator: contained shape cycle, as in M3 Expressive */
      M3.spin(tl, s, "[data-m3=loader] svg", at, rest, 2);
      M3.shapeCycle(tl, s, "[data-m3=loader] path",
        ["soft-burst", "sided-cookie9", "pentagon", "pill", "sunny", "sided-cookie4", "oval", "flower"], at + 0.3, 0.62,
        { ease: "power3.inOut", morphShare: 0.75 });
      M3.exit(tl, s, "[data-m3=title], [data-m3=prog-row]", at + 5.25, { stagger: 0.05 });
    },

    shapes: function (tl, s, at) {
      M3.enter(tl, s, "[data-m3=title]", at, { y: 30, scale: 1 });
      M3.enter(tl, s, "[data-m3=hero-shape]", at + 0.1, { scale: 0.2, rotate: -120, y: 0, ease: EASE.spatialFast, duration: 1.1 });
      M3.enter(tl, s, "[data-m3=mini]", at + 0.4, { scale: 0.2, rotate: -60, y: 0, stagger: 0.05, ease: EASE.spatial, duration: 0.7 });
      M3.shapeCycle(tl, s, "[data-m3=hero-shape] path",
        ["soft-burst", "flower", "sunny", "sided-cookie9", "gem", "heart", "pill", "circle"], at + 1.1, 0.5,
        { ease: EASE.spatial, rotate: 45, morphShare: 0.85, fills: ["--primary-container", "--secondary-container", "--primary", "--primary-container"] });
      tl.to(s.querySelectorAll("[data-m3=mini]"), { rotation: "+=360", duration: 1, ease: EASE.spatial, stagger: 0.04 }, at + 3.2);
      M3.exit(tl, s, "[data-m3=title], [data-m3=hero-shape], [data-m3=mini]", at + 5.25, { stagger: 0.02 });
    },
  };

  g.M3Motion = M3;
})(window);
