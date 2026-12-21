/* ==========================================================================
   Browser player for the kit's compositions (used by index.html and play.html).
   It lives OUTSIDE the compositions: it loads a composition in an <iframe> and
   moves that page's paused timeline from here, so the composition itself stays
   clean for HyperFrames (no timers, no infinite loops).
   ========================================================================== */
(function (g) {
  "use strict";

  function timelineOf(win) {
    var root = win.document.querySelector("[data-composition-id]");
    if (!root) return null;
    var id = root.getAttribute("data-composition-id");
    var tl = win.__timelines && win.__timelines[id];
    if (!tl) return null;
    return { tl: tl, duration: parseFloat(root.getAttribute("data-duration")) || tl.duration(), width: +root.getAttribute("data-width") || 1920, height: +root.getAttribute("data-height") || 1080 };
  }

  /* attach(iframe, opts) -> controller { play, pause, seek, playing, duration, onTime }
     opts.loop (default true), opts.autoplay (default true) */
  function attach(iframe, opts) {
    opts = opts || {};
    var ctl = { playing: false, duration: 0, time: 0, onTime: null, ready: false };
    var info = null, start = 0, raf = 0;

    function frame(now) {
      if (!ctl.playing || !info) return;
      var t = (now - start) / 1000;
      if (t >= ctl.duration) {
        if (opts.loop === false) { t = ctl.duration; ctl.playing = false; }
        else { start = now; t = 0; }
      }
      show(t);
      if (ctl.playing) raf = requestAnimationFrame(frame);
    }
    function show(t) {
      ctl.time = t;
      info.tl.seek(t, false);
      if (ctl.onTime) ctl.onTime(t);
    }
    ctl.play = function () {
      if (!info || ctl.playing) return;
      ctl.playing = true;
      if (ctl.time >= ctl.duration) ctl.time = 0;
      start = performance.now() - ctl.time * 1000;
      raf = requestAnimationFrame(frame);
    };
    ctl.pause = function () { ctl.playing = false; cancelAnimationFrame(raf); };
    ctl.seek = function (t) { if (info) show(Math.max(0, Math.min(ctl.duration, t))); if (ctl.playing) start = performance.now() - ctl.time * 1000; };

    function boot() {
      var win = iframe.contentWindow;
      var fonts = win.document.fonts && win.document.fonts.ready ? win.document.fonts.ready : Promise.resolve();
      fonts.then(function () {
        info = timelineOf(win);
        if (!info) return;
        ctl.duration = info.duration;
        ctl.ready = true;
        show(0);
        if (ctl.onReady) ctl.onReady(ctl);
        if (opts.autoplay !== false) ctl.play();
      });
    }
    if (iframe.contentDocument && iframe.contentDocument.readyState === "complete" && iframe.contentWindow.__timelines) boot();
    else iframe.addEventListener("load", boot);
    return ctl;
  }

  /* Scale a 1920x1080 iframe to fill its box. */
  function fit(box, iframe, w, h) {
    w = w || 1920; h = h || 1080;
    function go() {
      var s = Math.min(box.clientWidth / w, box.clientHeight / h);
      iframe.style.transform = "translate(" + (box.clientWidth - w * s) / 2 + "px," + (box.clientHeight - h * s) / 2 + "px) scale(" + s + ")";
    }
    new ResizeObserver(go).observe(box);
    go();
  }

  g.M3Player = { attach: attach, fit: fit };
})(window);
