/* Results archive: newest first, category search, date filter, paging. */
(function () {
  'use strict';
  var cfg = window.SS_CONFIG, E = window.SSEvents;
  var params = new URLSearchParams(location.search);
  function $(id) { return document.getElementById(id); }
  var q = $('q'), from = $('from'), to = $('to'), list = $('result-list'), count = $('result-count');
  var empty = $('empty'), pager = $('pager'), label = $('page-label'), prev = $('prev-page'), next = $('next-page');
  var all = [], shown = [], page = 0, size = cfg.ARCHIVE_PAGE_SIZE;

  function item(ev) {
    var h = E.headline(ev), x = E.esc;
    return '<article class="result-item"><div><h2>' + x(ev.category) + '</h2><p class="card-meta">' +
      (ev.sample ? '<span class="sample-flag">Sample only</span>' : '') + '<span>Bidding closed ' + x(E.formatDate(ev.closingDate)) + '</span></p></div>' +
      '<p class="result-saving">' + x(h.figure) + '<small>' + x(h.sub) + '</small></p>' +
      '<div class="result-detail"><p>Prior spend ' + x(E.money(ev.priorSpend, ev.currency)) + '. Low bid ' + x(E.money(ev.lowBid, ev.currency)) + '.</p>' +
      '<p><b>Comparison basis.</b> ' + x(ev.basis) + '</p><p><b>Market insight.</b> ' + x(ev.insight) + '</p></div></article>';
  }

  function apply(resetPage) {
    var term = q.value.trim().toLowerCase();
    var a = E.isDate(from.value) ? from.value : '', b = E.isDate(to.value) ? to.value : '';
    shown = all.filter(function (ev) {
      if (term && ev.category.toLowerCase().indexOf(term) === -1) return false;
      if (a && ev.closingDate < a) return false;
      if (b && ev.closingDate > b) return false;
      return true;
    });
    if (resetPage) page = 0;
    var pages = Math.max(1, Math.ceil(shown.length / size));
    if (page > pages - 1) page = pages - 1;
    var slice = shown.slice(page * size, page * size + size);
    list.innerHTML = slice.map(item).join('');
    list.hidden = !slice.length;
    empty.hidden = !!slice.length;
    if (!all.length) {
      $('empty-title').textContent = 'No results have been published yet';
      $('empty-text').textContent = 'Results appear here as sourcing events close and are approved.';
      count.textContent = '';
    } else {
      $('empty-title').textContent = 'No results match these filters';
      $('empty-text').textContent = 'Try a broader category, widen the dates or clear the filters to see every result.';
      count.textContent = shown.length === all.length
        ? all.length + (all.length === 1 ? ' result' : ' results')
        : shown.length + ' of ' + all.length + ' results match';
    }
    pager.hidden = pages < 2;
    label.textContent = 'Page ' + (page + 1) + ' of ' + pages;
    prev.disabled = page === 0; next.disabled = page >= pages - 1;
  }

  var t = 0;
  function soon() { clearTimeout(t); t = setTimeout(function () { apply(true); }, 120); }
  q.addEventListener('input', soon);
  from.addEventListener('change', function () { apply(true); });
  to.addEventListener('change', function () { apply(true); });
  $('filters').addEventListener('submit', function (e) { e.preventDefault(); apply(true); });
  $('clear').addEventListener('click', function () { q.value = ''; from.value = ''; to.value = ''; apply(true); q.focus(); if (window.SSTrack) SSTrack('results-clear', 'archive'); });
  function turn(step) { page += step; apply(false); $('result-count').scrollIntoView({ block: 'start' }); list.setAttribute('tabindex', '-1'); list.focus({ preventScroll: true }); }
  prev.addEventListener('click', function () { turn(-1); });
  next.addEventListener('click', function () { turn(1); });

  E.load('../' + cfg.DATA_URL).then(function (data) {
    var n = parseInt(params.get('test'), 10);
    if (n > 0 && !cfg.PUBLIC_BUILD) data = data.concat(E.generate(Math.min(n, 2000)));
    if (params.get('test') === 'none') data = [];
    all = E.publishable(data, cfg);
    apply(true);
  }).catch(function () {
    count.textContent = 'Results could not be loaded. Reload the page to try again.';
  });
})();
