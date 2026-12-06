/* Easy Site Maker (working title) – starter pictures. Manifest-driven: no pictures are made here.
 * Works in the browser (window.ESM_STARTER) and in Node (module.exports) so it can be unit tested. */
(function (root) {
  'use strict';
  var MANIFEST_URL = 'starter-images/manifest.json';
  var EMPTY = { version: 1, templates: {}, trades: {}, types: {} };

  function clean(m) {
    var out = { version: 1, templates: {}, trades: {}, types: {} }, k;
    if (!m || typeof m !== 'object') return out;
    function entry(e) {
      if (!e || typeof e.src !== 'string') return null;
      if (!/^[A-Za-z0-9][A-Za-z0-9_\-\/.]*$/.test(e.src) || e.src.indexOf('..') >= 0) return null; // same-site relative paths only
      var o = { src: e.src, interim: !!e.interim };
      if (typeof e.output_sha256 === 'string' && /^[0-9a-f]{64}$/.test(e.output_sha256)) o.output_sha256 = e.output_sha256;
      if (typeof e.pos === 'string' && /^\d{1,3}% \d{1,3}%$/.test(e.pos)) o.pos = e.pos;
      if (typeof e.zoom === 'number' && e.zoom >= 1 && e.zoom <= 3) o.zoom = e.zoom;
      return o;
    }
    for (k in (m.templates || {})) out.templates[k] = { hero: entry(m.templates[k].hero), section: entry(m.templates[k].section) };
    for (k in (m.trades || {})) {
      var t = m.trades[k] || {}, seen = {}, kws = [];
      (Array.isArray(t.keywords) ? t.keywords : []).forEach(function (w) {
        w = String(w).toLowerCase().trim();
        if (w && !seen[w]) { seen[w] = 1; kws.push(w); }
      });
      out.trades[k] = { keywords: kws, hero: entry(t.hero), section: entry(t.section) };
    }
    for (k in (m.types || {})) { if (/^[a-z0-9-]{2,40}$/.test(k) && m.types[k]) out.types[k] = { hero: entry(m.types[k].hero) }; }
    return out;
  }

  /* Picture for a business type (the picker). Order: the type's own picture (starter-images/types/<id>-hero.jpg, listed in
   * manifest 'types' by the importer) > the nearest existing starter picture named in business-types.json (trades/<id> or
   * templates/<id>). Section slot: only a template's own section picture, never a trade's (those have none). */
  function pickType(manifest, btype, slot) {
    var m = manifest || EMPTY;
    if (!btype) return null;
    if (slot === 'hero' && m.types[btype.id] && m.types[btype.id].hero) return m.types[btype.id].hero;
    var key = String(btype.hero || '');
    if (key.indexOf('types/') === 0) { if (slot !== 'hero') return null; key = String(btype.fallback || ''); }
    var parts = key.split('/'), group = parts[0], id = parts[1];
    if (group === 'trades' && m.trades[id]) return slot === 'hero' ? m.trades[id].hero : null;
    if (group === 'templates' && m.templates[id]) return m.templates[id][slot] || null;
    return null;
  }

  /* Closest trade for some words, or '' when none match. Ties go to the trade listed first in the manifest. */
  function tradeFor(text, manifest) {
    var m = manifest || EMPTY;
    var words = ' ' + String(text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ') + ' ';
    var best = '', bestScore = 0;
    Object.keys(m.trades || {}).forEach(function (id) {
      var score = 0;
      ((m.trades[id] && m.trades[id].keywords) || []).forEach(function (kw) {
        if (words.indexOf(' ' + kw + ' ') >= 0 || words.indexOf(' ' + kw + 's ') >= 0) score += kw.indexOf(' ') > 0 ? 2 : 1;
      });
      if (score > bestScore) { bestScore = score; best = id; }
    });
    return best;
  }

  /* Picture for a slot ('hero' | 'section'): trade picture (describe it) > starting point picture > the cover. */
  function pick(manifest, tpl, trade, slot) {
    var m = manifest || EMPTY, e = null;
    if (trade && m.trades[trade] && m.trades[trade][slot]) e = m.trades[trade][slot];
    if (!e && tpl && m.templates[tpl.id] && m.templates[tpl.id][slot]) e = m.templates[tpl.id][slot];
    if (!e && slot === 'hero' && tpl && tpl.cover) e = { src: tpl.cover, interim: true };
    if (!e && slot === 'section' && tpl && tpl.cover) e = { src: tpl.cover, interim: true, pos: '80% 70%', zoom: 1.8 };
    return e;
  }

  function load(fetchImpl, url) {
    var f = fetchImpl || (typeof fetch === 'function' ? fetch.bind(root) : null);
    if (!f) return Promise.resolve(clean(EMPTY));
    return f(url || MANIFEST_URL, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return clean(j); }, function () { return clean(EMPTY); });
  }

  var api = { clean: clean, tradeFor: tradeFor, pick: pick, pickType: pickType, load: load, MANIFEST_URL: MANIFEST_URL };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ESM_STARTER = api;
})(typeof window !== 'undefined' ? window : this);
