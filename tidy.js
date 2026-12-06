/* Easy Site Maker – auto-tidy for what customers type. Keeps their words; only fixes spacing, capitals and lists.
 * UMD: window.ESM_TIDY in the browser, module.exports in node (tests). No network, no AI. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ESM_TIDY = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var ACRONYMS = { bas: 'BAS', gst: 'GST', smsf: 'SMSF', ndis: 'NDIS', ato: 'ATO', abn: 'ABN', tfn: 'TFN', cctv: 'CCTV', led: 'LED', hvac: 'HVAC', '4wd': '4WD', suv: 'SUV', hsc: 'HSC', naplan: 'NAPLAN', gp: 'GP', pt: 'PT', diy: 'DIY', wifi: 'Wi-Fi' };
  var SMALL = { and: 1, or: 1, of: 1, the: 1, a: 1, an: 1, in: 1, on: 1, at: 1, for: 1, to: 1, by: 1, with: 1 };
  function str(s) { return s == null ? '' : String(s); }
  /* trim, collapse runs of spaces, tidy spacing around punctuation. Keeps line breaks (max one blank line). */
  function clean(s) {
    return str(s).replace(/\r\n?/g, '\n').split('\n').map(function (line) {
      return line.replace(/[ \t\u00a0]+/g, ' ').replace(/ +([,.;:!?])/g, '$1').replace(/([,;])(?=[^\s\d])/g, '$1 ').replace(/\.(?=[A-Za-z]{2,})/g, function (m, i, all) {
        return /\b(www|com|au|net|org)$/i.test(all.slice(0, i)) || /^(com|au|net|org)\b/i.test(all.slice(i + 1)) ? m : '. ';
      }).trim();
    }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function fixWords(s) {
    return s.replace(/\b([A-Za-z0-9]+)\b/g, function (w) { var l = w.toLowerCase(); if (l === 'i') return 'I'; return (ACRONYMS[l] && w === l) ? ACRONYMS[l] : w; });
  }
  function shouting(s) { var letters = s.replace(/[^A-Za-z]/g, ''); return letters.length > 8 && letters.replace(/[^A-Z]/g, '').length / letters.length > 0.7; }
  /* Sentence case: a capital at the start of each sentence and line. Only lowers text that is ALL CAPS. */
  function sentenceCase(s) {
    s = str(s); if (shouting(s)) s = s.toLowerCase();
    s = fixWords(s);
    return s.replace(/(^|[.!?]\s+|\n\s*)([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); });
  }
  /* A paragraph: clean + sentence case + a full stop at the end if it has none. */
  function tidyText(s) {
    var t = sentenceCase(clean(s));
    if (t && /[A-Za-z0-9)]$/.test(t) && t.split(' ').length > 3) t += '.';
    return t;
  }
  /* A short line (tagline, label, chip): clean + sentence case, no added full stop, no trailing dot. */
  function tidyLine(s) { return sentenceCase(clean(s).replace(/\n+/g, ' ')).replace(/[.;,]+$/, ''); }
  /* Business name: Title Case only if they typed it all lower case or ALL CAPS; otherwise left exactly as typed. */
  function tidyName(s) {
    var t = clean(s).replace(/\n+/g, ' ');
    var letters = t.replace(/[^A-Za-z]/g, '');
    if (!letters || (t !== t.toLowerCase() && !shouting(t))) return t;
    return t.toLowerCase().split(' ').map(function (w, i) {
      if (i > 0 && SMALL[w]) return w;
      if (ACRONYMS[w]) return ACRONYMS[w];
      return w.replace(/^([^a-z]*)([a-z])/, function (m, a, b) { return a + b.toUpperCase(); });
    }).join(' ');
  }
  function words(s) { return s.split(/\s+/).filter(Boolean).length; }
  /* Split a typed list into items: commas, slashes, semicolons, new lines, bullets, double spaces, '&' and 'and'.
   * 'and' only splits when every part is short (so 'fish and chips shop' style phrases of 1 part stay whole). */
  function splitList(s, opt) {
    opt = opt || {};
    var max = opt.maxWords || 6;
    var raw = str(s).replace(/\r/g, '').replace(/ {2,}/g, '\n').split(/[\n,;\/|•·]+|\s+-\s+|^\s*[-*]\s+/m);
    var out = [], seen = {};
    raw.forEach(function (part) {
      part = part.replace(/^\s*[-*•\d.)]+\s+/, '').trim().replace(/[.!]+$/, '');
      if (!part) return;
      var bits = part.split(/\s+(?:and|&|\+)\s+/i);
      if (bits.length > 1 && !bits.every(function (b) { return words(b) <= 4; })) bits = [part];
      bits.forEach(function (b) {
        b = tidyLine(b); if (!b) return;
        b = b.charAt(0).toUpperCase() + b.slice(1);
        if (opt.maxWords && words(b) > max) return;
        var k = b.toLowerCase(); if (seen[k]) return; seen[k] = 1; out.push(b);
      });
    });
    return out;
  }
  function stem(w) { return w.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/(ies)$/, 'y').replace(/(ys|es|s)$/, function (m) { return m === 'ys' ? 'y' : ''; }); }
  var AUDIENCE = /\b(traders?|compan(y|ys|ies)|businesses|clients?|customers?|families|people|locals?|everyone|homeowners?)\b/i;
  var PRONOUN = /\b(we|our|us|you|your|i|me|my)\b/i;
  /* Pull the services out of a free description ("we do brakes, tyres and logbook servicing").
   * Only items from lists the customer typed, plus the type's own example chips the text mentions. Never invents a service. */
  function extractServices(text, type) {
    text = str(text);
    var typeWords = type ? [type.id, type.label || '', (type.search || [])[0] || ''].join(' ').split(/[\s-]+/).map(stem).filter(function (w) { return w.length > 3; }) : [];
    var found = [];
    text.split(/(?:[.!?](?:\s|$))|\n/).forEach(function (seg) {
      if (!/[,\/;]| {2,}/.test(seg)) return;
      splitList(seg).forEach(function (it) {
        if (words(it) > 4 || AUDIENCE.test(it) || PRONOUN.test(it) || / for /i.test(' ' + it + ' ')) return;
        var st = it.split(/\s+/).map(stem);
        if (typeWords.some(function (w) { return st.indexOf(w) >= 0; })) return;
        found.push(it);
      });
    });
    var all = ' ' + text.toLowerCase().split(/[^a-z0-9]+/).map(stem).join(' ') + ' ';
    (type && type.services || []).forEach(function (chip) {
      var need = chip.toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length > 3; }).map(stem);
      if (need.length && need.every(function (w) { return all.indexOf(' ' + w + ' ') >= 0; })) found.unshift(chip);
    });
    var low = ' ' + text.toLowerCase().split(/[^a-z0-9]+/).map(stem).join(' ') + ' ';
    var pos = function (it) { var w = it.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(stem), best = 1e9; w.forEach(function (x) { var i = low.indexOf(' ' + x + ' '); if (i >= 0 && i < best) best = i; }); return best; };
    var chips = found.filter(function (it) { return (type && type.services || []).indexOf(it) >= 0; });
    found = chips.concat(found.filter(function (it) { return chips.indexOf(it) < 0; }));
    var out = [], keys = [];
    found.forEach(function (it) {
      var k = it.toLowerCase().split(/[^a-z0-9]+/).map(stem).filter(Boolean);
      for (var i = 0; i < keys.length; i++) { var o = keys[i]; if (k.every(function (w) { return o.indexOf(w) >= 0; }) || o.every(function (w) { return k.indexOf(w) >= 0; })) return; }
      keys.push(k); out.push(it);
    });
    out.sort(function (a, b) { return pos(a) - pos(b); });
    return out.slice(0, 8);
  }
  /* Phrases regulated businesses must not use (outcome or guarantee claims). Used to warn in the editor; we never rewrite them. */
  var CLAIMS = [/\bbest\b/i, /\bguarantee(d|s)?\b/i, /\bcures?\b/i, /\bwin your case\b/i, /\bapproval guaranteed\b/i, /\b100 ?%/i, /\bno win,? no fee\b/i, /\bpain[- ]free\b/i, /\bmiracle\b/i, /\bnumber one\b|#1\b|\bno\.? ?1\b/i, /\brisk[- ]free\b/i, /\bpermanent(ly)? fix\b/i];
  function claimWarnings(s) {
    var hits = []; s = str(s);
    CLAIMS.forEach(function (re) { var m = s.match(re); if (m) hits.push(m[0]); });
    return hits;
  }
  /* Years in business: digits only, 1-99. */
  function tidyYears(s) { var n = parseInt(str(s).replace(/[^\d]/g, ''), 10); return n > 0 && n < 100 ? String(n) : ''; }
  return { clean: clean, sentenceCase: sentenceCase, tidyText: tidyText, tidyLine: tidyLine, tidyName: tidyName, splitList: splitList, extractServices: extractServices, claimWarnings: claimWarnings, tidyYears: tidyYears };
});
