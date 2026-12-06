/* Easy Site Maker (working title) – phone photo upload helpers.
 * Browser: window.ESM_PHOTOS. Node: module.exports (pure parts only). No secrets: only the public publishable key is ever used. */
(function (root) {
  'use strict';
  var BUCKET = 'site-photos';
  var MAX_IN = 10 * 1024 * 1024;       // biggest file we will read
  var MAX_SIDE = 1600;                 // longest side after resize
  var MAX_OUT = 1024 * 1024;           // result stays under 1 MB
  var QUALITY = 0.8;
  var RIGHTS = 'Only upload photos you own or have permission to use.';
  var OK_TYPES = { 'image/jpeg': 1, 'image/png': 1, 'image/webp': 1 };
  var HEIC_TYPES = { 'image/heic': 1, 'image/heif': 1 };
  var OK_EXT = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif' };
  var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  /* Returns '' when the file is fine, otherwise a plain-words reason. HEIC is only allowed when the phone can turn it into a normal picture (checked when decoding). */
  function check(file) {
    if (!file) return 'Please choose a photo.';
    var type = String(file.type || '').toLowerCase(), name = String(file.name || '').toLowerCase();
    if (!type) { var m = name.match(/\.([a-z0-9]+)$/); type = (m && OK_EXT[m[1]]) || ''; }
    if (!OK_TYPES[type] && !HEIC_TYPES[type]) return 'That file type can’t be used. Please choose a JPEG, PNG or WebP photo.';
    if (!(file.size > 0)) return 'That photo looks empty. Please choose another.';
    if (file.size > MAX_IN) return 'That photo is too big (over 10 MB). Please choose a smaller one.';
    return '';
  }
  function plan(w, h, max) {
    max = max || MAX_SIDE;
    var s = Math.min(1, max / Math.max(w, h));
    return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(h * s)) };
  }
  function newPath(uid, rnd) {
    if (!UUID.test(String(uid || ''))) throw new Error('not signed in');
    var r = rnd || Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    return String(uid).toLowerCase() + '/' + r.replace(/[^a-z0-9]/gi, '') + '.jpg';
  }
  function publicBase(base) { return String(base || '').replace(/\/$/, '') + '/storage/v1/object/public/' + BUCKET + '/'; }
  /* The storage path of a url that is one of OUR uploads, else ''. */
  function ownedPath(url, base) {
    var pre = publicBase(base);
    if (typeof url !== 'string' || url.indexOf(pre) !== 0) return '';
    var p = url.slice(pre.length);
    return /^[0-9a-f-]{36}\/[A-Za-z0-9]+\.jpg$/i.test(p) ? p : '';
  }

  function decode(file) {
    if (root.createImageBitmap) {
      return root.createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return viaImage(file); });
    }
    return viaImage(file);
  }
  function viaImage(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), img = new Image();
      img.onload = function () { URL.revokeObjectURL(u); res(img); };
      img.onerror = function () { URL.revokeObjectURL(u); rej(new Error('decode')); };
      img.src = u;
    });
  }
  function toBlob(c, q) { return new Promise(function (res) { c.toBlob(function (b) { res(b); }, 'image/jpeg', q); }); }

  /* Resize to max side and compress to JPEG ~q80, shrinking further until under maxBytes. Resolves { blob, width, height, quality } or rejects with a plain-words Error. */
  function resize(file, opt) {
    opt = opt || {};
    var max = opt.max || MAX_SIDE, maxBytes = opt.maxBytes || MAX_OUT, q0 = opt.quality || QUALITY;
    return decode(file).then(function (img) {
      var sw = img.width || img.naturalWidth, sh = img.height || img.naturalHeight, p = plan(sw, sh, max);
      var scale = 1, c = document.createElement('canvas'), q = q0, blob, tries = 0;
      function draw() {
        c.width = Math.max(1, Math.round(p.w * scale)); c.height = Math.max(1, Math.round(p.h * scale));
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      }
      function step() {
        draw();
        return toBlob(c, q).then(function (b) {
          blob = b; tries++;
          if (!b) throw new Error('encode');
          if (b.size <= maxBytes || tries > 12) return { blob: b, width: c.width, height: c.height, quality: q };
          if (q > 0.55) q = Math.round((q - 0.1) * 100) / 100; else scale *= 0.85;
          return step();
        });
      }
      return step();
    }, function () {
      throw new Error('That photo can’t be read on this phone. Please choose a JPEG, PNG or WebP photo.');
    });
  }

  function headers(cfg) { return { apikey: cfg.anonKey, Authorization: 'Bearer ' + cfg.token }; }
  /* Upload a blob into the user's own folder. cfg: { base, anonKey, token, uid, fetch? }. Resolves { url, path }. */
  function upload(blob, cfg) {
    var f = cfg.fetch || root.fetch.bind(root), path = newPath(cfg.uid), h = headers(cfg);
    h['Content-Type'] = 'image/jpeg'; h['x-upsert'] = 'false'; h['cache-control'] = 'max-age=31536000';
    return f(String(cfg.base).replace(/\/$/, '') + '/storage/v1/object/' + BUCKET + '/' + path, { method: 'POST', headers: h, body: blob }).then(function (r) {
      if (r.status === 401 || r.status === 403) throw new Error('Please sign in again to save photos.');
      if (r.status === 413) throw new Error('That photo is too big to save. Please choose a smaller one.');
      if (!r.ok) throw new Error('Couldn’t save that photo. Please try again.');
      return { path: path, url: publicBase(cfg.base) + path };
    }, function () { throw new Error('Couldn’t reach the photo store. Check your connection and try again.'); });
  }
  function remove(path, cfg) {
    var f = cfg.fetch || root.fetch.bind(root);
    return f(String(cfg.base).replace(/\/$/, '') + '/storage/v1/object/' + BUCKET + '/' + path, { method: 'DELETE', headers: headers(cfg) }).then(function (r) { return r.ok; }, function () { return false; });
  }

  var api = { BUCKET: BUCKET, RIGHTS: RIGHTS, MAX_IN: MAX_IN, MAX_SIDE: MAX_SIDE, MAX_OUT: MAX_OUT, QUALITY: QUALITY, check: check, plan: plan, newPath: newPath,
    publicBase: publicBase, ownedPath: ownedPath, resize: resize, upload: upload, remove: remove };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ESM_PHOTOS = api;
})(typeof window !== 'undefined' ? window : this);
