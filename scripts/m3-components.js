/* Material 3 Expressive page behaviour for ./index.html and ./stories/<slug>/index.html.
   Load after gsap.min.js, MorphSVGPlugin.min.js, ./assets/m3/lib/m3-shapes.js and ./scripts/glopsicle-boil.js.
   Markup contract: ./design.md. Shape motion is built as gsap.timeline({ paused: true }) and only
   restarted on input; audio progress is driven by the audio element's own time events. */
(function () {
  "use strict";
  var KEY = "batch-theme";
  var body = document.body;
  var shapes = window.M3Shapes || {};
  var hasMorph = !!(window.gsap && window.MorphSVGPlugin);
  if (hasMorph) gsap.registerPlugin(MorphSVGPlugin);
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $$(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }
  function pressed(el, on) { el.setAttribute("aria-pressed", String(!!on)); }

  /* ---------- Snackbar ---------- */
  var snack = document.createElement("div");
  snack.className = "snackbar";
  snack.setAttribute("role", "status");
  body.appendChild(snack);
  var snackTimer;
  function say(msg) {
    snack.textContent = msg;
    snack.classList.add("active");
    clearTimeout(snackTimer);
    snackTimer = setTimeout(function () { snack.classList.remove("active"); }, 1800);
  }

  /* ---------- Claro / Oscuro ---------- */
  function setTheme(t) {
    body.classList.toggle("m3-light", t === "light");
    body.classList.toggle("m3-dark", t === "dark");
    document.documentElement.setAttribute("data-theme", t);
    $$("[data-toggle-theme]").forEach(function (b) {
      var icon = b.querySelector("i");
      if (icon) icon.textContent = t === "dark" ? "light_mode" : "dark_mode";
      var label = b.querySelector("span");
      if (label) label.textContent = t === "dark" ? "Claro" : "Oscuro";
      b.setAttribute("aria-label", t === "dark" ? "Switch to Claro (light)" : "Switch to Oscuro (dark)");
    });
    try { localStorage.setItem(KEY, t); } catch (e) { /* private mode: not remembered */ }
  }
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* ignore */ }
  setTheme(saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));

  /* ---------- Morphing M3 shapes ---------- */
  $$("path[data-shape]").forEach(function (p) {
    var d = shapes[p.getAttribute("data-shape")];
    if (d) p.setAttribute("d", d);
  });
  function morphTimeline(svg) {
    var names = (svg.getAttribute("data-shapes") || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    var path = svg.querySelector("path");
    if (!path || !names.length) return null;
    path.setAttribute("d", shapes[names[0]] || shapes.circle);
    if (!hasMorph || names.length < 2) return null;
    var tl = gsap.timeline({ paused: true });
    names.slice(1).concat(names[0]).forEach(function (n, i) {
      if (!shapes[n]) return;
      tl.to(path, { morphSVG: shapes[n], duration: 0.6, ease: "elastic.out(1, 0.6)" }, i * 0.5);
      tl.to(svg, { rotation: "+=36", duration: 0.6, ease: "back.out(1.7)", transformOrigin: "50% 50%" }, i * 0.5);
    });
    return tl;
  }
  $$("svg.m3-morph[data-shapes]").forEach(function (svg) {
    var tl = morphTimeline(svg);
    if (!tl) return;
    svg.__tl = tl;
    if (svg.closest("a, button")) return; /* decorative inside a control */
    svg.setAttribute("role", "button");
    svg.setAttribute("tabindex", "0");
    if (!svg.getAttribute("aria-label")) svg.setAttribute("aria-label", "Morph shape");
    var go = function () { tl.restart(); };
    svg.addEventListener("click", go);
    svg.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
  });

  /* ---------- Copy (swatch hex chips) ---------- */
  document.addEventListener("click", function (e) {
    var c = e.target.closest("[data-copy]");
    if (!c) return;
    var v = c.getAttribute("data-copy");
    var done = function () { say("Copied " + v); };
    if (navigator.clipboard) navigator.clipboard.writeText(v).then(done, done);
    else done();
  });

  /* ---------- FAB menu ---------- */
  $$(".m3-fab-corner").forEach(function (corner) {
    var fab = corner.querySelector(":scope > .m3-fab");
    if (!fab) return;
    fab.setAttribute("aria-expanded", "false");
    fab.addEventListener("click", function () {
      var open = !corner.classList.contains("open");
      corner.classList.toggle("open", open);
      fab.setAttribute("aria-expanded", String(open));
      var icon = fab.querySelector("i");
      if (icon) icon.textContent = open ? "close" : "menu";
    });
  });
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-toggle-theme]");
    if (t) setTheme(body.classList.contains("m3-dark") ? "light" : "dark");
    var go = e.target.closest("[data-go]");
    if (go) {
      var href = go.getAttribute("data-go");
      if (href.charAt(0) === "#") {
        var target = document.querySelector(href);
        if (target) target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      } else {
        location.href = href;
      }
    }
  });

  /* ---------- Expression tiers ---------- */
  document.addEventListener("click", function (e) {
    var chip = e.target.closest("[data-set-tier]");
    if (!chip) return;
    var card = chip.closest(".char-card");
    if (!card) return;
    card.setAttribute("data-tier", chip.getAttribute("data-set-tier"));
    $$("[data-set-tier]", card).forEach(function (c) { pressed(c, c === chip); });
  });
  $$(".char-card").forEach(function (card) {
    var t = card.getAttribute("data-tier") || "1";
    card.setAttribute("data-tier", t);
    $$("[data-set-tier]", card).forEach(function (c) { pressed(c, c.getAttribute("data-set-tier") === t); });
  });

  /* ---------- Line boil (8 fps) ---------- */
  function setBoil(on) {
    if (window.GlopBoil) GlopBoil.setBoil(on);
    $$("[data-toggle-boil]").forEach(function (c) { pressed(c, on); });
  }
  document.addEventListener("click", function (e) {
    var c = e.target.closest("[data-toggle-boil]");
    if (c) setBoil(c.getAttribute("aria-pressed") !== "true");
  });
  setBoil(!reduced);

  /* ---------- FX voice variants ---------- */
  var useFx = true;
  document.addEventListener("click", function (e) {
    var c = e.target.closest("[data-toggle-fx]");
    if (!c) return;
    useFx = c.getAttribute("aria-pressed") !== "true";
    $$("[data-toggle-fx]").forEach(function (x) { pressed(x, useFx); });
  });
  $$("[data-toggle-fx]").forEach(function (x) { pressed(x, useFx); });

  /* ---------- Audio player (one at a time) ---------- */
  var audio = new Audio();
  audio.preload = "auto";
  var run = null; /* { shot, items, i, total, done, delay } */

  function fmt(s) { return s.toFixed(1) + " s"; }
  function setProgress(shot, elapsed) {
    if (!run) return;
    var bar = shot.querySelector(".shot-bar progress");
    if (bar) {
      bar.value = Math.min(100, (elapsed / run.total) * 100);
      bar.style.setProperty("--m3-wave", (-elapsed * 60).toFixed(1) + "px");
    }
    var time = shot.querySelector(".shot-bar .time");
    if (time) time.textContent = fmt(elapsed);
  }
  function stop() {
    if (!run) return;
    audio.pause();
    if (run.delay) run.delay.kill();
    var shot = run.shot;
    shot.querySelector(".captions").classList.remove("speaking");
    $$(".now", shot).forEach(function (n) { n.classList.remove("now"); });
    var btn = shot.querySelector("[data-play]");
    if (btn) { btn.querySelector("i").textContent = "play_arrow"; btn.querySelector("span").textContent = "Play voice"; }
    setProgress(shot, 0);
    var onEnd = run.onEnd;
    run = null;
    return onEnd;
  }
  function step() {
    if (!run) return;
    $$(".now", run.shot).forEach(function (n) { n.classList.remove("now"); });
    var item = run.items[run.i];
    if (!item) {
      setProgress(run.shot, run.total);
      var cb = stop();
      if (cb) cb();
      return;
    }
    item.el.classList.add("now");
    if (item.beat) {
      var r = run;
      setProgress(run.shot, run.done);
      run.delay = gsap.delayedCall(item.beat, function () {
        if (run !== r) return;
        r.done += item.beat;
        r.i++;
        step();
      });
      return;
    }
    var src = (useFx && item.el.getAttribute("data-fx")) || item.el.getAttribute("data-src");
    audio.src = src;
    audio.play().catch(function () { say("Could not play " + src); stop(); });
  }
  audio.addEventListener("timeupdate", function () {
    if (run) setProgress(run.shot, run.done + audio.currentTime);
  });
  audio.addEventListener("ended", function () {
    if (!run) return;
    run.done += run.items[run.i].dur;
    run.i++;
    step();
  });
  function playShot(shot, onEnd) {
    stop();
    var items = $$(".caption[data-src], .beat[data-beat]", shot).map(function (el) {
      var beat = parseFloat(el.getAttribute("data-beat") || "0");
      return { el: el, beat: beat, dur: beat || parseFloat(el.getAttribute("data-dur") || "1") };
    });
    if (!items.length) return;
    run = { shot: shot, items: items, i: 0, done: 0, onEnd: onEnd, total: items.reduce(function (s, x) { return s + x.dur; }, 0) };
    shot.querySelector(".captions").classList.add("speaking");
    var btn = shot.querySelector("[data-play]");
    if (btn) { btn.querySelector("i").textContent = "stop"; btn.querySelector("span").textContent = "Stop"; }
    shakeShot(shot);
    step();
  }

  /* ---------- Camera angles ---------- */
  function shakeShot(shot) {
    if (reduced || !window.GlopBoil) return;
    var els = $$(".shake", shot);
    if (!els.length) return;
    if (!shot.__shake) {
      var tl = gsap.timeline({ paused: true });
      els.forEach(function (el) { GlopBoil.shake(tl, el, 0, 0.75); });
      shot.__shake = tl;
    }
    shot.__shake.restart();
  }
  function activate(stage, angle) {
    $$(".shot", stage).forEach(function (s) {
      var on = s.getAttribute("data-angle") === angle;
      s.classList.toggle("is-active", on);
      s.setAttribute("aria-current", on ? "true" : "false");
    });
    $$(".angle-tabs [data-angle]", stage).forEach(function (b) {
      var on = b.getAttribute("data-angle") === angle;
      b.classList.toggle("border", !on);
      b.setAttribute("aria-selected", String(on));
    });
  }
  $$(".stage").forEach(function (stage) {
    var first = stage.querySelector(".shot");
    if (first) activate(stage, first.getAttribute("data-angle"));
    stage.addEventListener("click", function (e) {
      var tab = e.target.closest(".angle-tabs [data-angle]");
      if (tab) { stop(); activate(stage, tab.getAttribute("data-angle")); return; }
      var play = e.target.closest("[data-play]");
      if (play) {
        var shot = play.closest(".shot");
        if (run && run.shot === shot) stop();
        else playShot(shot);
        return;
      }
      var s = e.target.closest(".shot:not(.is-active)");
      if (s) { stop(); activate(stage, s.getAttribute("data-angle")); }
    });
  });

  /* ---------- bravo clap ---------- */
  var clap = document.getElementById("bravo-clap");
  function playClap() {
    stop();
    if (!clap) return;
    clap.currentTime = 0;
    clap.play().catch(function () { say("Clap audio missing: run bash ./scripts/build-clap.sh"); });
    var burst = document.querySelector(".bravo-credit svg.m3-morph");
    if (burst && burst.__tl) burst.__tl.restart();
  }
  if (clap) {
    clap.addEventListener("timeupdate", function () {
      var bar = document.querySelector("[data-clap-progress]");
      if (bar && clap.duration) {
        bar.value = (clap.currentTime / clap.duration) * 100;
        bar.style.setProperty("--m3-wave", (-clap.currentTime * 60).toFixed(1) + "px");
      }
    });
  }
  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-clap]")) playClap();
  });

  /* ---------- Play every angle in order, then the clap ---------- */
  document.addEventListener("click", function (e) {
    if (!e.target.closest("[data-play-all]")) return;
    var stage = document.querySelector(".stage");
    if (!stage) return;
    var shots = $$(".shot", stage);
    var i = 0;
    (function next() {
      var s = shots[i++];
      if (!s) { playClap(); return; }
      activate(stage, s.getAttribute("data-angle"));
      playShot(s, next);
    })();
  });
})();
