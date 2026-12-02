(function () {
  var SIZES = [10, 25, 50, 100];
  var state = {};
  function size() { var s = CF.db && CF.db.ui && CF.db.ui.pageSize; return SIZES.indexOf(s) >= 0 ? s : 10; }
  function btn(label, p, o) {
    o = o || {};
    return '<button type="button" data-pgo="' + p + '"' + (o.disabled ? ' disabled' : '') + ' class="h-8 min-w-[32px] px-2.5 rounded border text-[13px] num ' + (o.on ? 'border-slate-950 bg-slate-950 text-white' : 'border-line bg-white text-slate-700 hover:border-slate-400') + (o.disabled ? ' opacity-40 cursor-default' : '') + '"' + (o.on ? ' aria-current="page"' : '') + '>' + label + '</button>';
  }
  CF.paginateTables = function (root) {
    if (!document.getElementById('app-side')) return;
    var path = location.hash.split('?')[0], query = location.hash.split('?')[1] || '';
    root.querySelectorAll('main [data-cftable]:not([data-nopage])').forEach(function (wrap, idx) {
      var tbody = wrap.querySelector('tbody'); if (!tbody) return;
      var rows = [].slice.call(tbody.children).filter(function (tr) { return tr.tagName === 'TR' && (tr.children.length > 1 || !tr.querySelector('td[colspan]')); });
      var per = size();
      var inPanel = !/\bborder\b/.test(wrap.className);
      if (!rows.length || (inPanel && rows.length <= per)) { rows.forEach(function (tr) { tr.style.display = ''; }); var ex = wrap.nextElementSibling; if (ex && ex.hasAttribute('data-pager')) ex.remove(); return; }
      var key = path + '#' + idx, st = state[key];
      if (!st || st.query !== query || st.total !== rows.length && st.page > Math.ceil(rows.length / per)) st = state[key] = { page: 1, query: query, total: rows.length };
      st.total = rows.length;
      var pages = Math.ceil(rows.length / per);
      if (st.page > pages) st.page = pages;
      rows.forEach(function (tr, i) { tr.style.display = i >= (st.page - 1) * per && i < st.page * per ? '' : 'none'; });
      var nums = []; for (var i = Math.max(1, st.page - 2); i <= Math.min(pages, st.page + 2); i++) nums.push(i);
      var flush = !/\bborder\b/.test(wrap.className);
      var bar = document.createElement('div');
      bar.setAttribute('data-pager', '');
      bar.className = 'flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13px] text-mute ' + (flush ? 'px-4 py-3 border-t border-line' : 'mt-3');
      bar.innerHTML = '<div class="flex items-center gap-3"><label class="flex items-center gap-2"><span>Rows per page</span><select data-pgsize class="cf-input" style="width:auto;height:32px;padding:0 .5rem;font-size:13px">' + SIZES.map(function (n) { return '<option value="' + n + '"' + (n === per ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label><span class="num">' + CF.int((st.page - 1) * per + 1) + '–' + CF.int(Math.min(st.page * per, rows.length)) + ' of ' + CF.int(rows.length) + '</span></div>' +
        '<div class="flex items-center gap-1" role="navigation" aria-label="Pages">' + btn('Previous', st.page - 1, { disabled: st.page <= 1 }) +
        (nums[0] > 1 ? btn('1', 1) + (nums[0] > 2 ? '<span class="px-1">…</span>' : '') : '') +
        nums.map(function (n) { return btn(String(n), n, { on: n === st.page }); }).join('') +
        (nums[nums.length - 1] < pages ? (nums[nums.length - 1] < pages - 1 ? '<span class="px-1">…</span>' : '') + btn(String(pages), pages) : '') +
        btn('Next', st.page + 1, { disabled: st.page >= pages }) + '</div>';
      var old = wrap.nextElementSibling; if (old && old.hasAttribute('data-pager')) old.remove();
      wrap.parentNode.insertBefore(bar, wrap.nextSibling);
      function redraw() { CF.paginateTables(root); var top = wrap.getBoundingClientRect().top; if (top < 70) window.scrollBy(0, top - 90); }
      bar.querySelectorAll('[data-pgo]').forEach(function (b) { b.addEventListener('click', function () { if (b.disabled) return; st.page = Number(b.getAttribute('data-pgo')); redraw(); }); });
      bar.querySelector('[data-pgsize]').addEventListener('change', function (e) { CF.db.ui.pageSize = Number(e.target.value); CF.save(); Object.keys(state).forEach(function (k) { state[k].page = 1; }); CF.paginateTables(root); });
    });
  };
})();
