(function () {
  var ui = CF.ui;
  var esc = CF.esc;
  var OPTS = function (title) { return { layout: 'app', auth: true, admin: true, group: 'Admin', title: title }; };
  var DOTS = '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';
  var NOW = Date.parse(CF.NOW);
  function iso(daysAgo) { return new Date(NOW - daysAgo * 86400000).toISOString(); }
  function plural(n, w) { return CF.int(n) + ' ' + w + (n === 1 ? '' : 's'); }
  function two(main, sub, cls) { return '<span class="block whitespace-nowrap ' + (cls || 'text-slate-950') + '">' + main + '</span>' + (sub ? '<span class="block text-[12px] text-mute whitespace-nowrap">' + sub + '</span>' : ''); }
  function dots(attr, id) { return '<button type="button" ' + attr + '="' + esc(id) + '" class="inline-flex items-center justify-center w-7 h-7 rounded text-slate-500 hover:bg-slate-100 hover:text-slate-950" aria-label="Actions">' + DOTS + '</button>'; }
  function block(title, meta, action, inner) { return '<section class="bg-white border border-line rounded overflow-hidden"><div class="flex items-center justify-between gap-3 px-4 h-12 border-b border-line"><div class="flex items-baseline gap-2 min-w-0"><h2 class="text-[14px] font-semibold text-slate-950 whitespace-nowrap">' + title + '</h2>' + (meta ? '<span class="text-[12px] text-mute truncate">' + meta + '</span>' : '') + '</div>' + (action || '') + '</div>' + inner + '</section>'; }
  function flush(t) { return t.replace('bg-white border border-line rounded overflow-x-auto', 'overflow-x-auto'); }
  function toggle(on, attrs) { return '<label class="relative inline-flex items-center cursor-pointer shrink-0"><input type="checkbox" class="sr-only peer"' + (on ? ' checked' : '') + ' ' + (attrs || '') + '><span class="w-9 h-5 rounded-full bg-slate-300 peer-checked:bg-slate-950 transition-colors"></span><span class="absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4"></span></label>'; }
  function planOf(id) { return CF.db.plans.find(function (p) { return p.id === id; }) || { name: id, price: 0, limit: 0 }; }
  function meEmail() { var m = CF.me(); return m ? m.email : 'admin'; }
  function meName() { var m = CF.me(); return m ? m.firstName + ' ' + m.lastName : 'Admin'; }
  function log(action, target) { if (CF.adminData) CF.adminData().audit.unshift({ id: 'au' + Date.now() + Math.floor(Math.random() * 999), at: new Date().toISOString(), actor: meEmail(), role: 'Admin', action: action, target: target, ip: '203.0.113.24' }); CF.save(); }
  function rs(seed) { var s = seed; return function () { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }

  var REASONS = {
    PRICE: { label: 'Too expensive', short: 'Price' },
    SEASONAL: { label: 'I only need it at tax time', short: 'Only at tax time' },
    MISSING: { label: 'An exchange or wallet I use isn’t supported', short: 'Missing integration' },
    WRONG: { label: 'The numbers didn’t look right', short: 'Numbers looked wrong' },
    HARD: { label: 'It was too hard to use', short: 'Hard to use' },
    SWITCH: { label: 'I’m switching to another tool or an accountant', short: 'Switching' },
    OTHER: { label: 'Something else', short: 'Other' }
  };
  var ORDER = ['SEASONAL', 'PRICE', 'MISSING', 'WRONG', 'HARD', 'SWITCH', 'OTHER'];
  var OUTCOME = { CANCELED: ['Canceled', 'muted'], SAVED: ['Saved', 'good'], PENDING: ['Offer sent', 'info'], WON_BACK: ['Won back', 'good'] };

  function store() {
    if (!CF.db.churn) {
      var r = rs(4242), names = [['Jordan Blake', 'BASIC'], ['Mia Torres', 'STANDARD'], ['Ethan Wu', 'PROFESSIONAL'], ['Ava Patel', 'BASIC'], ['Noah Fischer', 'STANDARD'], ['Chloe Martin', 'BASIC'], ['Liam O’Brien', 'ADVANCED'], ['Zoe Adams', 'STANDARD'], ['Lucas Silva', 'BASIC'], ['Emma Rossi', 'PROFESSIONAL'], ['Ben Carter', 'STANDARD'], ['Isla Novak', 'BASIC'], ['Sam Reed', 'STANDARD'], ['Nora Hughes', 'BASIC'], ['Owen Price', 'PROFESSIONAL'], ['Ruby Clarke', 'STANDARD'], ['Leo Grant', 'BASIC'], ['Ivy Brooks', 'ADVANCED'], ['Max Turner', 'STANDARD'], ['Ella Ward', 'BASIC'], ['Finn Shaw', 'STANDARD'], ['Lily Evans', 'BASIC'], ['Jack Moss', 'PROFESSIONAL'], ['Aria Bell', 'STANDARD'], ['Theo Lane', 'BASIC'], ['Maya Cruz', 'STANDARD'], ['Kai Young', 'BASIC'], ['Rose Hall', 'STANDARD']];
      var weights = [['SEASONAL', 8], ['PRICE', 7], ['MISSING', 4], ['WRONG', 3], ['HARD', 2], ['SWITCH', 3], ['OTHER', 1]];
      var COMMENTS = { SEASONAL: ['Filed already, will come back in February.', 'Only need this once a year.', ''], PRICE: ['Too much for 200 transactions.', 'Koinly is cheaper for me.', ''], MISSING: ['Need Hyperliquid support.', 'My Solana DEX trades are missing.', 'Coinbase One staking rewards not imported.'], WRONG: ['ETH gain was double what I expected.', 'Did not match my 1099-DA.', ''], HARD: ['Could not figure out how to fix missing cost basis.', ''], SWITCH: ['My CPA uses another tool.', 'Moving to TurboTax import.'], OTHER: ['Stopped trading crypto.'] };
      var recs = names.map(function (n, i) {
        var x = r() * 28, acc = 0, reason = 'OTHER';
        for (var k = 0; k < weights.length; k++) { acc += weights[k][1]; if (x < acc) { reason = weights[k][0]; break; } }
        var offer = ['PRICE', 'SEASONAL', 'MISSING', 'WRONG', 'HARD'].indexOf(reason) >= 0;
        var saved = offer && r() < (reason === 'SEASONAL' ? 0.55 : reason === 'PRICE' ? 0.4 : 0.3);
        var cm = COMMENTS[reason]; var e = n[0].toLowerCase().replace(/[^a-z ]/g, '').replace(' ', '.') + '@example.com';
        return { id: 'ch' + (100 + i), at: iso(Math.floor(r() * 88) + 1), name: n[0], email: e, plan: n[1], reason: reason, comment: cm[Math.floor(r() * cm.length)], offerShown: offer, outcome: saved ? 'SAVED' : 'CANCELED', winback: null };
      }).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
      CF.db.churn = {
        records: recs,
        offers: {
          PRICE: { on: true, kind: 'DISCOUNT', pct: 30, text: 'Stay and get 30% off your next renewal.' },
          SEASONAL: { on: true, kind: 'PAUSE', text: 'Pause instead: no charge until January 15, your data stays, and everything is ready when tax season starts.' },
          MISSING: { on: true, kind: 'IMPORT', text: 'Tell us which one. We will import it for you from a CSV and add a free month.' },
          WRONG: { on: true, kind: 'CALL', text: 'Book a free 20-minute review with a tax specialist. Most mismatches are one missing transaction.' },
          HARD: { on: true, kind: 'CALL', text: 'Book a free 20-minute setup call and we will finish it with you.' }
        }
      };
      CF.save();
    }
    return CF.db.churn;
  }
  CF.churn = store;

  /* ---------- user side: exit survey ---------- */
  CF.exitSurvey = function (sub, plan) {
    var S = store(), reason = null, comment = '', step = 1;
    function commit(outcome, extra) {
      var me = CF.me();
      S.records.unshift(Object.assign({ id: 'ch' + Date.now(), at: new Date().toISOString(), name: me.firstName + ' ' + me.lastName, email: me.email, plan: plan.id, reason: reason || 'OTHER', comment: comment, offerShown: !!(S.offers[reason] && S.offers[reason].on), outcome: outcome, winback: null }, extra || {}));
      CF.save();
    }
    CF.drawer({
      eyebrow: plan.name + ' plan', title: 'Cancel subscription',
      body: '<div data-xs></div>',
      footer: '<div data-xf class="flex flex-wrap justify-end gap-2 w-full"></div>',
      mount: function (box, close) {
        var bodyEl = box.querySelector('[data-xs]'), foot = box.querySelector('[data-xf]');
        function paint() {
          var offer = S.offers[reason];
          if (step === 1) {
            bodyEl.innerHTML = '<p class="text-[14px] text-slate-700">Sorry to see you go. What is the main reason? Your answer goes straight to the team that builds CoinFetchr.</p><div class="mt-4 space-y-2">' + ORDER.map(function (k) { return '<label class="flex items-center gap-3 rounded border border-line px-3 py-2.5 cursor-pointer hover:border-slate-400 has-[:checked]:border-slate-950 has-[:checked]:bg-wash"><input type="radio" name="xr" value="' + k + '" class="accent-slate-900"' + (reason === k ? ' checked' : '') + '><span class="text-[14px] text-slate-950">' + REASONS[k].label + '</span></label>'; }).join('') + '</div><div class="mt-4">' + ui.field('Anything we could have done better?', '<textarea name="xc" rows="3" class="cf-input" placeholder="Optional">' + esc(comment) + '</textarea>') + '</div><p data-xerr class="hidden mt-2 text-[13px] text-red-700"></p>';
            foot.innerHTML = ui.btn('Keep subscription', { data: 'data-close' }) + ui.btn('Continue', { kind: 'primary', data: 'data-xnext' });
            bodyEl.querySelectorAll('[name=xr]').forEach(function (r) { r.addEventListener('change', function () { reason = r.value; }); });
            foot.querySelector('[data-xnext]').addEventListener('click', function () { comment = bodyEl.querySelector('[name=xc]').value.trim(); if (!reason) { var e = bodyEl.querySelector('[data-xerr]'); e.textContent = 'Choose the reason that fits best.'; e.classList.remove('hidden'); return; } step = offer && offer.on ? 2 : 3; if (S.offers[reason] && S.offers[reason].on) step = 2; paint(); });
          } else if (step === 2) {
            var o = S.offers[reason], title = { DISCOUNT: o.pct + '% off your next year', PAUSE: 'Pause until tax season', IMPORT: 'We will add it for you', CALL: 'Let us help, free' }[o.kind];
            var accept = { DISCOUNT: 'Apply ' + o.pct + '% off', PAUSE: 'Pause my plan', IMPORT: 'Tell us which one', CALL: 'Book a call' }[o.kind];
            var extra = o.kind === 'IMPORT' ? '<div class="mt-4">' + ui.field('Which exchange or wallet?', '<input name="xmiss" class="cf-input" placeholder="e.g. Hyperliquid">') + '</div>' : '';
            var price = o.kind === 'DISCOUNT' ? '<p class="mt-3 text-[13px] text-slate-700">Next renewal on ' + CF.date(sub.renewsAt) + ': <span class="line-through text-mute">' + CF.money(plan.price) + '</span> <span class="font-semibold text-slate-950">' + CF.money(plan.price * (100 - o.pct) / 100) + '</span></p>' : '';
            bodyEl.innerHTML = '<div class="rounded border border-slate-950 p-4"><p class="text-[12px] font-semibold uppercase tracking-wider text-mute">Before you cancel</p><p class="mt-1 text-[18px] font-semibold text-slate-950">' + title + '</p><p class="mt-1 text-[14px] text-slate-700">' + esc(o.text) + '</p>' + price + extra + '<p data-xerr class="hidden mt-2 text-[13px] text-red-700"></p></div><p class="mt-4 text-[12px] text-mute">You can still cancel after this. Nothing changes until you choose.</p>';
            foot.innerHTML = '<button type="button" data-xback class="mr-auto text-[13px] font-medium text-mute hover:text-slate-950">Back</button>' + ui.btn('No thanks, cancel', { data: 'data-xskip' }) + ui.btn(accept, { kind: 'primary', data: 'data-xaccept' });
            foot.querySelector('[data-xback]').addEventListener('click', function () { step = 1; paint(); });
            foot.querySelector('[data-xskip]').addEventListener('click', function () { step = 3; paint(); });
            foot.querySelector('[data-xaccept]').addEventListener('click', function () {
              var msg;
              if (o.kind === 'DISCOUNT') { sub.discountNext = o.pct; msg = o.pct + '% off applied to your ' + CF.date(sub.renewsAt) + ' renewal'; }
              if (o.kind === 'PAUSE') { sub.pausedUntil = (Number(sub.renewsAt.slice(0, 4)) + (sub.renewsAt.slice(5, 7) > '01' ? 1 : 0)) + '-01-15'; msg = 'Paused. No charge until ' + CF.date(sub.pausedUntil + 'T12:00:00Z'); }
              if (o.kind === 'IMPORT') { var v = (bodyEl.querySelector('[name=xmiss]').value || '').trim(); if (!v) { var e = bodyEl.querySelector('[data-xerr]'); e.textContent = 'Tell us the exchange or wallet so we can add it.'; e.classList.remove('hidden'); return; } comment = (comment ? comment + ' · ' : '') + 'Missing: ' + v; sub.freeMonth = true; msg = 'Thanks. We will email you within 2 business days about ' + v; }
              if (o.kind === 'CALL') msg = 'We emailed you a link to pick a time';
              commit('SAVED', { offerKind: o.kind }); CF.db.activity.unshift({ at: new Date().toISOString(), who: CF.me().firstName + ' ' + CF.me().lastName, what: 'Kept subscription: ' + msg.toLowerCase() }); CF.save(); close(); CF.render(); CF.toast(msg);
            });
          } else {
            bodyEl.innerHTML = '<p class="text-[14px] text-slate-700">Here is what happens:</p><ul class="mt-3 space-y-2 text-[14px] text-slate-950">' + ['Your ' + plan.name + ' plan stays active until <strong>' + CF.date(sub.renewsAt) + '</strong>. You will not be charged again.', 'After that, your account moves to Free. Your transactions, reports and filed years stay.', 'You can reactivate any time with one click.'].map(function (x) { return '<li class="flex gap-2"><span class="text-mute">•</span><span>' + x + '</span></li>'; }).join('') + '</ul>';
            foot.innerHTML = '<button type="button" data-xback class="mr-auto text-[13px] font-medium text-mute hover:text-slate-950">Back</button>' + ui.btn('Keep subscription', { data: 'data-close' }) + ui.btn('Cancel subscription', { kind: 'danger', data: 'data-xconfirm' });
            foot.querySelector('[data-xback]').addEventListener('click', function () { step = S.offers[reason] && S.offers[reason].on ? 2 : 1; paint(); });
            foot.querySelector('[data-xconfirm]').addEventListener('click', function () { sub.cancelAtPeriodEnd = true; commit('CANCELED'); close(); CF.render(); CF.toast('Subscription will end on ' + CF.date(sub.renewsAt), 'warn'); });
          }
          foot.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', close); });
        }
        paint();
      }
    });
  };
  CF.billingExtras = function (sub) {
    var o = [];
    if (sub.pausedUntil && !sub.cancelAtPeriodEnd) o.push(ui.status('Paused until ' + CF.date(sub.pausedUntil + 'T12:00:00Z'), 'info'));
    if (sub.discountNext && !sub.cancelAtPeriodEnd) o.push(ui.status(sub.discountNext + '% off next renewal', 'good'));
    if (sub.freeMonth && !sub.cancelAtPeriodEnd) o.push(ui.status('1 free month added', 'good'));
    return o.length ? ' ' + o.join(' ') : '';
  };

  /* ---------- admin: cancellations ---------- */
  function winbackDrawer(rec, after) {
    var o = store().offers[rec.reason];
    var first = rec.name.split(' ')[0];
    var body = {
      PRICE: 'we would like you back, so here is 30% off your first year if you rejoin before January 31.',
      SEASONAL: 'tax season is coming. Your data is still here, and rejoining takes one click — everything picks up where you left off.',
      MISSING: 'you told us an exchange you use was missing. We have added more integrations since you left; reply with the name and we will check it for you.',
      WRONG: 'you mentioned the numbers did not look right. We would love to show you what happened — book a free 20-minute review and we will go through it together.',
      HARD: 'you said CoinFetchr was hard to use. We have made setup simpler since then, and we can walk you through it in 20 minutes, free.',
      SWITCH: 'if your accountant uses another tool, CoinFetchr can export a CPA package they can import. Happy to show you how.',
      OTHER: 'thanks again for trying CoinFetchr. If anything changes, your data is waiting for you.'
    }[rec.reason];
    CF.drawer({ eyebrow: esc(rec.email), title: 'Send win-back email', body: '<form class="space-y-4">' + ui.field('Subject', '<input name="subj" class="cf-input" value="' + esc(first + ', your CoinFetchr account is still here') + '">') + ui.field('Message', '<textarea name="msg" rows="8" class="cf-input">Hi ' + esc(first) + ',\n\nWhen you canceled, ' + body + '\n\n' + (o && o.kind === 'DISCOUNT' ? 'Use code COMEBACK30 at checkout.\n\n' : '') + 'Best,\n' + esc(meName()) + '\nCoinFetchr</textarea>', 'Written from their cancellation reason. Edit anything before sending.') + '<p data-err class="hidden text-[13px] text-red-700"></p></form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Send email', { kind: 'primary', data: 'data-ok' }),
      mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = CF.formData(box.querySelector('form')); if (!(d.subj || '').trim() || !(d.msg || '').trim()) { var e = box.querySelector('[data-err]'); e.textContent = 'Add a subject and a message.'; e.classList.remove('hidden'); return; } rec.winback = { at: new Date().toISOString(), by: meEmail() }; if (rec.outcome === 'CANCELED') rec.outcome = 'PENDING'; log('Sent win-back email', rec.email); close(); if (after) after(); CF.toast('Email sent to ' + rec.email); }); } });
  }

  CF.route('/admin/cancellations', function (p, q) {
    q = q || {};
    var S = store(), days = q.days === '30' ? 30 : q.days === '365' ? 365 : 90, cut = NOW - days * 86400000;
    var recs = S.records.filter(function (r) { return Date.parse(r.at) >= cut; });
    var reasonF = REASONS[q.reason] ? q.reason : '';
    var list = recs.filter(function (r) { return !reasonF || r.reason === reasonF; });
    var saved = recs.filter(function (r) { return r.outcome === 'SAVED' || r.outcome === 'WON_BACK'; });
    var offered = recs.filter(function (r) { return r.offerShown; });
    var savedRev = saved.reduce(function (s, r) { return s + planOf(r.plan).price; }, 0);
    var lostRev = recs.filter(function (r) { return r.outcome === 'CANCELED' || r.outcome === 'PENDING'; }).reduce(function (s, r) { return s + planOf(r.plan).price; }, 0);
    var figs = ui.figures([
      { label: 'Cancellation requests', value: CF.int(recs.length), sub: 'Last ' + days + ' days' },
      { label: 'Kept by an offer', value: CF.int(saved.length), sub: offered.length ? Math.round(saved.length / offered.length * 100) + '% of people shown an offer' : 'No offers shown' },
      { label: 'Revenue kept', value: CF.money(savedRev, { whole: true }), sub: 'per year' },
      { label: 'Revenue lost', value: CF.money(lostRev, { whole: true }), sub: 'per year', tone: lostRev ? 'loss' : null }
    ]);
    var counts = ORDER.map(function (k) { var rs0 = recs.filter(function (r) { return r.reason === k; }); return { k: k, n: rs0.length, saved: rs0.filter(function (r) { return r.outcome === 'SAVED' || r.outcome === 'WON_BACK'; }).length }; }).filter(function (c) { return c.n; }).sort(function (a, b) { return b.n - a.n; });
    var max = Math.max.apply(null, counts.map(function (c) { return c.n; }).concat([1]));
    var chart = '<ul class="px-4 py-3 space-y-1">' + counts.map(function (c) {
      var on = reasonF === c.k, pct = Math.round(c.n / recs.length * 100);
      return '<li><a href="#/admin/cancellations?days=' + days + (on ? '' : '&reason=' + c.k) + '" title="' + esc(REASONS[c.k].label) + ': ' + c.n + ' (' + pct + '%) · ' + c.saved + ' kept by an offer" class="grid grid-cols-[minmax(0,170px)_minmax(48px,1fr)_auto] items-center gap-3 rounded px-2 py-1.5 -mx-2 ' + (on ? 'bg-wash' : 'hover:bg-wash') + '"><span class="text-[13px] truncate ' + (on ? 'font-semibold text-slate-950' : 'text-slate-700') + '">' + REASONS[c.k].short + '</span><span class="h-2.5 rounded-full bg-slate-100 overflow-hidden"><span class="block h-full rounded-full ' + (on || !reasonF ? 'bg-slate-700' : 'bg-slate-300') + '" style="width:' + Math.max(3, c.n / max * 100) + '%"></span></span><span class="text-right text-[13px] num text-slate-950 whitespace-nowrap">' + c.n + ' <span class="text-mute">· ' + pct + '%</span></span></a></li>';
    }).join('') + '</ul><p class="px-4 pb-3 text-[12px] text-mute">' + (reasonF ? 'Showing ' + REASONS[reasonF].short.toLowerCase() + ' only · <a href="#/admin/cancellations?days=' + days + '" class="underline underline-offset-2">show all</a>' : 'Click a reason to filter the list below.') + '</p>';
    var offerRows = ['PRICE', 'SEASONAL', 'MISSING', 'WRONG', 'HARD'].map(function (k) { var shown = recs.filter(function (r) { return r.reason === k && r.offerShown; }); var kept = shown.filter(function (r) { return r.outcome === 'SAVED'; }); return { k: k, o: S.offers[k], shown: shown.length, kept: kept.length }; });
    var offersT = ui.table({ rowClick: false, minW: '760px', rows: offerRows, columns: [
      { label: 'When they choose', render: function (x) { return '<span class="text-slate-950">' + REASONS[x.k].short + '</span>'; } },
      { label: 'We offer', render: function (x) { return '<span class="block max-w-[340px] text-[13px] text-slate-700">' + esc(x.o.text) + '</span>'; } },
      { label: 'Shown', align: 'right', render: function (x) { return CF.int(x.shown); } },
      { label: 'Accepted', align: 'right', render: function (x) { return x.shown ? two(CF.int(x.kept), Math.round(x.kept / x.shown * 100) + '%') : '—'; } },
      { label: 'On', align: 'right', width: '70px', render: function (x) { return toggle(x.o.on, 'data-offeron="' + x.k + '"'); } },
      { label: '<span class="sr-only">Edit</span>', align: 'right', width: '64px', render: function (x) { return '<button type="button" data-offered="' + x.k + '" class="text-[13px] font-medium text-slate-700 hover:text-slate-950">Edit</button>'; } }] });
    var tbl = ui.table({ minW: '900px', rows: list, empty: 'No cancellations in this period.', rowAttrs: function (r) { return 'data-chrow="' + r.id + '"'; }, columns: [
      { label: 'Date', render: function (r) { return two(CF.date(r.at), CF.ago(r.at)); } },
      { label: 'Customer', render: function (r) { return two(esc(r.name), esc(r.email) + ' · ' + planOf(r.plan).name, 'font-medium text-slate-950'); } },
      { label: 'Reason', render: function (r) { return '<span class="block text-slate-950 whitespace-nowrap">' + REASONS[r.reason].short + '</span>' + (r.comment ? '<span class="block text-[12px] text-mute max-w-[300px] truncate" title="' + esc(r.comment) + '">“' + esc(r.comment) + '”</span>' : '<span class="block text-[12px] text-mute">No comment</span>'); } },
      { label: 'Outcome', render: function (r) { var o = OUTCOME[r.outcome]; return '<span class="block whitespace-nowrap">' + ui.status(o[0], o[1]) + '</span><span class="block text-[12px] text-mute whitespace-nowrap">' + (r.outcome === 'SAVED' ? 'Accepted the offer' : r.winback ? 'Win-back sent ' + CF.ago(r.winback.at) : r.offerShown ? 'Declined the offer' : 'No offer for this reason') + '</span>'; } },
      { label: '<span class="sr-only">Actions</span>', align: 'right', width: '48px', render: function (r) { return dots('data-ch', r.id); } }] });
    var periodTabs = ui.tabs([['30', 'Last 30 days'], ['90', 'Last 90 days'], ['365', 'Last 12 months']].map(function (t) { return { key: t[0], label: t[1], href: '#/admin/cancellations?days=' + t[0] + (reasonF ? '&reason=' + reasonF : '') }; }), String(days));
    return {
      html: ui.page({ title: 'Cancellations', subtitle: 'Why customers leave, and the offers that keep them', actions: ui.btn(CF.icon('download', 'w-4 h-4') + 'Export CSV', { data: 'data-chexp' }), tabs: periodTabs }) + figs +
        '<div class="mt-8 grid xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-6 items-start">' + block('Why people cancel', plural(recs.length, 'answer'), '', chart) + block('What to fix first', '', '', '<ul class="divide-y divide-line text-[13px]">' + counts.slice(0, 3).map(function (c) { var tip = { SEASONAL: 'Most leave after filing. Offer pause by default and email them in January.', PRICE: 'Check if they are on a bigger plan than their transaction count needs.', MISSING: 'Read the comments: the most requested integrations are listed there.', WRONG: 'Each one is a support case. Contact them before they leave for good.', HARD: 'Look at where setup stalls in the setup-question stats.', SWITCH: 'Make the CPA package easier to share with accountants.', OTHER: 'Read the comments.' }[c.k]; return '<li class="px-4 py-3"><p class="font-medium text-slate-950">' + REASONS[c.k].short + ' · ' + plural(c.n, 'customer') + '</p><p class="text-slate-700">' + tip + '</p></li>'; }).join('') + '</ul>') + '</div>' +
        '<div class="mt-8">' + block('Save offers', 'shown in the cancel flow, by reason', '', flush(offersT)) + '</div>' +
        '<div class="mt-8"><h2 class="text-[14px] font-semibold text-slate-950 mb-3">' + (reasonF ? REASONS[reasonF].short + ' · ' : '') + plural(list.length, 'cancellation') + '</h2>' + tbl + '</div>',
      mount: function (app) {
        function find(id) { return S.records.find(function (r) { return r.id === id; }); }
        app.querySelector('[data-chexp]').addEventListener('click', function () { var rows = [['Date', 'Name', 'Email', 'Plan', 'Reason', 'Comment', 'Outcome']].concat(list.map(function (r) { return [r.at.slice(0, 10), r.name, r.email, r.plan, REASONS[r.reason].short, r.comment, r.outcome]; })); var t = rows.map(function (x) { return x.map(function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n'); var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = 'cancellations.csv'; a.click(); CF.toast('Exported ' + plural(list.length, 'row')); });
        app.querySelectorAll('[data-offeron]').forEach(function (i) { i.addEventListener('change', function () { var k = i.getAttribute('data-offeron'); S.offers[k].on = i.checked; log((i.checked ? 'Turned on' : 'Turned off') + ' save offer', REASONS[k].short); CF.toast(i.checked ? 'Offer on' : 'Offer off · customers go straight to confirm'); }); });
        app.querySelectorAll('[data-offered]').forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-offered'), o = S.offers[k]; CF.drawer({ eyebrow: 'Save offer', title: REASONS[k].label, body: '<form class="space-y-4">' + (o.kind === 'DISCOUNT' ? ui.field('Discount on next renewal (%)', '<input name="pct" type="number" min="5" max="80" class="cf-input num" value="' + o.pct + '">', 'Discounts above 50% need approval.') : '') + ui.field('What the customer reads', '<textarea name="text" rows="4" class="cf-input">' + esc(o.text) + '</textarea>') + '<p data-err class="hidden text-[13px] text-red-700"></p></form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = CF.formData(box.querySelector('form')), err = box.querySelector('[data-err]'); if (!(d.text || '').trim()) { err.textContent = 'Write the offer text.'; err.classList.remove('hidden'); return; } if (o.kind === 'DISCOUNT') { var pct = Number(d.pct); if (!(pct >= 5 && pct <= 80)) { err.textContent = 'Use a discount between 5% and 80%.'; err.classList.remove('hidden'); return; } if (pct > 50 && CF.requestApproval) { CF.requestApproval('PRICE_CHANGE', 'Save offer discount ' + pct + '%', 0, null); close(); return; } o.pct = pct; o.text = d.text.trim().replace(/\d+% off/, pct + '% off'); } else o.text = d.text.trim(); log('Edited save offer', REASONS[k].short); close(); CF.render(); CF.toast('Offer saved'); }); } }); }); });
        function open(r) {
          CF.drawer({ eyebrow: esc(r.email), title: esc(r.name), subtitle: planOf(r.plan).name + ' · canceled ' + CF.date(r.at), body: ui.kv([['Reason', REASONS[r.reason].label], ['Comment', r.comment ? '“' + esc(r.comment) + '”' : '<span class="text-mute">None</span>'], ['Offer', r.offerShown ? (r.outcome === 'SAVED' ? 'Accepted' : 'Shown and declined') : 'None for this reason'], ['Outcome', OUTCOME[r.outcome][0]], ['Win-back', r.winback ? 'Sent ' + CF.dateTime(r.winback.at) + ' by ' + esc(r.winback.by) : 'Not sent']]),
            footer: (CF.db.users.find(function (u) { return u.email === r.email; }) ? ui.btn('View user', { data: 'data-vu' }) : '') + (r.outcome === 'SAVED' ? '' : ui.btn(r.winback ? 'Send another email' : 'Send win-back email', { kind: 'primary', data: 'data-wb' })) + ui.btn('Close', { data: 'data-close' }),
            mount: function (box, close) { var wb = box.querySelector('[data-wb]'); if (wb) wb.addEventListener('click', function () { close(); setTimeout(function () { winbackDrawer(r, CF.render); }, 50); }); var vu = box.querySelector('[data-vu]'); if (vu) vu.addEventListener('click', function () { close(); CF.go('/admin/users/' + CF.db.users.find(function (u) { return u.email === r.email; }).id); }); } });
        }
        app.querySelectorAll('tr[data-chrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; open(find(tr.getAttribute('data-chrow'))); }); });
        app.querySelectorAll('[data-ch]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var r = find(b.getAttribute('data-ch')); CF.menu(b, [
          { label: 'View details', onClick: function () { open(r); } },
          { label: 'Send win-back email', disabled: r.outcome === 'SAVED', meta: r.outcome === 'SAVED' ? 'Still a customer' : '', onClick: function () { winbackDrawer(r, CF.render); } },
          { label: 'Mark as won back', disabled: r.outcome === 'SAVED' || r.outcome === 'WON_BACK', onClick: function () { r.outcome = 'WON_BACK'; log('Marked customer won back', r.email); CF.render(); CF.toast(r.name + ' marked as won back'); } },
          { label: 'Copy comment', disabled: !r.comment, onClick: function () { CF.copy(r.comment); } }
        ]); }); });
      }
    };
  }, OPTS('Cancellations'));

  /* ---------- admin: customer health ---------- */
  function hstore() { if (!CF.db.health) { CF.db.health = { contacted: { u5: { at: iso(9), by: 'sam.rivera@coinfetchr.com', note: 'Emailed about Bybit reconnect' } }, snoozed: {}, owners: { u5: 'sam.rivera@coinfetchr.com' } }; CF.save(); } return CF.db.health; }
  var SIGNALS = {
    PAYMENT: ['Payment failed', 30, 'Their card was declined. Fix billing before anything else.'],
    CANCEL: ['Cancels at renewal', 30, 'They already chose to leave. A personal note can still change it.'],
    INACTIVE: ['No sign-in', 20, 'They have not been back. A short check-in usually works.'],
    SYNC: ['Sync failing', 20, 'An account stopped updating, so their numbers are getting stale.'],
    STUCK: ['Review stuck', 15, 'Open review items for weeks usually means they do not know how to fix them.'],
    LIMIT: ['Over plan limit', 10, 'Downloads are paused until they upgrade — make it easy.'],
    LOWSCORE: ['Low feedback score', 15, 'They told us they are unhappy.'],
    EMPTY: ['Nothing connected', 15, 'They never finished setup.']
  };
  var DEMO = { u5: [['SYNC', 'Bybit · 6 days'], ['STUCK', '9 items for 3 weeks']], u6: [['STUCK', '14 items for 4 weeks'], ['LOWSCORE', '1 of 5']], u9: [['LOWSCORE', '2 of 5'], ['SYNC', 'Coinbase · 3 days']], u2: [['STUCK', '22 items for 3 weeks']] };
  function signalsFor(u) {
    var A = CF.adminData ? CF.adminData() : { subs: [] }, sub = A.subs.find(function (s) { return s.email === u.email; }), out = [];
        var lastDays = u.lastLogin ? Math.floor((NOW - Date.parse(u.lastLogin)) / 86400000) : 999;
    if (u.id === 'u1') {
      var s0 = CF.db.subscription;
      if (s0.cancelAtPeriodEnd) out.push(['CANCEL', 'Ends ' + CF.date(s0.renewsAt)]);
      var err = CF.db.accounts.filter(function (a) { return a.status === 'ERROR'; }); if (err.length) out.push(['SYNC', err.map(function (a) { return a.name; }).join(', ')]);
      var items = CF.tax.review(CF.year()).length; if (items >= 8) out.push(['STUCK', items + ' open items']);
      if (CF.overLimit && CF.overLimit()) out.push(['LIMIT', CF.int(CF.usage()) + ' of ' + CF.int(CF.plan().limit)]);
      var fb = ((CF.db.ux || {}).feedback || []).slice(-1)[0]; if (fb && fb.score && fb.score <= 2) out.push(['LOWSCORE', fb.score + ' of 5']);
      return { sub: sub, signals: out, lastDays: 0 };
    }
    if (sub && sub.status === 'PAST_DUE') out.push(['PAYMENT', 'Since ' + CF.date(sub.failedAt)]);
    if (sub && sub.cancelAtPeriodEnd) out.push(['CANCEL', 'Ends ' + CF.date(sub.renewsAt)]);
    if (lastDays >= 14) out.push(['INACTIVE', lastDays + ' days']);
    if (u.transactions > planOf(u.plan).limit) out.push(['LIMIT', CF.int(u.transactions) + ' of ' + CF.int(planOf(u.plan).limit)]);
    if (!u.wallets) out.push(['EMPTY', 'Since sign-up']);
    (DEMO[u.id] || []).forEach(function (x) { if (!out.some(function (o) { return o[0] === x[0]; })) out.push(x); });
    return { sub: sub, signals: out, lastDays: lastDays };
  }
  CF.customerHealth = function () {
    var H = hstore();
    return CF.db.users.filter(function (u) { return u.role !== 'ADMIN' || u.id === CF.db.currentUserId; }).map(function (u) {
      var s = signalsFor(u), score = Math.max(0, 100 - s.signals.reduce(function (t, x) { return t + SIGNALS[x[0]][1]; }, 0));
      var band = score < 50 ? 'RISK' : score < 75 ? 'WATCH' : 'HEALTHY';
      var renew = s.sub && s.sub.status !== 'CANCELED' ? s.sub.renewsAt : null;
      var snz = H.snoozed[u.id] && Date.parse(H.snoozed[u.id]) > Date.now() ? H.snoozed[u.id] : null;
      return { id: u.id, u: u, sub: s.sub, signals: s.signals, score: score, band: band, renew: renew, value: s.sub && s.sub.status !== 'CANCELED' ? s.sub.amount : 0, contacted: H.contacted[u.id] || null, owner: H.owners[u.id] || null, snoozed: snz, enabled: u.enabled };
    }).filter(function (x) { return x.enabled; });
  };
  var BAND = { RISK: ['At risk', 'bad', 'bg-red-600'], WATCH: ['Watch', 'warn', 'bg-amber-500'], HEALTHY: ['Healthy', 'good', 'bg-slate-400'] };
  function checkinText(x) {
    var first = x.u.firstName, top = x.signals[0] ? x.signals[0][0] : null;
    var line = { PAYMENT: 'it looks like your last payment did not go through. You can update your card in Settings → Billing, and nothing is lost in the meantime.', CANCEL: 'I saw your plan is set to end soon. If anything was not working for you, I would really like to hear it — just reply here.', INACTIVE: 'it has been a little while. Tax season is coming, and your accounts are ready to catch up whenever you are.', SYNC: 'one of your connected accounts stopped syncing. Reconnecting takes about a minute from the Accounts page, and I am happy to help if it does not work.', STUCK: 'you have a few review items open. Most take a minute each — if one is confusing, reply and I will walk you through it.', LIMIT: 'you are over your plan’s transaction limit, so downloads are paused. Upgrading picks up right where you left off.', LOWSCORE: 'thank you for your honest feedback. I would like to understand what went wrong — could you reply with what was hardest?', EMPTY: 'you have not connected an exchange or wallet yet. It takes about 2 minutes and it is read-only.' }[top] || 'just checking in to see how CoinFetchr is working for you.';
    return 'Hi ' + first + ',\n\n' + line + '\n\nBest,\n' + meName() + '\nCoinFetchr';
  }
  function emailDrawer(xs, after) {
    var one = xs.length === 1;
    CF.drawer({ eyebrow: one ? esc(xs[0].u.email) : plural(xs.length, 'customer'), title: 'Send a check-in', body: '<form class="space-y-4">' + ui.field('Subject', '<input name="subj" class="cf-input" value="' + esc(one ? 'Quick check-in from CoinFetchr' : 'Quick check-in from CoinFetchr') + '">') + ui.field('Message', '<textarea name="msg" rows="9" class="cf-input">' + esc(one ? checkinText(xs[0]) : 'Hi {first name},\n\nEach person gets a message written for their main issue (failed payment, sync, stuck review…). This text is used only when nothing specific applies.\n\nBest,\n' + meName()) + '</textarea>', one ? 'Written from their top signal. Edit anything before sending.' : 'Each email is personalized from that customer’s top signal.') + '</form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn(one ? 'Send' : 'Send ' + xs.length + ' emails', { kind: 'primary', data: 'data-ok' }),
      mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var H = hstore(); xs.forEach(function (x) { H.contacted[x.id] = { at: new Date().toISOString(), by: meEmail(), note: 'Check-in email' }; if (!H.owners[x.id]) H.owners[x.id] = meEmail(); }); log('Sent check-in email', xs.map(function (x) { return x.u.email; }).join(', ')); close(); if (after) after(); CF.toast(one ? 'Sent to ' + xs[0].u.email : plural(xs.length, 'email') + ' sent'); }); } });
  }
  CF.route('/admin/health', function (p, q) {
    q = q || {};
    var all = CF.customerHealth(), H = hstore(), tab = ['RISK', 'WATCH', 'HEALTHY', 'ALL'].indexOf(q.band) >= 0 ? q.band : 'RISK';
    var visible = all.filter(function (x) { return !x.snoozed || q.snoozed === '1'; });
    var list = visible.filter(function (x) { return tab === 'ALL' || x.band === tab; }).sort(function (a, b) { return (a.score - b.score) || ((a.renew || '9') < (b.renew || '9') ? -1 : 1); });
    var risk = all.filter(function (x) { return x.band === 'RISK'; });
    var soon = risk.filter(function (x) { return x.renew && Date.parse(x.renew) - NOW < 60 * 86400000; });
    var week = all.filter(function (x) { return x.contacted && NOW - Date.parse(x.contacted.at) < 7 * 86400000 || x.contacted && Date.now() - Date.parse(x.contacted.at) < 7 * 86400000; });
    var figs = ui.figures([
      { label: 'At risk', value: CF.int(risk.length), sub: 'of ' + plural(all.length, 'customer'), tone: risk.length ? 'loss' : null },
      { label: 'Revenue at risk', value: CF.money(risk.reduce(function (s, x) { return s + x.value; }, 0), { whole: true }), sub: 'per year' },
      { label: 'At risk, renewing soon', value: CF.int(soon.length), sub: 'within 60 days' },
      { label: 'Contacted this week', value: CF.int(week.length) }
    ]);
    var tabs = ui.tabs([['RISK', 'At risk'], ['WATCH', 'Watch'], ['HEALTHY', 'Healthy'], ['ALL', 'All']].map(function (t) { return { key: t[0], label: t[1], count: t[0] === 'ALL' ? visible.length : visible.filter(function (x) { return x.band === t[0]; }).length, href: '#/admin/health' + (t[0] === 'RISK' ? '' : '?band=' + t[0]) }; }), tab);
    var snzCount = all.filter(function (x) { return x.snoozed; }).length;
    var bar = '<div data-hbulk class="hidden mb-3 flex flex-wrap items-center gap-3 rounded border border-slate-950 bg-wash px-3 py-2 text-[13px]"><span data-hcount class="font-medium text-slate-950"></span>' + ui.btn('Send check-in', { size: 'sm', kind: 'primary', data: 'data-hbmail' }) + ui.btn('Mark contacted', { size: 'sm', data: 'data-hbmark' }) + '<button type="button" data-hbclear class="ml-auto text-mute hover:text-slate-950">Clear</button></div>';
    var tbl = ui.table({ minW: '980px', rows: list, empty: tab === 'RISK' ? 'No customers at risk right now.' : 'Nobody here.', rowAttrs: function (x) { return 'data-hrow="' + x.id + '"'; }, columns: [
      { label: '<input type="checkbox" data-hall class="accent-slate-900" aria-label="Select all">', width: '36px', render: function (x) { return '<input type="checkbox" data-hsel="' + x.id + '" class="accent-slate-900" aria-label="Select">'; } },
      { label: 'Customer', render: function (x) { return two(esc(x.u.firstName + ' ' + x.u.lastName), esc(x.u.email), 'font-medium text-slate-950'); } },
      { label: 'Plan', render: function (x) { return two(planOf(x.u.plan).name, x.renew ? (x.sub.cancelAtPeriodEnd ? 'Ends ' : 'Renews ') + CF.date(x.renew) : x.sub ? 'Canceled' : 'No subscription'); } },
      { label: 'Health', width: '150px', render: function (x) { var b = BAND[x.band]; return '<span class="block text-[13px] font-medium ' + (x.band === 'RISK' ? 'text-red-700' : x.band === 'WATCH' ? 'text-amber-800' : 'text-slate-700') + '">' + b[0] + ' · ' + x.score + '</span><span class="mt-1 block w-24 h-1 rounded-full bg-slate-100 overflow-hidden"><span class="block h-full rounded-full ' + b[2] + '" style="width:' + Math.max(3, x.score) + '%"></span></span>'; } },
      { label: 'Why', render: function (x) { return x.signals.length ? '<span class="flex flex-wrap gap-1 max-w-[320px]">' + x.signals.slice(0, 3).map(function (s) { return '<span class="inline-flex items-center border border-line rounded px-1.5 text-[12px] text-slate-700 whitespace-nowrap" title="' + esc(s[1]) + '">' + SIGNALS[s[0]][0] + '</span>'; }).join('') + (x.signals.length > 3 ? '<span class="text-[12px] text-mute">+' + (x.signals.length - 3) + '</span>' : '') + '</span>' : '<span class="text-[12px] text-mute">No warning signs</span>'; } },
      { label: 'Last contact', render: function (x) { return x.contacted ? two(CF.ago(x.contacted.at), esc(x.contacted.note || ''), 'text-slate-700') : '<span class="text-mute">Never</span>'; } },
      { label: '<span class="sr-only">Actions</span>', align: 'right', width: '48px', render: function (x) { return dots('data-hm', x.id); } }] });
    return {
      html: ui.page({ title: 'Customer health', subtitle: 'Who is likely to leave, why, and what to do about it', tabs: tabs }) + figs +
        '<div class="mt-6 flex flex-wrap items-center justify-between gap-2 mb-3 text-[13px] text-mute"><span>Sorted by lowest health, then soonest renewal</span>' + (snzCount ? '<a href="#/admin/health?band=' + tab + (q.snoozed === '1' ? '' : '&snoozed=1') + '" class="font-medium hover:text-slate-950">' + (q.snoozed === '1' ? 'Hide snoozed' : 'Show ' + plural(snzCount, 'snoozed customer')) + '</a>' : '') + '</div>' + bar + tbl +
        '<p class="mt-3 text-[12px] text-mute">Score starts at 100. Each warning sign takes points off: failed payment or a scheduled cancel −30, no sign-in for 2 weeks or a failing sync −20, stuck review, low feedback or nothing connected −15, over the plan limit −10.</p>',
      mount: function (app) {
        function find(id) { return all.find(function (x) { return x.id === id; }); }
        var sel = {};
        function sync() { var ids = Object.keys(sel).filter(function (k) { return sel[k]; }); var b = app.querySelector('[data-hbulk]'); b.classList.toggle('hidden', !ids.length); b.classList.toggle('flex', !!ids.length); app.querySelector('[data-hcount]').textContent = plural(ids.length, 'customer') + ' selected'; return ids; }
        app.querySelectorAll('[data-hsel]').forEach(function (c) { c.addEventListener('click', function (e) { e.stopPropagation(); }); c.addEventListener('change', function () { sel[c.getAttribute('data-hsel')] = c.checked; sync(); }); });
        var ha = app.querySelector('[data-hall]'); if (ha) ha.addEventListener('change', function () { app.querySelectorAll('[data-hsel]').forEach(function (c) { c.checked = ha.checked; sel[c.getAttribute('data-hsel')] = ha.checked; }); sync(); });
        app.querySelector('[data-hbclear]').addEventListener('click', function () { sel = {}; app.querySelectorAll('[data-hsel], [data-hall]').forEach(function (c) { c.checked = false; }); sync(); });
        app.querySelector('[data-hbmail]').addEventListener('click', function () { emailDrawer(sync().map(find), CF.render); });
        app.querySelector('[data-hbmark]').addEventListener('click', function () { var ids = sync(); ids.forEach(function (id) { H.contacted[id] = { at: new Date().toISOString(), by: meEmail(), note: 'Contacted' }; }); CF.save(); CF.render(); CF.toast(plural(ids.length, 'customer') + ' marked contacted'); });
        function openX(x) {
          var b = BAND[x.band];
          CF.drawer({ eyebrow: esc(x.u.email), title: esc(x.u.firstName + ' ' + x.u.lastName), subtitle: planOf(x.u.plan).name + (x.renew ? (x.sub.cancelAtPeriodEnd ? ' · ends ' : ' · renews ') + CF.date(x.renew) : '') + (x.value ? ' · ' + CF.money(x.value, { whole: true }) + ' / year' : ''), wide: true,
            body: '<div class="flex items-center gap-4"><span class="text-[28px] font-semibold num ' + (x.band === 'RISK' ? 'text-red-700' : x.band === 'WATCH' ? 'text-amber-800' : 'text-slate-950') + '">' + x.score + '</span><span>' + ui.status(b[0], b[1]) + '<span class="block text-[12px] text-mute mt-0.5">Health score out of 100</span></span></div>' +
              (x.signals.length ? '<h3 class="mt-6 mb-2 text-[13px] font-semibold text-slate-950">Warning signs</h3><ul class="border border-line rounded divide-y divide-line">' + x.signals.map(function (s) { var d = SIGNALS[s[0]]; return '<li class="flex items-start justify-between gap-4 px-3 py-2.5"><span><span class="block text-[13px] font-medium text-slate-950">' + d[0] + ' · <span class="font-normal text-slate-700">' + esc(s[1]) + '</span></span><span class="block text-[12px] text-mute">' + d[2] + '</span></span><span class="shrink-0 text-[13px] num text-red-700">−' + d[1] + '</span></li>'; }).join('') + '</ul>' : '<p class="mt-6 text-[13px] text-mute">No warning signs. Nothing to do.</p>') +
              '<h3 class="mt-6 mb-2 text-[13px] font-semibold text-slate-950">History</h3>' + ui.kv([['Owner', x.owner ? esc(x.owner) : '<span class="text-mute">Nobody yet</span>'], ['Last contact', x.contacted ? CF.dateTime(x.contacted.at) + ' · ' + esc(x.contacted.note || '') + ' · ' + esc(x.contacted.by) : 'Never'], ['Snoozed', x.snoozed ? 'Until ' + CF.date(x.snoozed) : 'No']]),
            footer: ui.btn('View user', { data: 'data-vu' }) + '<span class="flex-1"></span>' + ui.btn('Mark contacted', { data: 'data-mc' }) + (x.signals.length ? ui.btn('Send check-in', { kind: 'primary', data: 'data-em' }) : ''),
            mount: function (box, close) {
              box.querySelector('[data-vu]').addEventListener('click', function () { close(); CF.go('/admin/users/' + x.id); });
              var em = box.querySelector('[data-em]'); if (em) em.addEventListener('click', function () { close(); setTimeout(function () { emailDrawer([x], CF.render); }, 50); });
              box.querySelector('[data-mc]').addEventListener('click', function () { close(); setTimeout(function () { markDrawer(x); }, 50); });
            } });
        }
        function markDrawer(x) { CF.drawer({ eyebrow: esc(x.u.email), title: 'Mark as contacted', body: '<form class="space-y-4">' + ui.field('How', ui.select('how', [{ value: 'Email', label: 'Email' }, { value: 'Call', label: 'Phone call' }, { value: 'Support ticket', label: 'Support ticket' }], 'Email')) + ui.field('Note', '<input name="note" class="cf-input" placeholder="e.g. Will reconnect Bybit this week">') + '</form>', footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save', { kind: 'primary', data: 'data-ok' }), mount: function (box, close) { box.querySelector('[data-ok]').addEventListener('click', function () { var d = CF.formData(box.querySelector('form')); H.contacted[x.id] = { at: new Date().toISOString(), by: meEmail(), note: d.how + (d.note ? ' · ' + d.note : '') }; if (!H.owners[x.id]) H.owners[x.id] = meEmail(); CF.save(); log('Logged customer contact', x.u.email); close(); CF.render(); CF.toast('Saved'); }); } }); }
        app.querySelectorAll('tr[data-hrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button, input')) return; openX(find(tr.getAttribute('data-hrow'))); }); });
        app.querySelectorAll('[data-hm]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var x = find(b.getAttribute('data-hm')); CF.menu(b, [
          { label: 'Open', onClick: function () { openX(x); } },
          { label: 'Send check-in', disabled: !x.signals.length, onClick: function () { emailDrawer([x], CF.render); } },
          { label: 'Mark contacted', onClick: function () { markDrawer(x); } },
          { label: x.owner === meEmail() ? 'You own this customer' : 'Make me the owner', disabled: x.owner === meEmail(), onClick: function () { H.owners[x.id] = meEmail(); CF.save(); CF.render(); CF.toast('You own ' + x.u.firstName); } },
          { label: x.snoozed ? 'Unsnooze' : 'Snooze 14 days', onClick: function () { if (x.snoozed) delete H.snoozed[x.id]; else H.snoozed[x.id] = new Date(Date.now() + 14 * 86400000).toISOString(); CF.save(); CF.render(); if (!x.snoozed) CF.toastUndo ? CF.toastUndo('Snoozed for 14 days', function () { delete H.snoozed[x.id]; CF.save(); CF.render(); }) : CF.toast('Snoozed for 14 days'); } },
          '-', { label: 'View user', onClick: function () { CF.go('/admin/users/' + x.id); } }
        ]); }); });
      }
    };
  }, OPTS('Customer health'));
  CF.healthBadge = function (u) { var x = (CF.customerHealth ? CF.customerHealth() : []).find(function (y) { return y.id === u.id; }); if (!x) return ''; var b = BAND[x.band]; return '<a href="#/admin/health?band=' + x.band + '">' + ui.status('Health ' + x.score + ' · ' + b[0], b[1]) + '</a>'; };
})();
