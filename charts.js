(function () {
  var C = CF.chart = {};
  var LIGHT_INK = { primary: '#0F1B2D', secondary: '#475569', muted: '#64748B', grid: '#E9EDF2', axis: '#CBD5E1', surface: '#FFFFFF' };
  var DARK_INK = { primary: '#F1F5F9', secondary: '#CBD5E1', muted: '#94A3B8', grid: '#1E2A3D', axis: '#34425A', surface: '#0B1220' };
  function dark() { return document.documentElement.classList.contains('dark'); }
  var INK = {};
  Object.keys(LIGHT_INK).forEach(function (k) { Object.defineProperty(INK, k, { get: function () { return (dark() ? DARK_INK : LIGHT_INK)[k]; } }); });
  C.COLORS = { series1: '#2a78d6', series2: '#eb6834', gain: '#2a78d6', loss: '#e34948' };
  Object.defineProperty(C.COLORS, 'neutral', { enumerable: true, get: function () { return dark() ? '#26334A' : '#E9EDF2'; } });
  var NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, parent) { var n = document.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
  function txt(parent, x, y, s, o) { o = o || {}; var t = el('text', { x: x, y: y, 'font-size': o.size || 11, fill: o.fill || INK.muted, 'text-anchor': o.anchor || 'start', 'font-family': 'Inter, sans-serif', 'dominant-baseline': o.baseline || 'auto' }, parent); t.textContent = s; if (o.weight) t.setAttribute('font-weight', o.weight); return t; }
  function niceStep(span, n) { var raw = span / Math.max(1, n); var p = Math.pow(10, Math.floor(Math.log10(raw))); var f = raw / p; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p; }
  function ticks(min, max, n) {
    if (min === max) { max = min + 1; }
    var step = niceStep(max - min, n || 4);
    var lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step, out = [];
    for (var v = lo; v <= hi + step / 2; v += step) out.push(Math.round(v * 1e6) / 1e6);
    return out;
  }
  C.compact = function (v) {
    var a = Math.abs(v), s = v < 0 ? '−' : '';
    if (a >= 1e6) return s + '$' + (a / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M';
    if (a >= 1e4) return s + '$' + Math.round(a / 1e3) + 'K';
    if (a >= 1e3) return s + '$' + (a / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return s + '$' + Math.round(a);
  };
  function roundedBar(x, y, w, h, up, r) {
    r = Math.min(r, w / 2, h);
    if (h <= 0) return '';
    if (up) return 'M' + x + ',' + (y + h) + 'V' + (y + r) + 'Q' + x + ',' + y + ' ' + (x + r) + ',' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + r) + 'V' + (y + h) + 'Z';
    return 'M' + x + ',' + y + 'V' + (y + h - r) + 'Q' + x + ',' + (y + h) + ' ' + (x + r) + ',' + (y + h) + 'H' + (x + w - r) + 'Q' + (x + w) + ',' + (y + h) + ' ' + (x + w) + ',' + (y + h - r) + 'V' + y + 'Z';
  }
  function hbar(x, y, w, h, right, r) {
    r = Math.min(r, h / 2, w);
    if (w <= 0) return '';
    if (right) return 'M' + x + ',' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + r) + 'V' + (y + h - r) + 'Q' + (x + w) + ',' + (y + h) + ' ' + (x + w - r) + ',' + (y + h) + 'H' + x + 'Z';
    return 'M' + (x + w) + ',' + y + 'H' + (x + r) + 'Q' + x + ',' + y + ' ' + x + ',' + (y + r) + 'V' + (y + h - r) + 'Q' + x + ',' + (y + h) + ' ' + (x + r) + ',' + (y + h) + 'H' + (x + w) + 'Z';
  }

  function tooltip(host) {
    var t = document.createElement('div');
    t.className = 'pointer-events-none absolute z-10 hidden bg-white border border-line rounded shadow-lg px-3 py-2 text-[12px] min-w-[140px]';
    host.appendChild(t);
    return {
      show: function (x, y, title, rows) {
        t.textContent = '';
        var h = document.createElement('div'); h.className = 'text-mute mb-1'; h.textContent = title; t.appendChild(h);
        rows.forEach(function (r) {
          var row = document.createElement('div'); row.className = 'flex items-center gap-2';
          var key = document.createElement('span'); key.style.cssText = 'display:inline-block;width:12px;height:2px;border-radius:1px;background:' + r.color; row.appendChild(key);
          var v = document.createElement('span'); v.className = 'font-semibold text-slate-950 num'; v.textContent = r.value; row.appendChild(v);
          if (r.label) { var l = document.createElement('span'); l.className = 'text-mute'; l.textContent = r.label; row.appendChild(l); }
          t.appendChild(row);
        });
        t.classList.remove('hidden');
        var hw = host.clientWidth, tw = t.offsetWidth;
        t.style.left = Math.max(0, Math.min(hw - tw, x + 12)) + 'px';
        t.style.top = Math.max(0, y - t.offsetHeight - 8) + 'px';
      },
      hide: function () { t.classList.add('hidden'); }
    };
  }

  function frame(host, o) {
    host.innerHTML = '';
    host.classList.add('relative');
    var w = Math.max(280, host.clientWidth || 600), h = o.height || 220;
    var svg = el('svg', { width: w, height: h, viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': o.label || 'Chart', style: 'display:block;overflow:visible' }, host);
    return { svg: svg, w: w, h: h, tip: tooltip(host) };
  }

  function withTable(container, opts, draw) {
    container.innerHTML = '';
    var bar = document.createElement('div'); bar.className = 'flex items-center justify-between gap-3 mb-2';
    var legend = document.createElement('div'); legend.className = 'flex flex-wrap items-center gap-4 text-[12px] text-slate-700';
    (opts.legend || []).forEach(function (l) {
      var it = document.createElement('span'); it.className = 'inline-flex items-center gap-1.5';
      var sw = document.createElement('span'); sw.style.cssText = l.line ? 'display:inline-block;width:14px;height:2px;border-radius:1px;background:' + l.color : 'display:inline-block;width:10px;height:10px;border-radius:2px;background:' + l.color;
      it.appendChild(sw); var tx = document.createElement('span'); tx.textContent = l.label; it.appendChild(tx); legend.appendChild(it);
    });
    bar.appendChild(legend);
    var right = document.createElement('div'); right.className = 'flex items-center gap-2';
    if (opts.controls) right.appendChild(opts.controls);
    var tbtn = document.createElement('button'); tbtn.type = 'button'; tbtn.className = 'text-[12px] font-medium text-mute hover:text-slate-950 underline underline-offset-2'; tbtn.textContent = 'View as table';
    right.appendChild(tbtn); bar.appendChild(right); container.appendChild(bar);
    var plot = document.createElement('div'); container.appendChild(plot);
    var table = document.createElement('div'); table.className = 'hidden overflow-x-auto border border-line rounded'; container.appendChild(table);
    function renderTable() {
      var cols = opts.table.columns, rows = opts.table.rows;
      var t = document.createElement('table'); t.className = 'w-full text-[13px]';
      var thead = t.createTHead().insertRow(); cols.forEach(function (c, i) { var th = document.createElement('th'); th.className = 'px-3 py-2 bg-wash text-[12px] font-medium text-mute ' + (i ? 'text-right' : 'text-left'); th.textContent = c; thead.appendChild(th); });
      var tb = t.createTBody(); rows.forEach(function (r) { var tr = tb.insertRow(); tr.className = 'border-t border-line'; r.forEach(function (v, i) { var td = tr.insertCell(); td.className = 'px-3 py-1.5 ' + (i ? 'text-right num' : ''); td.textContent = v; }); });
      table.innerHTML = ''; table.appendChild(t);
    }
    tbtn.addEventListener('click', function () {
      var showing = !table.classList.contains('hidden');
      if (showing) { table.classList.add('hidden'); plot.classList.remove('hidden'); tbtn.textContent = 'View as table'; }
      else { renderTable(); table.classList.remove('hidden'); plot.classList.add('hidden'); tbtn.textContent = 'View as chart'; }
    });
    draw(plot);
    var ro = new ResizeObserver(function () { if (!plot.classList.contains('hidden') && plot.isConnected) draw(plot); });
    ro.observe(container);
  }

  C.line = function (container, o) {
    var pts = o.points;
    var cur = o.cur && o.cur !== 'USD' ? o.cur : null;
    var money = function (v) { return cur ? CF.fmtCur(v, cur) : CF.money(v); };
    var compact = function (v) { if (!cur) return C.compact(v); var sym = CF.fmtCur(0, cur, { whole: true }).replace(/[\d\s.,]/g, ''); return C.compact(v).replace('$', sym); };
    withTable(container, { legend: [], controls: o.controls, table: { columns: ['Date', o.valueLabel || 'Value'], rows: pts.map(function (p) { return [CF.date(p.x), money(p.y)]; }) } }, function (host) {
      var f = frame(host, { height: o.height || 220, label: o.label });
      if (!pts.length) { txt(f.svg, f.w / 2, f.h / 2, 'No data for this range', { anchor: 'middle' }); return; }
      var m = { l: 52, r: 12, t: 10, b: 26 };
      var xs = pts.map(function (p) { return +p.x; }), ys = pts.map(function (p) { return p.y; });
      var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
      var yt = ticks(Math.min(0, Math.min.apply(null, ys)), Math.max.apply(null, ys), 4);
      var y0 = yt[0], y1 = yt[yt.length - 1];
      var X = function (v) { return m.l + (x1 === x0 ? 0 : (v - x0) / (x1 - x0)) * (f.w - m.l - m.r); };
      var Y = function (v) { return m.t + (1 - (v - y0) / (y1 - y0 || 1)) * (f.h - m.t - m.b); };
      yt.forEach(function (v) { el('line', { x1: m.l, x2: f.w - m.r, y1: Y(v), y2: Y(v), stroke: INK.grid, 'stroke-width': 1 }, f.svg); txt(f.svg, m.l - 8, Y(v), compact(v), { anchor: 'end', baseline: 'middle' }); });
      var months = []; var d = new Date(x0); d.setUTCDate(1); d.setUTCHours(0, 0, 0, 0);
      while (+d <= x1) { if (+d >= x0) months.push(new Date(d)); d.setUTCMonth(d.getUTCMonth() + 1); }
      var every = Math.max(1, Math.ceil(months.length / Math.max(2, Math.floor((f.w - m.l) / 70))));
      months.forEach(function (mo, i) { if (i % every) return; txt(f.svg, X(+mo), f.h - 8, mo.toLocaleDateString('en-US', { month: 'short', year: months.length > 13 ? '2-digit' : undefined, timeZone: 'UTC' }), { anchor: 'middle' }); });
      var color = o.color || C.COLORS.series1;
      var dpath = pts.map(function (p, i) { return (i ? 'L' : 'M') + X(+p.x).toFixed(1) + ',' + Y(p.y).toFixed(1); }).join('');
      el('path', { d: dpath + 'L' + X(+pts[pts.length - 1].x) + ',' + Y(y0) + 'L' + X(+pts[0].x) + ',' + Y(y0) + 'Z', fill: color, 'fill-opacity': 0.1 }, f.svg);
      el('path', { d: dpath, fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, f.svg);
      var last = pts[pts.length - 1];
      el('circle', { cx: X(+last.x), cy: Y(last.y), r: 4, fill: color, stroke: INK.surface, 'stroke-width': 2 }, f.svg);
      var hair = el('line', { y1: m.t, y2: f.h - m.b, stroke: INK.axis, 'stroke-width': 1, visibility: 'hidden' }, f.svg);
      var dot = el('circle', { r: 4, fill: color, stroke: INK.surface, 'stroke-width': 2, visibility: 'hidden' }, f.svg);
      var hit = el('rect', { x: m.l, y: 0, width: f.w - m.l - m.r, height: f.h, fill: 'transparent', tabindex: 0 }, f.svg);
      function at(px) {
        var best = 0, bd = Infinity;
        pts.forEach(function (p, i) { var dd = Math.abs(X(+p.x) - px); if (dd < bd) { bd = dd; best = i; } });
        var p = pts[best];
        hair.setAttribute('x1', X(+p.x)); hair.setAttribute('x2', X(+p.x)); hair.setAttribute('visibility', 'visible');
        dot.setAttribute('cx', X(+p.x)); dot.setAttribute('cy', Y(p.y)); dot.setAttribute('visibility', 'visible');
        f.tip.show(X(+p.x), Y(p.y), CF.date(p.x.toISOString ? p.x.toISOString() : p.x), [{ color: color, value: money(p.y), label: o.valueLabel || '' }]);
        return best;
      }
      var cur = pts.length - 1;
      hit.addEventListener('pointermove', function (e) { var r = f.svg.getBoundingClientRect(); cur = at(e.clientX - r.left); });
      hit.addEventListener('pointerleave', function () { hair.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); f.tip.hide(); });
      hit.addEventListener('focus', function () { at(X(+pts[cur].x)); });
      hit.addEventListener('blur', function () { hair.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); f.tip.hide(); });
      hit.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') { cur = Math.max(0, cur - 1); at(X(+pts[cur].x)); } if (e.key === 'ArrowRight') { cur = Math.min(pts.length - 1, cur + 1); at(X(+pts[cur].x)); } });
    });
  };

  C.columns = function (container, o) {
    var cats = o.categories, series = o.series;
    withTable(container, { legend: series.map(function (s) { return { label: s.name, color: s.color }; }), controls: o.controls, table: { columns: [o.categoryLabel || 'Month'].concat(series.map(function (s) { return s.name; })), rows: cats.map(function (c, i) { return [c].concat(series.map(function (s) { return CF.money(s.values[i]); })); }) } }, function (host) {
      var f = frame(host, { height: o.height || 220, label: o.label });
      var m = { l: 52, r: 8, t: 10, b: 26 };
      var all = []; series.forEach(function (s) { all = all.concat(s.values); });
      var yt = ticks(Math.min(0, Math.min.apply(null, all)), Math.max(0, Math.max.apply(null, all)), 4);
      var y0 = yt[0], y1 = yt[yt.length - 1];
      var Y = function (v) { return m.t + (1 - (v - y0) / (y1 - y0 || 1)) * (f.h - m.t - m.b); };
      yt.forEach(function (v) { el('line', { x1: m.l, x2: f.w - m.r, y1: Y(v), y2: Y(v), stroke: v === 0 ? INK.axis : INK.grid, 'stroke-width': 1 }, f.svg); txt(f.svg, m.l - 8, Y(v), C.compact(v), { anchor: 'end', baseline: 'middle' }); });
      var band = (f.w - m.l - m.r) / cats.length;
      var bw = Math.min(24, Math.max(4, (band * 0.7 - 2 * (series.length - 1)) / series.length));
      var groupW = bw * series.length + 2 * (series.length - 1);
      cats.forEach(function (c, ci) {
        var gx = m.l + ci * band + (band - groupW) / 2;
        txt(f.svg, m.l + ci * band + band / 2, f.h - 8, c, { anchor: 'middle' });
        series.forEach(function (s, si) {
          var v = s.values[ci] || 0; if (!v) return;
          var x = gx + si * (bw + 2), up = v > 0;
          var top = up ? Y(v) : Y(0), hgt = Math.abs(Y(v) - Y(0));
          var p = el('path', { d: roundedBar(x, top, bw, hgt, up, 4), fill: s.color }, f.svg);
          var hit = el('rect', { x: x - 2, y: Math.min(Y(v), Y(0)) - 6, width: bw + 4, height: Math.max(hgt, 4) + 12, fill: 'transparent', tabindex: 0, 'aria-label': c + ' ' + s.name + ' ' + CF.money(v) }, f.svg);
          function show() { p.setAttribute('fill-opacity', 0.8); f.tip.show(x + bw / 2, Math.min(Y(v), Y(0)), c, series.map(function (ss) { return { color: ss.color, value: CF.money(ss.values[ci] || 0), label: ss.name }; })); }
          function hide() { p.removeAttribute('fill-opacity'); f.tip.hide(); }
          hit.addEventListener('pointerenter', show); hit.addEventListener('pointerleave', hide); hit.addEventListener('focus', show); hit.addEventListener('blur', hide);
        });
      });
    });
  };

  C.diverging = function (container, o) {
    var rows = o.rows;
    withTable(container, { legend: [{ label: 'Unrealized gain', color: C.COLORS.gain }, { label: 'Unrealized loss', color: C.COLORS.loss }], controls: o.controls, table: { columns: ['Asset', 'Unrealized gain or loss'], rows: rows.map(function (r) { return [r.label, CF.money(r.value)]; }) } }, function (host) {
      var rowH = 28, f = frame(host, { height: rows.length * rowH + 30, label: o.label });
      var labelW = 64, valW = 74;
      var maxAbs = Math.max.apply(null, rows.map(function (r) { return Math.abs(r.value); }).concat([1]));
      var plotL = labelW + valW, plotR = f.w - valW, mid = (plotL + plotR) / 2, half = (plotR - plotL) / 2;
      el('line', { x1: mid, x2: mid, y1: 4, y2: rows.length * rowH + 4, stroke: INK.axis, 'stroke-width': 1 }, f.svg);
      rows.forEach(function (r, i) {
        var y = 4 + i * rowH, h = 16, by = y + (rowH - h) / 2;
        txt(f.svg, 0, y + rowH / 2, r.label, { baseline: 'middle', fill: INK.primary, size: 12, weight: 500 });
        var w = Math.abs(r.value) / maxAbs * half, right = r.value >= 0;
        var color = right ? C.COLORS.gain : C.COLORS.loss;
        if (w > 0.5) el('path', { d: right ? hbar(mid + 1, by, w, h, true, 4) : hbar(mid - 1 - w, by, w, h, false, 4), fill: color }, f.svg);
        txt(f.svg, right ? mid + w + 8 : mid - w - 8, y + rowH / 2, CF.money(r.value, { whole: true }), { anchor: right ? 'start' : 'end', baseline: 'middle', fill: INK.secondary });
        var hit = el('rect', { x: plotL - valW, y: y, width: f.w - plotL + valW, height: rowH, fill: 'transparent', tabindex: 0, 'aria-label': r.label + ' ' + CF.money(r.value) }, f.svg);
        function show() { f.tip.show(right ? mid + w : mid - w, by, r.label, [{ color: color, value: CF.money(r.value), label: right ? 'unrealized gain' : 'unrealized loss' }].concat(r.extra || [])); }
        hit.addEventListener('pointerenter', show); hit.addEventListener('pointerleave', function () { f.tip.hide(); }); hit.addEventListener('focus', show); hit.addEventListener('blur', function () { f.tip.hide(); });
      });
      txt(f.svg, mid, rows.length * rowH + 22, '$0', { anchor: 'middle' });
    });
  };

  C.accountValueSeries = function (accountId, rangeKey) {
    var txs = CF.tax.effective().filter(function (t) { return t.accountId === accountId; });
    if (!txs.length) return [];
    var now = Date.parse(CF.NOW);
    var start = Date.parse(txs[0].date);
    var from = { '1M': now - 31 * 864e5, '6M': now - 183 * 864e5, '1Y': now - 366 * 864e5 }[rangeKey] || start;
    from = Math.max(from, start);
    var step = Math.max(864e5, Math.round((now - from) / 90));
    var qty = {}, i = 0, out = [];
    for (var t = from; t <= now + 1; t += step) {
      while (i < txs.length && Date.parse(txs[i].date) <= t) { var x = txs[i]; qty[x.asset] = (qty[x.asset] || 0) + (x.direction === 'IN' ? x.amount : -x.amount); i++; }
      var iso = new Date(t).toISOString(), v = 0;
      Object.keys(qty).forEach(function (a) { if (qty[a] > 1e-9) v += qty[a] * CF.tax.price(a, iso); });
      out.push({ x: new Date(t), y: Math.round(v * 100) / 100 });
    }
    return out;
  };
})();
