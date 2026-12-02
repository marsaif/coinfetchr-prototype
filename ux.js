(function () {
  if (!document.getElementById('cf-ux-style')) { var st = document.createElement('style'); st.id = 'cf-ux-style'; st.textContent = '.cf-noscroll{scrollbar-width:none;-ms-overflow-style:none}.cf-noscroll::-webkit-scrollbar{display:none}'; document.head.appendChild(st); }
  CF.toastUndo = function (msg, undo) {
    var el = document.createElement('div');
    el.className = 'flex items-center gap-4 bg-slate-950 text-white text-[14px] pl-4 pr-2 py-2 rounded shadow-lg max-w-sm';
    el.innerHTML = '<span class="flex items-center gap-2"><svg class="w-4 h-4 text-emerald-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/></svg>' + CF.esc(msg) + '</span><button type="button" class="px-2.5 py-1 rounded font-semibold text-emerald-300 hover:bg-white/10">Undo</button>';
    document.getElementById('cf-toasts').appendChild(el);
    var t = setTimeout(function () { el.remove(); }, 7000);
    el.querySelector('button').addEventListener('click', function () { clearTimeout(t); el.remove(); undo(); });
  };
  var dialog = CF.modal;
  CF.dialog = dialog;
  CF.confirm = function (title, text, label, onYes, danger) {
    var m = dialog({ title: title, body: '<p class="text-[13px] text-slate-700">' + text + '</p>', confirmLabel: label || 'Confirm', danger: danger, onConfirm: function () { onYes(); } });
    var box = m.el && m.el.querySelector('[role=dialog]');
    if (box) { box.classList.remove('max-w-lg'); box.style.maxWidth = '400px'; }
    return m;
  };
  CF.popover = function (anchor, html, mount) {
    document.querySelectorAll('[data-cf-popover]').forEach(function (p) { p.remove(); });
    var r = anchor.getBoundingClientRect();
    var el = document.createElement('div');
    el.setAttribute('data-cf-popover', '');
    el.className = 'fixed z-[70] min-w-[240px] max-w-[360px] bg-white border border-line rounded shadow-lg text-[13px]';
    el.innerHTML = html;
    document.body.appendChild(el);
    var w = el.offsetWidth, h = el.offsetHeight;
    var top = r.bottom + 6; if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6);
    el.style.top = top + 'px';
    el.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left)) + 'px';
    function close() { el.remove(); document.removeEventListener('mousedown', off, true); document.removeEventListener('keydown', onKey, true); window.removeEventListener('hashchange', close); }
    function off(e) { if (!el.contains(e.target) && !anchor.contains(e.target)) close(); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    setTimeout(function () { document.addEventListener('mousedown', off, true); document.addEventListener('keydown', onKey, true); window.addEventListener('hashchange', close); }, 0);
    if (mount) mount(el, close);
    return { el: el, close: close };
  };
  CF.modal = function (o) {
    if (o.dialog || o.title === 'Search') return dialog(o);
    var footer = o.actions === false ? '' : (o.actions || (CF.ui.btn('Cancel', { data: 'data-close' }) + CF.ui.btn(o.confirmLabel || 'Save', { kind: o.danger ? 'danger' : 'primary', data: 'data-confirm' })));
    var d = CF.drawer({
      title: o.title, subtitle: o.subtitle, body: o.body, footer: footer, wide: o.wide,
      mount: function (box, close) {
        box.addEventListener('click', function (e) {
          if (e.target.closest('[data-confirm]')) { var r = o.onConfirm ? o.onConfirm(box) : true; if (r !== false) close(); }
        });
        if (o.mount) o.mount(box, close);
      }
    });
    return { el: d.el, close: d.close };
  };
  CF.snapshot = function () { return JSON.stringify({ r: CF.db.resolutions, t: CF.db.transactions, a: CF.db.accounts, ac: CF.db.activity, lo: CF.db.lotOverrides, k: CF.db.knownAddresses }); };
  CF.restore = function (s) { var o = JSON.parse(s); CF.db.resolutions = o.r; CF.db.transactions = o.t; CF.db.accounts = o.a; CF.db.activity = o.ac; CF.db.lotOverrides = o.lo; if (o.k) CF.db.knownAddresses = o.k; CF.save(); CF.render(); CF.toast('Change undone'); };
  CF.withUndo = function (msg, fn) { var s = CF.snapshot(); fn(); CF.save(); CF.render(); CF.toastUndo(msg, function () { CF.restore(s); }); };

  CF.GLOSSARY = {
    'short-term': ['Short-term', 'Crypto held for one year or less before selling. Taxed at the same rate as regular income.'],
    'long-term': ['Long-term', 'Crypto held for more than one year before selling. Taxed at lower rates (0%, 15% or 20% in the US).'],
    'cost-basis': ['Cost basis', 'What was originally paid for the crypto, including fees. Gain = what it sold for minus this.'],
    'capital-gain': ['Capital gain', 'The profit from selling crypto for more than it cost. A capital loss is the opposite and can reduce taxes.'],
    'income': ['Ordinary income', 'Crypto received as a reward, airdrop or interest. Taxed like wages, at its value on the day it was received.'],
    '1099-da': ['Form 1099-DA', 'A tax form US brokers like Coinbase and Kraken send to you and the IRS listing your crypto sales, starting with 2025.'],
    'fifo': ['First in, first out (FIFO)', 'When you sell, the oldest coins you bought are counted as sold first. The IRS default.'],
    '8949': ['Form 8949', 'The IRS form that lists every sale: what was sold, when, for how much and what it cost.'],
    'schedule-d': ['Schedule D', 'The IRS form that totals the gains and losses from Form 8949.'],
    'spam': ['Spam transaction', 'Unsolicited tokens or dust sent to a wallet, often scams. Marked as spam, they are hidden and left out of all tax calculations.'],
    'per-wallet': ['Tracked per wallet', 'Since 2025 the IRS expects cost to be tracked separately for each wallet or exchange account, not pooled together.']
  };
  CF.explain = function (key, text) { return '<span data-explain="' + key + '" tabindex="0" role="button" class="cursor-help border-b border-dotted border-slate-400">' + (text || CF.GLOSSARY[key][0]) + '</span>'; };

  document.addEventListener('click', function (e) {
    document.querySelectorAll('[data-cf-pop]').forEach(function (p) { p.remove(); });
    var t = e.target.closest('[data-explain]');
    if (t) {
      e.preventDefault(); e.stopPropagation();
      var g = CF.GLOSSARY[t.getAttribute('data-explain')]; if (!g) return;
      var r = t.getBoundingClientRect();
      var pop = document.createElement('div');
      pop.setAttribute('data-cf-pop', '');
      pop.className = 'fixed z-[95] w-[300px] bg-slate-950 text-white rounded shadow-xl px-4 py-3 text-[13px] leading-relaxed';
      pop.innerHTML = '<p class="font-semibold mb-1">' + g[0] + '</p><p class="text-white/80">' + g[1] + '</p>';
      document.body.appendChild(pop);
      var left = Math.min(window.innerWidth - 312, Math.max(12, r.left - 20));
      var top = r.bottom + 8; if (top + pop.offsetHeight > window.innerHeight - 12) top = r.top - pop.offsetHeight - 8;
      pop.style.left = left + 'px'; pop.style.top = top + 'px';
      return;
    }
    var h = e.target.closest('a[title="Help"], [data-help]');
    if (h) {
      e.preventDefault(); e.stopPropagation();
      CF.drawer({
        eyebrow: 'Help', title: 'How CoinFetchr works',
        body: '<ol class="space-y-5">' + [
          ['Connect accounts', 'Exchanges and wallets sync with read-only access. Nothing can be moved or traded.'],
          ['Answer what we flag', 'Review lists anything unclear, biggest amounts first. Press Start and answer one question at a time.'],
          ['Check transactions', 'In Transactions you can edit any transaction, change its category, mark spam or delete it. Every change can be undone.'],
          ['Download and file', 'Reports has the filled-in IRS forms and an accountant package. Broker 1099-DA forms are checked automatically.']
        ].map(function (s, i) { return '<li class="flex gap-4"><span class="w-7 h-7 shrink-0 rounded-full bg-slate-100 text-slate-700 text-[13px] font-semibold flex items-center justify-center">' + (i + 1) + '</span><div><p class="font-semibold text-slate-950">' + s[0] + '</p><p class="text-mute mt-0.5">' + s[1] + '</p></div></li>'; }).join('') + '</ol>' +
          '<div class="mt-8"><p class="font-semibold text-slate-950 mb-2">Common terms</p><dl class="divide-y divide-line border-y border-line">' + Object.keys(CF.GLOSSARY).map(function (k) { var g = CF.GLOSSARY[k]; return '<div class="py-3"><dt class="font-medium text-slate-950">' + g[0] + '</dt><dd class="text-[14px] text-mute mt-0.5">' + g[1] + '</dd></div>'; }).join('') + '</dl></div>' +
          '<div class="mt-8"><p class="font-semibold text-slate-950 mb-2">Keyboard shortcuts</p><p class="text-[14px] text-mute">Ctrl K or / to search anything.</p></div>',
        footer: CF.ui.btn('Help center', { href: '#/faq' }) + CF.ui.btn('Contact support', { kind: 'primary', href: '#/contact-us' })
      });
    }
  }, true);
})();
