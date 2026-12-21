/* Shared behaviour for ./index.html and ./stories/<slug>/index.html (markup contract: ./design.md).
   Load after gsap.min.js, MorphSVGPlugin.min.js and ./assets/m3/lib/m3-shapes.js.
   All shape motion is built as gsap.timeline({ paused: true }) and only restarted on input,
   so the same timelines can be dropped into a HyperFrames composition and seeked. */
(function () {
  "use strict";
  var root = document.documentElement;
  var KEY = "batch-theme";

  /* ---------- Claro / Oscuro ---------- */
  function setTheme(t) {
    root.setAttribute("data-theme", t);
    document.querySelectorAll("[data-set-theme]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-set-theme") === t));
    });
    try { localStorage.setItem(KEY, t); } catch (e) { /* private mode: theme just isn't remembered */ }
  }
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* ignore */ }
  setTheme(saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-set-theme]");
    if (b) setTheme(b.getAttribute("data-set-theme"));
  });

  /* ---------- Toast ---------- */
  var toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  document.body.appendChild(toast);
  var toastTimer;
  function say(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 1600);
  }

  /* ---------- Swatches: click copies the hex ---------- */
  document.addEventListener("click", function (e) {
    var s = e.target.closest(".swatch[data-hex]");
    if (!s) return;
    var hex = s.getAttribute("data-hex");
    var done = function () { say("Copied " + hex + (s.dataset.var ? "  ·  " + s.dataset.var : "")); };
    if (navigator.clipboard) navigator.clipboard.writeText(hex).then(done, done);
    else done();
  });

  /* ---------- Morphable shapes ---------- */
  var shapes = window.M3Shapes || {};
  var hasMorph = !!(window.gsap && window.MorphSVGPlugin);
  if (hasMorph) gsap.registerPlugin(MorphSVGPlugin);
  function shapeTimeline(svg) {
    var names = (svg.getAttribute("data-shapes") || "circle").split(",").map(function (s) { return s.trim(); });
    var path = svg.querySelector("path");
    if (!path) return null;
    path.setAttribute("d", shapes[names[0]] || shapes.circle || "");
    if (!hasMorph || names.length < 2) return null;
    var tl = gsap.timeline({ paused: true });
    names.slice(1).concat(names[0]).forEach(function (n, i) {
      if (!shapes[n]) return;
      tl.to(path, { morphSVG: shapes[n], duration: 0.6, ease: "elastic.out(1, 0.6)" }, i * 0.55);
      tl.to(svg, { rotation: "+=45", duration: 0.6, ease: "back.out(1.7)", transformOrigin: "50% 50%" }, i * 0.55);
    });
    return tl;
  }
  document.querySelectorAll("svg.shape-svg").forEach(function (svg) {
    var tl = shapeTimeline(svg);
    if (!tl) return;
    svg.__tl = tl;
    svg.setAttribute("role", "button");
    svg.setAttribute("tabindex", "0");
    if (!svg.getAttribute("aria-label")) svg.setAttribute("aria-label", "Morph shape");
    var go = function () { tl.restart(); };
    svg.addEventListener("click", go);
    svg.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
  });

  /* ---------- Voice clips ---------- */
  var current = null;
  var queue = [];
  function stop() {
    if (!current) return;
    current.audio.pause();
    current.audio.currentTime = 0;
    current.row.classList.remove("playing");
    current.row.style.setProperty("--p", 0);
    current = null;
  }
  function playRow(row, onEnd) {
    stop();
    var audio = row.querySelector("audio");
    if (!audio) return;
    current = { row: row, audio: audio };
    row.classList.add("playing");
    audio.onended = function () {
      row.classList.remove("playing");
      row.style.setProperty("--p", 0);
      current = null;
      if (onEnd) onEnd();
    };
    audio.ontimeupdate = function () {
      if (audio.duration) row.style.setProperty("--p", audio.currentTime / audio.duration);
    };
    audio.play().catch(function () { say("Audio could not play: " + audio.currentSrc); stop(); });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".voice .play");
    if (!b) return;
    queue = [];
    var row = b.closest(".voice");
    if (current && current.row === row) stop();
    else playRow(row);
  });

  /* ---------- bravo clap ---------- */
  function clap() {
    stop();
    var a = document.getElementById("bravo-clap");
    if (!a) return;
    a.currentTime = 0;
    a.play().catch(function () { say("Clap audio missing: run bash ./scripts/build-clap.sh"); });
    var burst = document.querySelector(".bravo-credit svg.shape-svg");
    if (burst && burst.__tl) burst.__tl.restart();
  }
  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-clap]")) clap();
  });

  /* ---------- Play all, ending on the clap ---------- */
  function next() {
    var row = queue.shift();
    if (row) playRow(row, next);
    else clap();
  }
  document.addEventListener("click", function (e) {
    if (!e.target.closest("[data-play-all]")) return;
    queue = Array.prototype.slice.call(document.querySelectorAll(".voice"));
    next();
  });
})();
