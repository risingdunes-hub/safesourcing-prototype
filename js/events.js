/* Event data: loading, publish rules and savings logic.
   Shared by the homepage (Financial Impact) and the Results archive. */
(function (root) {
  'use strict';

  // Calendar dates are kept as YYYY-MM-DD strings and never passed through a
  // timezone-aware Date, so a closing date cannot shift by a day.
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function isDate(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s); }
  function formatDate(s) {
    if (!isDate(s)) return '';
    var p = s.split('-');
    return MONTHS[parseInt(p[1], 10) - 1] + ' ' + parseInt(p[2], 10) + ', ' + p[0];
  }
  function todayString() {
    var d = new Date();
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function money(n, currency) {
    try {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency || 'USD', maximumFractionDigits: 0 }).format(n);
    } catch (e) { return '$' + Math.round(n).toLocaleString('en-US'); }
  }

  /* Potential savings = comparable prior spend minus low bid.
     The percentage is calculated from unrounded values, then rounded for display.
     A zero or missing baseline is blocked. A higher bid is described as an increase. */
  function savings(ev) {
    var prior = Number(ev.priorSpend), low = Number(ev.lowBid);
    if (!isFinite(prior) || !isFinite(low) || prior <= 0 || low < 0) return null;
    var diff = prior - low;
    var pct = (diff / prior) * 100;
    var shown = Math.round(Math.abs(pct) * 10) / 10;
    return {
      amount: Math.abs(diff),
      percent: shown,
      percentText: (shown % 1 === 0 ? shown.toFixed(0) : shown.toFixed(1)) + '%',
      increase: diff < 0,
      flat: diff === 0
    };
  }

  var REQUIRED = ['id', 'category', 'closingDate', 'currency', 'priorSpend', 'lowBid', 'basis', 'insight', 'approvalStatus'];
  function isComplete(ev) {
    for (var i = 0; i < REQUIRED.length; i++) {
      var v = ev[REQUIRED[i]];
      if (v === undefined || v === null || v === '') return false;
    }
    return isDate(ev.closingDate) && savings(ev) !== null;
  }

  /* Publish rules. Staging shows approved events and labelled samples.
     A public build also drops samples. Drafts and future dates never show. */
  function publishable(list, cfg) {
    var today = todayString();
    return list.filter(function (ev) {
      if (!isComplete(ev)) return false;
      if (ev.approvalStatus !== 'approved') return false;
      if (ev.closingDate > today) return false;
      if (cfg.PUBLIC_BUILD && ev.sample) return false;
      return true;
    }).sort(function (a, b) {
      return a.closingDate < b.closingDate ? 1 : a.closingDate > b.closingDate ? -1 : String(a.id).localeCompare(String(b.id));
    });
  }

  function load(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('Could not load results (' + r.status + ')');
      return r.json();
    }).then(function (json) { return Array.isArray(json) ? json : (json.events || []); });
  }

  // Generated sample records for testing archive paging and search (?test=500).
  function generate(n) {
    var cats = ['Packaging', 'Pest control', 'Office equipment', 'Printing', 'Alarm systems', 'Waste management', 'Warehouse equipment', 'Janitorial supplies', 'Uniforms', 'Freight', 'Chemical ingredients', 'Professional services'];
    var out = [];
    for (var i = 0; i < n; i++) {
      var prior = 40000 + ((i * 7919) % 460) * 1000;
      var pct = 6 + ((i * 37) % 33);
      var day = 1 + (i * 3) % 28, month = 1 + (i * 5) % 12, year = 2026 - (i % 4);
      if (year === 2026 && month === 12) month = 11;
      out.push({
        id: 'gen-' + (i + 1), category: cats[i % cats.length],
        closingDate: year + '-' + (month < 10 ? '0' : '') + month + '-' + (day < 10 ? '0' : '') + day,
        currency: 'USD', priorSpend: prior, lowBid: Math.round(prior * (100 - pct) / 100),
        basis: 'Generated test record ' + (i + 1) + '. Same volume, period and terms.',
        insight: 'Generated for paging and search tests only.',
        approvalStatus: 'approved', featured: false, sample: true
      });
    }
    return out;
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  function headline(ev) {
    var s = savings(ev);
    if (s.flat) return { figure: 'No change', sub: 'Low bid matched prior spend' };
    if (s.increase) return { figure: money(s.amount, ev.currency) + ' increase', sub: s.percentText + ' above prior spend' };
    return { figure: money(s.amount, ev.currency) + ' in potential savings', sub: s.percentText + ' below prior spend' };
  }

  root.SSEvents = { load: load, publishable: publishable, savings: savings, money: money, formatDate: formatDate, isDate: isDate, generate: generate, esc: esc, headline: headline, isComplete: isComplete };
})(window);
