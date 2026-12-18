/* Hero: wave, globe, photograph crossfade, callout placement and the single
   Pause / Play control. Everything here is optional: without it the page shows
   the static poster, the first photograph and all event text. */
(function () {
  'use strict';
  var hero = document.querySelector('.hero');
  if (!hero || !window.SSWave) return;

  var cfg = window.SS_CONFIG;
  var art = document.getElementById('hero-art');
  var canvas = document.getElementById('hero-canvas');
  var pauseBtn = document.getElementById('hero-pause');
  var photos = Array.prototype.slice.call(document.querySelectorAll('.hero-photo'));
  var params = new URLSearchParams(location.search);
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Test hooks: ?t=4 renders one fixed frame, ?nogl=1 forces the static fallback,
  // ?poster=1 shows the wave alone (used to regenerate assets/poster.webp).
  var fixedT = params.has('t') ? parseFloat(params.get('t')) : null;
  var forceStatic = params.has('nogl');
  if (params.has('poster')) document.documentElement.classList.add('poster-mode');
  if (fixedT !== null) document.documentElement.classList.add('no-reveal');

  /* ----- Callouts: keep them on their points of the wave at any box shape ----- */
  var callouts = { prior: document.getElementById('callout-prior'), field: document.getElementById('callout-field'), low: document.getElementById('callout-low') };
  function placeCallouts() {
    var r = art.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var v = SSWave.viewFor(r.width / r.height);
    Object.keys(callouts).forEach(function (k) {
      var a = SSWave.ANCHORS[k], el = callouts[k];
      if (!el) return;
      el.style.setProperty('--x', (((a.x - v.x) / v.w) * 100).toFixed(3) + '%');
      el.style.setProperty('--y', (((a.y - v.y) / v.h) * 100).toFixed(3) + '%');
    });
  }
  placeCallouts();

  /* ----- Wave ----- */
  var wave = forceStatic ? null : SSWave.create(canvas);
  var playing = false;        // what the visitor asked for
  var visible = true;         // on screen and tab in front
  var raf = 0, clock = 0, last = 0, stalls = 0;

  function frame(now) {
    raf = 0;
    if (!playing || !visible) return;
    var dt = last ? (now - last) / 1000 : 0;
    last = now;
    // A long gap means the tab was throttled; three in a row means rendering has stalled.
    if (dt > 0.5) { stalls++; dt = 0; } else if (dt > 0) { stalls = 0; }
    if (stalls > 3 || wave.isLost()) { fallBack(); return; }
    clock += dt;
    wave.draw(clock);
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (wave && playing && visible && !raf) { last = 0; raf = requestAnimationFrame(frame); } }
  function fallBack() {
    hero.classList.remove('is-live');
    wave = null; playing = false;
    stopPhotos();
    if (pauseBtn) pauseBtn.hidden = true;
  }

  /* ----- Photograph crossfade ----- */
  var photoIndex = 0, photoTimer = 0;
  function loadPhoto(el) {
    if (el.dataset.src) { el.style.backgroundImage = 'url(' + el.dataset.src + ')'; delete el.dataset.src; }
  }
  function nextPhoto() {
    photos[photoIndex].classList.remove('is-on');
    photoIndex = (photoIndex + 1) % photos.length;
    loadPhoto(photos[photoIndex]);
    photos[photoIndex].classList.add('is-on');
    loadPhoto(photos[(photoIndex + 1) % photos.length]);   // warm the one after
  }
  function startPhotos() {
    if (photoTimer || photos.length < 2) return;
    // Narrow layouts hide the photographs; do not download or rotate them there.
    if (getComputedStyle(photos[0].parentNode).display === 'none') return;
    loadPhoto(photos[1]);
    photoTimer = setInterval(nextPhoto, cfg.HERO_HOLD_MS + 1000);
  }
  function stopPhotos() { clearInterval(photoTimer); photoTimer = 0; }

  /* ----- One control for all hero motion ----- */
  function setPlaying(on) {
    playing = on;
    if (pauseBtn) {
      pauseBtn.setAttribute('aria-pressed', on ? 'false' : 'true');
      pauseBtn.querySelector('.pause-label').textContent = on ? 'Pause animation' : 'Play animation';
      pauseBtn.setAttribute('aria-label', on ? 'Pause animation' : 'Play animation');
    }
    if (on && visible) { kick(); startPhotos(); } else { stopPhotos(); }
  }

  function onResize() {
    placeCallouts();
    if (playing && visible) startPhotos();
    if (wave) { wave.resize(); if (!playing || !visible) wave.draw(fixedT !== null ? fixedT : clock); }
  }
  window.addEventListener('resize', onResize);
  if (window.ResizeObserver) new ResizeObserver(onResize).observe(art);

  if (wave) {
    wave.resize();
    wave.draw(fixedT !== null ? fixedT : 0);
    hero.classList.add('is-live');

    if (fixedT === null) {
      pauseBtn.hidden = false;
      pauseBtn.addEventListener('click', function () {
        setPlaying(!playing);
        if (window.SSTrack) SSTrack('hero-' + (playing ? 'play' : 'pause'), 'hero');
      });
      // Rendering is suspended off screen and in background tabs.
      if (window.IntersectionObserver) {
        new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting && !document.hidden;
          if (visible && playing) { kick(); startPhotos(); } else { stopPhotos(); }
        }, { threshold: 0.05 }).observe(art);
      }
      document.addEventListener('visibilitychange', function () {
        visible = !document.hidden;
        if (visible && playing) { kick(); startPhotos(); } else { stopPhotos(); }
      });
      // Reduced motion: no autoplay. The visitor can still choose Play.
      setPlaying(!reduced.matches);
    }
  }
})();
