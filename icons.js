/* Easy Site Maker – coded UI line icons (24x24, stroke). Hand-written SVG paths, no generated pictures.
 * UMD: window.ESM_ICONS / module.exports. svg(name) returns markup; forService(text, fallback) picks an icon by keyword. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ESM_ICONS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var P = {
    wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3.6 17.4a1.4 1.4 0 0 0 2 2l5.7-5.7a4 4 0 0 0 5.4-5.4l-2.5 2.5-2-.5-.5-2z"/>',
    car: '<path d="M5 16V11l2-5h10l2 5v5"/><path d="M3 16h18v2H3z"/><circle cx="7.5" cy="13.5" r="1"/><circle cx="16.5" cy="13.5" r="1"/><path d="M5 11h14"/>',
    tyre: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 4v5M12 15v5M4 12h5M15 12h5"/>',
    battery: '<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 10v4M7 12h4M9 10v4"/>',
    stethoscope: '<path d="M6 3v6a4 4 0 0 0 8 0V3"/><path d="M10 13v2a5 5 0 0 0 10 0v-2"/><circle cx="20" cy="11" r="2"/>',
    tooth: '<path d="M7 3c-2 0-3.5 1.6-3.5 4 0 3 1.5 5 2 8s1 6 2.5 6 1.5-4 4-4 2.5 4 4 4 2-3 2.5-6 2-5 2-8c0-2.4-1.5-4-3.5-4-2 0-3 1-5 1S9 3 7 3z"/>',
    calculator: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h1M12 12h1M16 12h0M8 16h1M12 16h1M16 12v5"/>',
    scale: '<path d="M12 4v16M7 20h10M5 7h14"/><path d="M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z"/>',
    doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
    hammer: '<path d="M14 6l4 4-9.5 9.5a1.4 1.4 0 0 1-2-2z"/><path d="M12 4l3-1 6 6-1 3-2-2"/>',
    droplet: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    pipe: '<path d="M3 8h8a3 3 0 0 1 3 3v10M3 12h6a1 1 0 0 1 1 1v8"/><path d="M12 21h4M3 6v8"/>',
    brush: '<path d="M18 3l3 3-9 9-3-3z"/><path d="M9 12c-3 0-4 2-4 4s-1 3-2 4c4 0 8-1 8-5"/>',
    leaf: '<path d="M5 19c0-9 6-14 15-15-1 9-6 15-15 15z"/><path d="M5 19l8-8"/>',
    roof: '<path d="M3 12l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
    house: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
    ruler: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l2 2M15 8l2 2"/>',
    bug: '<rect x="8" y="7" width="8" height="12" rx="4"/><path d="M12 7V4M9 4l1.5 2M15 4l-1.5 2M4 11h4M16 11h4M4 17h4M16 17h4M12 11v8"/>',
    truck: '<path d="M2 6h12v10H2zM14 9h4l3 4v3h-7z"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    activity: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    spine: '<path d="M12 3v18"/><path d="M9 5h6M8 9h8M8 13h8M9 17h6"/>',
    paw: '<circle cx="7" cy="9" r="1.8"/><circle cx="12" cy="6" r="1.8"/><circle cx="17" cy="9" r="1.8"/><path d="M12 11c-3 0-6 4-6 6.5S9 20 12 19s6 1 6-1.5-3-6.5-6-6.5z"/>',
    scissors: '<circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/><path d="M8 8.5L20 18M8 15.5L20 6"/>',
    dumbbell: '<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    cup: '<path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 10h2a2 2 0 0 1 0 4h-2M8 3v2M12 3v2"/>',
    percent: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
    laptop: '<rect x="5" y="5" width="14" height="10" rx="1"/><path d="M2 19h20l-2-4H4z"/>',
    phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
    check: '<path d="M4 12l5 5L20 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    pin: '<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5L16 9.5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    quote: '<path d="M7 7h4v4c0 3-1.5 5-4 6M15 7h4v4c0 3-1.5 5-4 6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>'
  };
  var KW = [
    [/tyre|wheel/, 'tyre'], [/batter/, 'battery'], [/brake|clutch|gearbox|diagnos|logbook|servic|repair|fault/, 'wrench'], [/rego|car|vehicle|detail|polish|ceramic|engine/, 'car'],
    [/tooth|teeth|dental|clean and|crown|filling|whiten/, 'tooth'], [/vaccin|health|consult|check-?up|assessment|clinic/, 'stethoscope'],
    [/tax|bas|bookkeep|payroll|smsf|account/, 'calculator'], [/will|estate|contract|lease|law|legal|conveyanc|document/, 'doc'],
    [/clean|wash|window|carpet|oven/, 'sparkle'], [/renovat|extension|framing|build|deck|pergola/, 'hammer'], [/waterproof|leak|membrane|seal|shower|drain|planter/, 'droplet'],
    [/power|light|switch|wiring|electric|smoke|fan/, 'bolt'], [/plumb|tap|toilet|gas|hot water|pipe/, 'pipe'], [/paint|wall|ceiling|touch/, 'brush'],
    [/lawn|garden|hedg|turf|plant|mow|paving/, 'leaf'], [/roof|gutter|downpipe/, 'roof'], [/tile|tiling|grout|splashback/, 'grid'], [/door|shelv|skirting|trim|carpentry/, 'ruler'],
    [/lock|key|safe/, 'key'], [/pest|termite|spider|cockroach|rodent/, 'bug'], [/move|removal|packing|storage|interstate|furniture/, 'truck'],
    [/physio|rehab|sport|pilates|needl|exercise/, 'activity'], [/posture|spine|chiro|desk/, 'spine'], [/desex|microchip|pet|surgery/, 'paw'],
    [/cut|colour|blow|fade|beard|hair|brow|lash|wax|nail|manicure|pedicure|facial/, 'scissors'], [/session|training|bootcamp|strength|coaching|fitness/, 'dumbbell'],
    [/math|english|science|reading|writing|exam|homework|subject/, 'book'], [/photo|portrait|headshot|event/, 'camera'], [/coffee|breakfast|lunch|takeaway|catering|sweet|menu|cake/, 'cup'],
    [/loan|refinanc|buyer|finance|mortgage/, 'percent'], [/computer|laptop|virus|data|wi-?fi|network|phone screen|set-up/, 'laptop'], [/sale|propert|apprais|auction|rental|leasing/, 'house']
  ];
  function svg(name, cls) {
    var p = P[name] || P.check;
    return '<svg class="' + (cls || 'ic') + '" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + p + '</svg>';
  }
  function forService(text, fallback) {
    var t = String(text || '').toLowerCase();
    for (var i = 0; i < KW.length; i++) if (KW[i][0].test(t)) return KW[i][1];
    return P[fallback] ? fallback : 'check';
  }
  return { svg: svg, forService: forService, names: Object.keys(P) };
});
