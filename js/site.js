/* Menu, measurement debug view, review notes, Financial Impact and the demo form. */
(function () {
  'use strict';
  var cfg = window.SS_CONFIG, E = window.SSEvents;
  var params = new URLSearchParams(location.search);
  function $(id) { return document.getElementById(id); }

  /* ----- Measurement: event name and placement only, kept in memory ----- */
  var log = [];
  var panel = $('debug-panel'), list = $('debug-log');
  var debug = params.has('debug');
  if (debug && panel) panel.hidden = false;
  window.SSTrack = function (name, place) {
    log.push({ name: name, place: place || '' });
    if (debug && list) {
      var li = document.createElement('li');
      li.textContent = name + (place ? ' @ ' + place : '');
      list.appendChild(li);
      panel.scrollTop = panel.scrollHeight;
    }
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-track]');
    if (a) SSTrack(a.dataset.track, a.dataset.place || (a.textContent || '').trim());
  });

  /* ----- Review notes toggle ----- */
  var notes = $('notes-toggle');
  if (notes) notes.addEventListener('click', function () {
    var on = notes.getAttribute('aria-pressed') !== 'true';
    notes.setAttribute('aria-pressed', on ? 'true' : 'false');
    notes.textContent = on ? 'Hide review notes' : 'Show review notes';
    document.body.classList.toggle('show-notes', on);
  });

  /* ----- Menu ----- */
  var menuBtn = $('menu-button'), nav = $('site-nav');
  function setMenu(open, refocus) {
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (!open && refocus) menuBtn.focus();
  }
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') setMenu(false, true);
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  }

  /* ----- Pilot button moves focus to the first field ----- */
  var cta = $('pilot-cta');
  if (cta) cta.addEventListener('click', function (e) {
    e.preventDefault();
    var first = $('f-name');
    $('pilot-form').scrollIntoView({ block: 'start' });
    first.focus({ preventScroll: true });
  });
  var book = $('book-link'), bookNote = $('book-note');
  if (book) book.addEventListener('click', function (e) {
    e.preventDefault();
    bookNote.hidden = false;
    bookNote.focus();
  });

  /* ----- Financial Impact ----- */
  var section = $('results');
  if (section && E) {
    var card = $('impact-card'), controls = $('impact-controls'), count = $('impact-count');
    var pause = $('impact-pause'), stage = $('impact-stage');
    var items = [], index = 0, timer = 0, auto = true;

    function render(announce) {
      var ev = items[index], h = E.headline(ev), x = E.esc;
      card.setAttribute('aria-live', announce ? 'polite' : 'off');   // automatic changes stay silent
      card.innerHTML =
        '<p class="card-meta">' + (ev.sample ? '<span class="sample-flag">Sample only</span>' : '') +
        '<span class="card-cat">' + x(ev.category) + '</span><span>Bidding closed ' + x(E.formatDate(ev.closingDate)) + '</span></p>' +
        '<p class="card-figure">' + x(h.figure) + '<small>' + x(h.sub) + '</small></p>' +
        '<dl class="card-facts"><div><dt>Prior spend</dt><dd>' + x(E.money(ev.priorSpend, ev.currency)) + '</dd></div>' +
        '<div><dt>Low bid</dt><dd>' + x(E.money(ev.lowBid, ev.currency)) + '</dd></div></dl>' +
        '<div class="card-lines"><p><b>Comparison basis.</b> ' + x(ev.basis) + '</p><p><b>Market insight.</b> ' + x(ev.insight) + '</p></div>';
      count.textContent = (index + 1) + ' of ' + items.length;
    }
    function go(step, announce) { index = (index + step + items.length) % items.length; render(announce); }
    function stop() { clearInterval(timer); timer = 0; }
    function start() { stop(); if (auto && items.length > 1) timer = setInterval(function () { go(1, false); }, cfg.IMPACT_ROTATE_MS); }
    function setAuto(on) {
      auto = on;
      pause.textContent = on ? 'Pause' : 'Play';
      pause.setAttribute('aria-pressed', on ? 'false' : 'true');
      on ? start() : stop();
    }

    E.load(cfg.DATA_URL).then(function (all) {
      items = E.publishable(all, cfg).filter(function (ev) { return ev.featured; });
      if (params.get('impact') === 'one') items = items.slice(0, 1);
      if (params.get('impact') === 'none') items = [];
      if (!items.length) return;                 // no events: the pilot takes this place
      section.hidden = false;
      controls.hidden = items.length < 2;        // one event: no rotation controls
      render(false);
      // The section appears after its data loads, so honour a #results link now.
      if (location.hash === '#results') section.scrollIntoView({ block: 'start' });
      // Rotation stops on focus, hover or manual input and resumes only on Play.
      $('impact-prev').addEventListener('click', function () { setAuto(false); go(-1, true); SSTrack('impact-previous', 'impact'); });
      $('impact-next').addEventListener('click', function () { setAuto(false); go(1, true); SSTrack('impact-next', 'impact'); });
      pause.addEventListener('click', function () { setAuto(!auto); SSTrack('impact-' + (auto ? 'play' : 'pause'), 'impact'); });
      stage.addEventListener('mouseenter', function () { if (auto) setAuto(false); });
      stage.addEventListener('focusin', function (e) { if (auto && e.target !== pause) setAuto(false); });
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setAuto(false); else start();
      document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
    }).catch(function () { /* results unavailable: section stays hidden */ });
  }

  /* ----- Demo inquiry form: validates locally, sends nothing, stores nothing ----- */
  var form = $('pilot-form');
  if (form) {
    var status = $('form-status'), errorsBox = $('form-errors'), submit = $('form-submit');
    var started = false, busy = false;
    var required = [
      { id: 'f-name', err: 'e-name', msg: 'Enter your full name.' },
      { id: 'f-email', err: 'e-email', msg: 'Enter your work email.', email: true },
      { id: 'f-company', err: 'e-company', msg: 'Enter your company.' }
    ];
    form.addEventListener('input', function () { if (!started) { started = true; SSTrack('form-start', 'pilot'); } });

    function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }   // any valid address, no domain restrictions
    function check() {
      var bad = [];
      required.forEach(function (f) {
        var input = $(f.id), err = $(f.err), v = input.value.trim(), msg = '';
        if (!v) msg = f.msg;
        else if (f.email && !validEmail(v)) msg = 'Enter an email address in the format name@company.com.';
        input.setAttribute('aria-invalid', msg ? 'true' : 'false');
        err.textContent = msg; err.hidden = !msg;
        if (msg) bad.push({ id: f.id, msg: msg });
      });
      return bad;
    }
    function showSummary(title, bad) {
      var html = '<p>' + E.esc(title) + '</p>';
      if (bad && bad.length) html += '<ul>' + bad.map(function (b) { return '<li><a href="#' + b.id + '">' + E.esc(b.msg) + '</a></li>'; }).join('') + '</ul>';
      errorsBox.innerHTML = html; errorsBox.hidden = false; errorsBox.focus();
    }
    // A flagged field clears as soon as its value becomes valid. This runs while
    // typing, never on blur, so the layout cannot shift under a click.
    required.forEach(function (f) {
      $(f.id).addEventListener('input', function () {
        var input = $(f.id), v = input.value.trim();
        if (input.getAttribute('aria-invalid') === 'true' && v && (!f.email || validEmail(v))) {
          input.setAttribute('aria-invalid', 'false');
          $(f.err).textContent = ''; $(f.err).hidden = true;
        }
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;                                   // no duplicate submission
      status.textContent = ''; errorsBox.hidden = true;
      var bad = check();
      if (bad.length) { showSummary(bad.length === 1 ? 'There is 1 problem with this form.' : 'There are ' + bad.length + ' problems with this form.', bad); return; }
      busy = true; submit.disabled = true; submit.textContent = 'Testing…';
      var fail = $('f-fail').checked;
      // Simulated response, in memory. Nothing is transmitted, logged or stored.
      setTimeout(function () {
        busy = false; submit.disabled = false; submit.textContent = 'Test inquiry';
        if (fail) {
          showSummary('Test failure: the inquiry was not sent. Your entries are still here. Clear “simulate a failed request” and try again.');
          SSTrack('demo-failure', 'pilot');
          return;
        }
        form.reset();
        required.forEach(function (f) { $(f.id).removeAttribute('aria-invalid'); });
        started = false;
        status.textContent = 'Demo complete. No inquiry was sent.';
        status.focus();
        SSTrack('demo-complete', 'pilot');
      }, 600);
    });
  }
})();
