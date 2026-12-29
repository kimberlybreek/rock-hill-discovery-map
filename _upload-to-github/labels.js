/* Non-overlapping place-name labels (enabled per region with smartLabels: true) */
(function () {
  if (!window.REGION || !REGION.smartLabels || !window.__slMap || !window.__slMarkers) return;
  var map = window.__slMap, markerMap = window.__slMarkers;
  var st = document.createElement('style');
  st.textContent = '.sl-wrap{position:absolute;left:0;top:0;right:0;bottom:0;z-index:650;pointer-events:none;overflow:hidden}' +
    '.sl-tag{position:absolute;white-space:nowrap;font:700 12px Georgia,serif;padding:1px 8px;border:1.5px solid #2A5A7A;border-radius:4px 10px 10px 4px;background:rgba(255,250,240,.96);color:#1c2b36;box-shadow:1px 1px 0 rgba(0,0,0,.2);pointer-events:auto;cursor:pointer}' +
    '.sl-tag:hover{background:#fff;z-index:5}.sl-wrap svg{position:absolute;left:0;top:0}';
  document.head.appendChild(st);
  var wrap = document.createElement('div'); wrap.className = 'sl-wrap'; map.getContainer().appendChild(wrap);
  var raf = 0;
  function hit(a, b) { return !(a.r < b.l || a.l > b.r || a.b < b.t || a.t > b.b); }
  function layout() {
    raf = 0; wrap.innerHTML = '';
    var sz = map.getSize(), W = sz.x, H = sz.y;
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', W); svg.setAttribute('height', H); wrap.appendChild(svg);
    var pins = [];
    Object.keys(markerMap).forEach(function (k) {
      var m = markerMap[k], pt = map.latLngToContainerPoint(m.marker.getLatLng());
      if (pt.x < 0 || pt.x > W || pt.y < 0 || pt.y > H) return;
      pins.push({ m: m, x: pt.x, cy: pt.y - 18, rect: { l: pt.x - 15, r: pt.x + 15, t: pt.y - 38, b: pt.y + 2 } });
    });
    pins.forEach(function (o) {
      var t = document.createElement('div'); t.className = 'sl-tag'; t.textContent = o.m.pl.name;
      t.style.borderColor = o.m.col; wrap.appendChild(t);
      o.t = t; o.w = t.offsetWidth; o.h = t.offsetHeight;
      t.addEventListener('click', function () { o.m.marker.openPopup(); });
    });
    var order = pins.slice().sort(function (a, b) {
      function d(o) { return pins.filter(function (q) { return q !== o && Math.hypot(q.x - o.x, q.cy - o.cy) < 70; }).length; }
      return d(b) - d(a);
    });
    var placed = [], angles = [0, 180, -35, 35, 215, 145, -90, 90, -60, 60, 240, 120];
    order.forEach(function (o) {
      var pick = null;
      outer: for (var ri = 0; ri < 4; ri++) {
        var R = [22, 46, 78, 112][ri];
        for (var ai = 0; ai < angles.length; ai++) {
          var rad = angles[ai] * Math.PI / 180, c = Math.cos(rad), s = Math.sin(rad);
          var px = o.x + c * R, py = o.cy + s * R;
          var l = c < -0.3 ? px - o.w : (Math.abs(c) <= 0.3 ? px - o.w / 2 : px);
          var t = s < -0.5 ? py - o.h : (s > 0.5 ? py : py - o.h / 2);
          var box = { l: l, t: t, r: l + o.w, b: t + o.h, R: R };
          if (box.l < 2 || box.t < 2 || box.r > W - 2 || box.b > H - 2) continue;
          if (placed.some(function (q) { return hit(box, q); })) continue;
          if (pins.some(function (q) { return hit(box, q.rect); })) continue;
          pick = box; break outer;
        }
      }
      if (!pick) { o.t.remove(); return; }
      placed.push(pick); o.t.style.left = pick.l + 'px'; o.t.style.top = pick.t + 'px';
      if (pick.R > 22) {
        var ln = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        ln.setAttribute('x1', o.x); ln.setAttribute('y1', o.cy);
        ln.setAttribute('x2', Math.min(Math.max(o.x, pick.l), pick.r)); ln.setAttribute('y2', Math.min(Math.max(o.cy, pick.t), pick.b));
        ln.setAttribute('stroke', o.m.col); ln.setAttribute('stroke-width', 1.4); ln.setAttribute('stroke-dasharray', '3 2');
        svg.appendChild(ln);
      }
    });
  }
  function sched() { if (!raf) raf = requestAnimationFrame(layout); }
  map.on('popupopen', function () { wrap.style.display = 'none'; });
  map.on('popupclose', function () { wrap.style.display = ''; sched(); });
  map.on('zoomstart', function () { wrap.style.visibility = 'hidden'; });
  map.on('zoomend moveend resize', function () { wrap.style.visibility = 'visible'; sched(); });
  sched();
})();
