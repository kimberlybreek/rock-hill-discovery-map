/* Print edition: non-overlapping place-name labels (enable per region with printLabels: true) */
(function () {
  if (!window.REGION || !REGION.printLabels) return;
  var tries = 0;
  function run() {
    var mapEl = document.getElementById('map');
    if (!mapEl) return;
    var icons = Array.prototype.slice.call(mapEl.querySelectorAll('.leaflet-marker-icon'));
    var nums = icons.filter(function (e) { return e.querySelector('.pin-inner'); });
    if (nums.length < REGION.places.length && tries++ < 20) { setTimeout(run, 400); return; }
    var old = mapEl.querySelector('.pl-wrap'); if (old) old.remove();
    var r0 = mapEl.getBoundingClientRect(), sc = r0.width / mapEl.offsetWidth || 1;
    var W = mapEl.offsetWidth, H = mapEl.offsetHeight;
    var st = document.createElement('style');
    st.textContent = '.pl-wrap{position:absolute;left:0;top:0;right:0;bottom:0;z-index:650;pointer-events:none;overflow:hidden}' +
      '.pl-tag{position:absolute;white-space:nowrap;font:700 13px Georgia,serif;padding:1px 8px;border:1.5px solid #2A5A7A;border-radius:4px 10px 10px 4px;background:rgba(255,250,240,.97);color:#1c2b36;box-shadow:none}' +
      '.pl-wrap svg{position:absolute;left:0;top:0}';
    document.head.appendChild(st);
    var wrap = document.createElement('div'); wrap.className = 'pl-wrap'; mapEl.appendChild(wrap);
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', W); svg.setAttribute('height', H); wrap.appendChild(svg);
    function rel(e) { var r = e.getBoundingClientRect(); return { l: (r.left - r0.left) / sc, r: (r.right - r0.left) / sc, t: (r.top - r0.top) / sc, b: (r.bottom - r0.top) / sc }; }
    var obstacles = icons.map(function (e) { var q = rel(e); return { l: q.l - 2, r: q.r + 2, t: q.t - 2, b: q.b + 2, e: e }; });
    var pins = nums.map(function (e) {
      var n = +e.querySelector('.pin-inner').textContent.trim(), p = REGION.places.filter(function (x) { return x.n === n; })[0];
      var q = rel(e); return p ? { p: p, e: e, x: (q.l + q.r) / 2, y: (q.t + q.b) / 2 } : null;
    }).filter(Boolean).filter(function (o) { return o.x > 0 && o.x < W && o.y > 0 && o.y < H; });
    pins.forEach(function (o) {
      var t = document.createElement('div'); t.className = 'pl-tag'; t.textContent = o.p.name;
      t.style.borderColor = REGION.cats[o.p.cat] || '#2A5A7A'; wrap.appendChild(t); o.t = t; o.w = t.offsetWidth; o.h = t.offsetHeight;
    });
    function hit(a, b) { return !(a.r < b.l || a.l > b.r || a.b < b.t || a.t > b.b); }
    var order = pins.slice().sort(function (a, b) {
      function d(o) { return pins.filter(function (q) { return q !== o && Math.hypot(q.x - o.x, q.y - o.y) < 70; }).length; }
      return d(b) - d(a);
    });
    var placed = [], angles = [0, 180, -35, 35, 215, 145, -90, 90, -60, 60, 240, 120];
    order.forEach(function (o) {
      var pick = null;
      outer: for (var ri = 0; ri < 4; ri++) {
        var R = [20, 44, 76, 110][ri];
        for (var ai = 0; ai < angles.length; ai++) {
          var rad = angles[ai] * Math.PI / 180, c = Math.cos(rad), s = Math.sin(rad), px = o.x + c * R, py = o.y + s * R;
          var l = c < -0.3 ? px - o.w : (Math.abs(c) <= 0.3 ? px - o.w / 2 : px);
          var t = s < -0.5 ? py - o.h : (s > 0.5 ? py : py - o.h / 2);
          var box = { l: l, t: t, r: l + o.w, b: t + o.h, R: R };
          if (box.l < 2 || box.t < 2 || box.r > W - 2 || box.b > H - 2) continue;
          if (placed.some(function (q) { return hit(box, q); })) continue;
          if (obstacles.some(function (q) { return hit(box, q); })) continue;
          pick = box; break outer;
        }
      }
      if (!pick) { o.t.remove(); return; }
      placed.push(pick); o.t.style.left = pick.l + 'px'; o.t.style.top = pick.t + 'px';
      if (pick.R > 20) {
        var ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'), col = REGION.cats[o.p.cat] || '#2A5A7A';
        ln.setAttribute('x1', o.x); ln.setAttribute('y1', o.y);
        ln.setAttribute('x2', Math.min(Math.max(o.x, pick.l), pick.r)); ln.setAttribute('y2', Math.min(Math.max(o.y, pick.t), pick.b));
        ln.setAttribute('stroke', col); ln.setAttribute('stroke-width', 1.4); ln.setAttribute('stroke-dasharray', '3 2'); svg.appendChild(ln);
      }
    });
  }
  window.addEventListener('load', function () { setTimeout(run, 600); });
})();
