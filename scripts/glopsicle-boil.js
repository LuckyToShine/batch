/* Deterministic hand-drawn line boil and stepped performance helpers for the two-tone story art.
   Load after gsap.min.js. Exposes window.GlopBoil and registers window.__timelines["glop-boil"].

   - One shared SVG filter, #glop-boil: feTurbulence (fractalNoise, baseFrequency 0.025, numOctaves 2)
     into feDisplacementMap (scale 1.8). Any element with class "boil" uses it while <html> has
     class "boil-on" (see the CSS injected below).
   - The boil steps the turbulence seed through [1, 7, 19] at 8 fps. Every step is a tl.set() at a fixed
     time on a paused GSAP timeline, so any frame can be seeked: no requestAnimationFrame, no Math.random,
     no timers. Pages only play()/pause() it; a HyperFrames composition can seek it or call
     GlopBoil.addBoil(tl, start, duration) on its own timeline instead.
   - GlopBoil.shake(tl, el, start, duration) adds a stepped 3 px micro-shake at 12 fps (fixed offsets)
     for rotoscope peaks. GlopBoil.snap(tl, el, vars, at) cuts a pose in one frame (ease steps(1)). */
(function (g) {
  "use strict";
  var gsap = g.gsap;
  if (!gsap) throw new Error("glopsicle-boil: load gsap.min.js first");

  var SEEDS = [1, 7, 19];
  var FPS = 8;
  var SHAKE_FPS = 12;
  var SHAKE = [[3, -2], [-3, 1], [2, 3], [-2, -3], [3, 2], [-3, -1], [1, -3], [0, 0]];
  var LOOP_SECONDS = 60; /* length of the registered page loop: 480 fixed seed steps */
  var NS = "http://www.w3.org/2000/svg";

  function ensureFilter() {
    var noise = document.getElementById("glop-boil-noise");
    if (noise) return noise;
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.style.position = "absolute";
    svg.innerHTML =
      '<filter id="glop-boil" x="-4%" y="-4%" width="108%" height="108%" color-interpolation-filters="sRGB">' +
      '<feTurbulence id="glop-boil-noise" type="fractalNoise" baseFrequency="0.025" numOctaves="2" seed="1" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="1.8" xChannelSelector="R" yChannelSelector="G"/>' +
      "</filter>";
    document.body.insertBefore(svg, document.body.firstChild);
    var style = document.createElement("style");
    style.textContent = "html.boil-on .boil { filter: url(#glop-boil); }";
    document.head.appendChild(style);
    return document.getElementById("glop-boil-noise");
  }

  /* Add boil seed steps to any timeline, from `start` for `duration` seconds. */
  function addBoil(tl, start, duration) {
    var noise = ensureFilter();
    var steps = Math.round(duration * FPS);
    for (var i = 0; i < steps; i++) {
      tl.set(noise, { attr: { seed: SEEDS[i % SEEDS.length] } }, start + i / FPS);
    }
    return tl;
  }

  /* Stepped micro-shake: fixed offsets at 12 fps, ending at rest. */
  function shake(tl, el, start, duration) {
    var steps = Math.max(1, Math.round(duration * SHAKE_FPS));
    for (var i = 0; i < steps; i++) {
      var o = SHAKE[i % SHAKE.length];
      tl.set(el, { x: o[0], y: o[1] }, start + i / SHAKE_FPS);
    }
    tl.set(el, { x: 0, y: 0 }, start + steps / SHAKE_FPS);
    return tl;
  }

  /* One-frame pose cut. */
  function snap(tl, el, vars, at) {
    var v = Object.assign({ duration: 1 / 24, ease: "steps(1)" }, vars);
    tl.to(el, v, at);
    return tl;
  }

  var loop = null;
  function pageLoop() {
    if (loop) return loop;
    loop = gsap.timeline({ paused: true });
    addBoil(loop, 0, LOOP_SECONDS);
    loop.set({}, {}, LOOP_SECONDS);
    g.__timelines = g.__timelines || {};
    g.__timelines["glop-boil"] = loop;
    return loop;
  }

  /* Page switch: class on <html> plus play/pause of the registered loop. */
  function setBoil(on) {
    var tl = pageLoop();
    document.documentElement.classList.toggle("boil-on", !!on);
    if (on) {
      tl.eventCallback("onComplete", function () { tl.restart(); }); /* page-only wrap; video seeks instead */
      tl.play();
    } else {
      tl.pause();
    }
  }

  function init() {
    ensureFilter();
    pageLoop();
  }
  if (document.body) init();
  else document.addEventListener("DOMContentLoaded", init);

  g.GlopBoil = { SEEDS: SEEDS, FPS: FPS, addBoil: addBoil, shake: shake, snap: snap, setBoil: setBoil, timeline: pageLoop };
})(window);
