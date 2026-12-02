(function () {
  var ui = CF.ui;
  var esc = CF.esc;
  var DOTS = '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';
  var EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  function menuCol(attr) {
    return { label: '<span class="sr-only">Actions</span>', align: 'right', width: '52px', cls: 'sticky right-0 z-[1] bg-wash shadow-[-6px_0_8px_-6px_rgba(15,27,45,.15)]', tdCls: 'sticky right-0 bg-white group-hover:bg-wash shadow-[-6px_0_8px_-6px_rgba(15,27,45,.15)]',
      render: function (r) { return '<button type="button" ' + attr + '="' + r.id + '" class="w-8 h-8 inline-flex items-center justify-center rounded border border-transparent text-slate-600 hover:text-slate-950 hover:border-line hover:bg-white" title="Actions" aria-label="Actions" aria-haspopup="menu">' + DOTS + '</button>'; } };
  }
  function dialog(o) { o.dialog = true; return CF.modal(o); }

  function popover(anchor, html, mount) {
    if (CF.popover) return CF.popover(anchor, html, mount);
    document.querySelectorAll('[data-sa-pop]').forEach(function (p) { p.remove(); });
    var r = anchor.getBoundingClientRect();
    var el = document.createElement('div');
    el.setAttribute('data-sa-pop', '');
    el.className = 'fixed z-[70] w-[240px] bg-white border border-line rounded shadow-lg text-[14px]';
    el.style.top = (r.bottom + 6) + 'px';
    el.style.left = Math.max(8, Math.min(window.innerWidth - 248, r.left)) + 'px';
    el.innerHTML = html;
    document.body.appendChild(el);
    function close() { el.remove(); document.removeEventListener('mousedown', off, true); document.removeEventListener('keydown', key, true); }
    function off(e) { if (!el.contains(e.target)) close(); }
    function key(e) { if (e.key === 'Escape') close(); }
    setTimeout(function () { document.addEventListener('mousedown', off, true); document.addEventListener('keydown', key, true); }, 0);
    if (mount) mount(el, close);
    return { el: el, close: close };
  }

  function ensure() {
    var db = CF.db;
    db.prefs = db.prefs || { language: 'en', timeZone: 'America/Los_Angeles', currency: 'USD' };
    db.security = db.security || {
      twoFactor: false,
      sessions: [
        { id: 's1', device: 'Chrome on Windows', location: 'San Francisco, US', lastActive: CF.NOW, current: true },
        { id: 's2', device: 'Safari on iPhone', location: 'San Francisco, US', lastActive: '2026-11-22T19:40:00Z' },
        { id: 's3', device: 'Firefox on macOS', location: 'Austin, US', lastActive: '2026-11-09T14:05:00Z' }
      ]
    };
    db.notifications = db.notifications || { syncFailures: true, reviewItems: 'DIGEST', form1099: true, filingReminders: true, productUpdates: false };
    db.standingOrders = db.standingOrders || [];
    db.announcements.forEach(function (a) { if (!a.startsAt) a.startsAt = a.createdAt; });
  }

  var STATES = ['AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'];
  var FILING = [{ value: 'SINGLE', label: 'Single' }, { value: 'MFJ', label: 'Married filing jointly' }, { value: 'MFS', label: 'Married filing separately' }, { value: 'HOH', label: 'Head of household' }];
  var ACCESS = { VIEW_ONLY: 'View only', VIEW_EXPORT: 'View & export', EDIT: 'Preparer · can edit', OWNER: 'Owner' };
  var ACCESS_DESC = { VIEW_ONLY: 'Can see accounts, transactions and reports.', VIEW_EXPORT: 'Can also download reports, forms and the CPA package.', EDIT: 'Can also categorize, set prices, resolve review items and choose lots. You approve method changes.' };

  function pwRules(v) {
    return [['At least 8 characters', v.length >= 8], ['One uppercase letter', /[A-Z]/.test(v)], ['One lowercase letter', /[a-z]/.test(v)], ['One number', /\d/.test(v)], ['One special character', /[^A-Za-z0-9]/.test(v)]];
  }
  function rulesHtml(v) {
    return '<ul class="mt-2 grid sm:grid-cols-2 gap-x-4 gap-y-1 text-[13px]">' + pwRules(v || '').map(function (r) {
      return '<li class="flex items-center gap-2 ' + (r[1] ? 'text-em-dark' : 'text-mute') + '">' + (r[1] ? CF.icon('check', 'w-3.5 h-3.5') : '<span class="w-3.5 h-3.5 inline-flex items-center justify-center"><span class="w-1 h-1 rounded-full bg-slate-400"></span></span>') + r[0] + '</li>';
    }).join('') + '</ul>';
  }
  function toggle(name, on, disabled) {
    return '<label class="relative inline-flex items-center cursor-pointer' + (disabled ? ' opacity-50 pointer-events-none' : '') + '"><input type="checkbox" name="' + name + '" class="sr-only peer"' + (on ? ' checked' : '') + (disabled ? ' disabled' : '') + '><span class="w-9 h-5 rounded-full bg-slate-300 peer-checked:bg-em transition-colors"></span><span class="absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4"></span></label>';
  }
  function err(name) { return '<p class="hidden mt-1 text-[12px] text-red-700" data-err="' + name + '"></p>'; }
  function showErrors(form, errors) {
    form.querySelectorAll('[data-err]').forEach(function (e) { var m = errors[e.getAttribute('data-err')]; e.textContent = m || ''; e.classList.toggle('hidden', !m); });
    return Object.keys(errors).length === 0;
  }

  var NAV = [
    ['profile', 'Profile', '/settings/profile'],
    ['tax-profile', 'Tax settings', '/settings/tax-profile'],
    ['security', 'Security', '/settings/security'],
    ['notifications', 'Notifications', '/settings/notifications'],
    ['rules', 'Rules', '/settings/rules'],
    ['billing', 'Billing', '/settings/billing']
  ];
  function navItems() { var me = CF.me(); return NAV.filter(function (n) { return n[0] !== 'security' || me.source === 'EMAIL_PASSWORD'; }); }
  function shell(active, inner) {
    return ui.page({ title: 'Settings', tabs: ui.tabs(navItems().map(function (n) { return { key: n[0], label: n[1], href: '#' + n[2] }; }), active) }) + '<div class="max-w-4xl">' + inner + '</div>';
  }
  function row(label, desc, control) {
    return '<div class="grid md:grid-cols-[minmax(0,240px)_1fr] gap-2 md:gap-10 py-5 border-t border-line first:border-t-0"><div><p class="text-[14px] font-medium text-slate-950">' + label + '</p>' + (desc ? '<p class="text-[13px] text-mute mt-0.5">' + desc + '</p>' : '') + '</div><div class="min-w-0 max-w-xl">' + control + '</div></div>';
  }
  function formSection(id, heading, rows, saveLabel, disabled) {
    return '<form data-form="' + id + '" novalidate>' + (heading ? '<h2 class="text-[14px] font-semibold text-slate-950 pb-2">' + heading + '</h2>' : '') + '<div class="border-t border-line">' + rows + '</div>' +
      (saveLabel ? '<div class="flex justify-end pt-4 border-t border-line">' + ui.btn(saveLabel, { kind: 'primary', type: 'submit', disabled: disabled }) + '</div>' : '') + '</form>';
  }
  function roNote() {
    return CF.readOnly() ? '<div class="mb-5">' + ui.banner('neutral', 'Read-only access to <strong>' + esc(CF.workspace().name) + '</strong>.') + '</div>' : '';
  }

  CF.route('/settings/profile', function () {
    var fxX = CF.fxSettings ? CF.fxSettings() : null;
    ensure();
    var me = CF.me(), p = CF.db.prefs;
    var rows =
      row('Name', '', '<div class="grid sm:grid-cols-2 gap-3">' + ui.field('First name', ui.input('firstName', { value: me.firstName }) + err('firstName')) + ui.field('Last name', ui.input('lastName', { value: me.lastName }) + err('lastName')) + '</div>') +
      row('Email', me.source === 'GOOGLE' ? 'Managed by your Google account' : 'Changes require confirmation', ui.input('email', { type: 'email', value: me.email }) + err('email')) +
      row('Language', '', ui.select('language', [{ value: 'en', label: 'English' }, { value: 'fr', label: 'Français' }, { value: 'de', label: 'Deutsch' }, { value: 'es', label: 'Español' }], p.language)) +
      row('Time zone', 'Used for holding periods', ui.select('timeZone', ['America/Los_Angeles', 'America/Denver', 'America/Chicago', 'America/New_York', 'UTC', 'Europe/London', 'Europe/Paris'], p.timeZone)) +
      row('Display currency', '', ui.select('currency', [{ value: 'USD', label: 'US dollar (USD)' }], 'USD', 'disabled'));
    var del = CF.db.deletion;
    var dataSec = '<div class="mt-12"><h2 class="text-[14px] font-semibold text-slate-950 pb-2">Your data</h2><div class="border border-line rounded px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"><div><p class="text-[14px] font-medium text-slate-950">Download all your data</p><p class="text-[13px] text-mute">Accounts, transactions, your edits, review answers, rules and reports settings in one JSON file.</p></div>' + ui.btn('Download data', { data: 'data-export' }) + '</div></div>';
    var danger = dataSec + '<div class="mt-12"><h2 class="text-[14px] font-semibold text-red-700 pb-2">Danger zone</h2><div class="border border-red-200 rounded px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"><div>' +
      (del ? '<p class="text-[14px] font-medium text-red-700">Account deletion scheduled for ' + CF.date(del.at) + '</p><p class="text-[13px] text-mute">You can keep using CoinFetchr until then. Cancel any time before.</p></div>' + ui.btn('Cancel deletion', { data: 'data-canceldel' })
        : '<p class="text-[14px] font-medium text-slate-950">Delete account</p><p class="text-[13px] text-mute">Deletes your accounts, transactions and reports after a 30-day grace period.</p></div>' + ui.btn('Delete account', { kind: 'danger-ghost', data: 'data-delacc' })) + '</div></div>';
    return {
      html: shell('profile', formSection('profile', '', rows, 'Save changes') + (fxX ? fxX.html : '') + danger),
      mount: function (app) {
        if (fxX) fxX.mount(app);
        var f = app.querySelector('[data-form="profile"]');
        if (me.source === 'GOOGLE') f.email.disabled = true;
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          var d = CF.formData(f), errors = {};
          if (!(d.firstName || '').trim()) errors.firstName = 'First name is required.';
          if (!(d.lastName || '').trim()) errors.lastName = 'Last name is required.';
          if (me.source !== 'GOOGLE' && !EMAIL_RE.test(d.email || '')) errors.email = 'Enter a valid email address.';
          if (!showErrors(f, errors)) return;
          me.firstName = d.firstName.trim(); me.lastName = d.lastName.trim();
          CF.db.prefs.language = d.language; CF.db.prefs.timeZone = d.timeZone;
          var emailChanged = me.source !== 'GOOGLE' && d.email.trim().toLowerCase() !== me.email.toLowerCase();
          CF.save(); CF.render();
          CF.toast(emailChanged ? 'Profile saved. Confirmation sent to ' + d.email.trim() : 'Profile saved');
        });
        app.querySelector('[data-export]').addEventListener('click', function () {
          var keys = ['accounts', 'transactions', 'resolutions', 'lotOverrides', 'lotOverrideMeta', 'elections', 'standingOrders', 'filings', 'taxProfile', 'knownAddresses', 'rules', 'activity', 'comments', 'importBatches', 'safeHarbor', 'brokerForms'];
          var out = { exportedAt: new Date().toISOString(), user: { name: me.firstName + ' ' + me.lastName, email: me.email } }; keys.forEach(function (k) { if (CF.db[k] !== undefined) out[k] = CF.db[k]; });
          var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' })); a.download = 'coinfetchr-my-data.json'; a.click(); CF.toast('Your data is downloading');
        });
        var cd = app.querySelector('[data-canceldel]'); if (cd) cd.addEventListener('click', function () { delete CF.db.deletion; CF.save(); CF.render(); CF.toast('Deletion cancelled'); });
        var da = app.querySelector('[data-delacc]'); if (da) da.addEventListener('click', function () {
          dialog({
            title: 'Delete your account?', danger: true, confirmLabel: 'Schedule deletion',
            body: '<p class="text-slate-700">Your account and data are deleted in 30 days. Until then you can cancel. Download your data and the CPA package first if you need them.</p><p class="mt-2 text-[13px] text-mute">Records of filed tax years can be kept for up to 7 years where the law requires it, in restricted storage that nobody at CoinFetchr uses for anything else.</p><div class="mt-4">' + ui.field('Type <strong>DELETE</strong> to confirm', '<input class="cf-input" data-dc autocomplete="off">') + '</div><p class="hidden mt-1 text-[12px] text-red-700" data-dc-err>Type DELETE to confirm.</p>',
            onConfirm: function (box) {
              if (box.querySelector('[data-dc]').value.trim() !== 'DELETE') { box.querySelector('[data-dc-err]').classList.remove('hidden'); return false; }
              CF.db.deletion = { requestedAt: new Date().toISOString(), at: new Date(Date.now() + 30 * 86400000).toISOString() }; CF.save(); CF.render(); CF.toast('Deletion scheduled for ' + CF.date(CF.db.deletion.at));
            }
          });
        });
      }
    };
  }, { layout: 'app', auth: true, group: 'Settings', title: 'Profile' });

  CF.route('/settings/tax-profile', function () {
    ensure();
    var tp = CF.db.taxProfile, ro = CF.readOnly();
    var dis = ro ? 'disabled' : '';
    var rows =
      row('Country', 'US federal forms', ui.select('country', [{ value: 'US', label: 'United States' }], tp.country, 'disabled')) +
      row('State', '', ui.select('state', STATES, tp.state, dis)) +
      row('Filing status', 'Sets the capital loss limit', ui.select('filingStatus', FILING, tp.filingStatus, dis)) +
      row('Name on forms', 'Form 8949 and Schedule D', ui.input('nameOnForms', { value: tp.nameOnForms, attrs: dis }) + err('nameOnForms')) +
      row('Other income', 'Wages, interest and other income outside crypto. Used for the tax estimate brackets.', '<input class="cf-input num" name="otherIncome" type="number" min="0" step="100" placeholder="Not entered" value="' + (tp.otherIncome != null && tp.otherIncome !== '' ? tp.otherIncome : '') + '" ' + dis + '>') +
      row('Other capital gains and losses in ' + CF.year(), 'Net totals from stocks, funds, K-1s and capital gain distributions (losses as negative numbers). Leave blank and Schedule D shows the crypto portion only.', '<div class="grid sm:grid-cols-2 gap-3">' + ui.field('Short-term', '<input class="cf-input num" name="otherCapST" type="number" step="0.01" placeholder="Not entered" value="' + (((tp.otherCap || {})[CF.year()] || {}).st != null ? tp.otherCap[CF.year()].st : '') + '" ' + dis + '>') + ui.field('Long-term', '<input class="cf-input num" name="otherCapLT" type="number" step="0.01" placeholder="Not entered" value="' + (((tp.otherCap || {})[CF.year()] || {}).lt != null ? tp.otherCap[CF.year()].lt : '') + '" ' + dis + '>') + '</div>') +
      row('Crypto as a business', 'Business income goes on Schedule C with self-employment tax instead of Schedule 1', '<div class="space-y-2 text-[14px]">' + [['MINING_REWARD', 'Mining is a business'], ['STAKING_REWARD', 'Staking or validating is a business']].map(function (b) { return '<label class="flex items-center gap-2.5"><input type="checkbox" name="biz_' + b[0] + '" class="accent-slate-900"' + ((tp.businessIncome || {})[b[0]] ? ' checked' : '') + ' ' + dis + '>' + b[1] + '</label>'; }).join('') + '</div>') +
      row('Capital loss carryover into 2024', 'For losses from before you used CoinFetchr. Later years are carried automatically from Schedule D.', '<div class="grid sm:grid-cols-2 gap-3">' + ui.field('Short-term', '<input class="cf-input num" name="carryoverST" type="number" min="0" step="0.01" value="' + (tp.carryoverST || 0) + '" ' + dis + '>') + ui.field('Long-term', '<input class="cf-input num" name="carryoverLT" type="number" min="0" step="0.01" value="' + (tp.carryoverLT || 0) + '" ' + dis + '>') + '</div>' + err('carryover') +
        '<div class="mt-3 border border-line rounded divide-y divide-line text-[13px]">' + [2025, 2026, 2027].map(function (yy) { var co = CF.tax.carryover(yy); return '<div class="flex items-center justify-between gap-3 px-3 py-2"><span class="text-slate-700">Into ' + yy + ' <span class="text-mute">· from ' + (yy - 1) + ' Schedule D</span></span><span class="num text-slate-950">' + (co.st || co.lt ? CF.money(co.st) + ' short · ' + CF.money(co.lt) + ' long' : 'None') + '</span></div>'; }).join('') + '</div>') +
      row('Move to wallet-by-wallet', 'Rev. Proc. 2024-28 safe harbor for unused basis on January 1, 2025', '<div class="flex flex-wrap items-center gap-3">' + (CF.db.safeHarbor && CF.db.safeHarbor.confirmedAt ? ui.status('Allocation recorded ' + CF.date(CF.db.safeHarbor.confirmedAt), 'good') : ui.status('Not recorded', 'warn')) + ui.btn('View allocation', { size: 'sm', href: '#/settings/safe-harbor' }) + '</div>');
    var method = typeof CF.renderMethodSection === 'function' ? CF.renderMethodSection(CF.year()) : null;
    return {
      html: shell('tax-profile', roNote() + (ro ? '' : '<div class="mb-6 flex flex-wrap items-center justify-between gap-3 rounded border border-line px-4 py-3"><span class="text-[13px] text-slate-700">Not sure what to pick? Answer 5 plain questions and we fill this in.</span>' + ui.btn('Answer setup questions', { size: 'sm', href: '#/setup' }) + '</div>') + formSection('tax', 'Tax profile', rows, ro ? '' : 'Save tax settings') +
        (method ? '<div class="mt-12" data-method>' + (typeof method === 'string' ? method : method.html) + '</div>' : '')),
      mount: function (app) {
        var f = app.querySelector('[data-form="tax"]');
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          if (CF.readOnly()) return;
          var d = CF.formData(f), errors = {};
          if (!(d.nameOnForms || '').trim()) errors.nameOnForms = 'Name on forms is required.';
          if (Number(d.carryoverST) < 0 || Number(d.carryoverLT) < 0) errors.carryover = 'Carryovers must be zero or positive.';
          if (!showErrors(f, errors)) return;
          tp.state = d.state; tp.filingStatus = d.filingStatus; tp.nameOnForms = d.nameOnForms.trim();
          tp.carryoverST = Number(d.carryoverST) || 0; tp.carryoverLT = Number(d.carryoverLT) || 0; 
          tp.otherIncome = d.otherIncome === '' || d.otherIncome == null ? null : Math.max(0, Number(d.otherIncome) || 0);
          tp.otherCap = tp.otherCap || {};
          if ((d.otherCapST == null || d.otherCapST === '') && (d.otherCapLT == null || d.otherCapLT === '')) delete tp.otherCap[CF.year()]; else tp.otherCap[CF.year()] = { st: Number(d.otherCapST) || 0, lt: Number(d.otherCapLT) || 0 };
          tp.businessIncome = { MINING_REWARD: !!f.querySelector('[name="biz_MINING_REWARD"]').checked, STAKING_REWARD: !!f.querySelector('[name="biz_STAKING_REWARD"]').checked };
          CF.save(); CF.render(); CF.toast('Tax settings saved');
        });
        if (method && typeof method === 'object' && method.mount) method.mount(app.querySelector('[data-method]'));
      }
    };
  }, { layout: 'app', auth: true, group: 'Settings', title: 'Tax settings' });

  function makeCodes() { var out = []; for (var i = 0; i < 10; i++) { var c = ''; for (var j = 0; j < 10; j++) c += 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]; out.push({ code: c.slice(0, 5) + '-' + c.slice(5), used: false }); } return out; }
  function showCodes(codes, msg) {
    CF.toast(msg);
    CF.drawer({
      eyebrow: 'Two-step verification', title: 'Save your recovery codes',
      body: '<p class="text-[13px] text-slate-700">Each code signs you in once if you lose your phone. Store them somewhere safe, like a password manager. We will not show them again.</p><div class="mt-4 grid grid-cols-2 gap-2 font-mono text-[14px] text-slate-950 bg-wash border border-line rounded p-4">' + codes.map(function (c) { return '<span>' + c.code + '</span>'; }).join('') + '</div>',
      footer: ui.btn('Download', { data: 'data-dlcodes' }) + ui.btn('I saved them', { kind: 'primary', data: 'data-close' }),
      mount: function (box) { box.querySelector('[data-dlcodes]').addEventListener('click', function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['CoinFetchr recovery codes\n\n' + codes.map(function (c) { return c.code; }).join('\n') + '\n'], { type: 'text/plain' })); a.download = 'coinfetchr-recovery-codes.txt'; a.click(); }); }
    });
  }
  CF.route('/settings/security', function () {
    var supX = CF.userSupportAccess ? CF.userSupportAccess() : null, sigX = CF.uxSecurity ? CF.uxSecurity() : null;
    ensure();
    var me = CF.me(), s = CF.db.security;
    if (me.source !== 'EMAIL_PASSWORD') {
      return shell('security', ui.empty('You sign in with Google', 'Password and two-step verification are managed in your Google account.', ui.btn('Back to profile', { href: '#/settings/profile' })));
    }
    var pw = row('Password', '',
      '<div class="space-y-3">' + ui.field('Current password', '<input class="cf-input" name="current" type="password" autocomplete="current-password">' + err('current')) +
      ui.field('New password', '<input class="cf-input" name="next" type="password" autocomplete="new-password" data-pw>' + err('next')) + '<div data-rules>' + rulesHtml('') + '</div>' +
      ui.field('Confirm new password', '<input class="cf-input" name="confirm" type="password" autocomplete="new-password">' + err('confirm')) + '</div>');
    var tfa = row('Two-step verification', 'Authenticator app · asked at every sign-in',
      s.twoFactor ? '<div class="flex flex-wrap items-center gap-3">' + ui.status('On', 'good') + '<span class="text-[13px] text-mute">' + ((s.recoveryCodes || []).filter(function (c) { return !c.used; }).length) + ' of 10 recovery codes left</span>' + ui.btn('New recovery codes', { size: 'sm', data: 'data-2fa-codes' }) + ui.btn('Turn off', { size: 'sm', kind: 'danger-ghost', data: 'data-2fa-off' }) + '</div>'
        : '<div class="flex flex-wrap items-center gap-3">' + ui.status('Off', 'muted') + ui.btn('Set up', { size: 'sm', data: 'data-2fa-on' }) + '</div>');
    var sessions = ui.table({
      columns: [
        { label: 'Device', render: function (r) { return '<span class="text-slate-950 font-medium">' + esc(r.device) + '</span>' + (r.current ? ' <span class="ml-1">' + ui.tag('This device', 'neutral') + '</span>' : ''); } },
        { label: 'Location', render: function (r) { return esc(r.location); } },
        { label: 'Last active', render: function (r) { return r.current ? 'Now' : esc(CF.ago(r.lastActive)); } },
        menuCol('data-sess')
      ],
      rows: s.sessions.map(function (x) { return x; }), minW: '520px', rowCls: function () { return 'group'; }, empty: 'No active sessions'
    });
    return {
      html: shell('security',
        formSection('pw', 'Password', pw, 'Update password') +
        '<div class="mt-10"><h2 class="text-[14px] font-semibold text-slate-950 pb-2">Two-step verification</h2><div class="border-t border-line">' + tfa + '</div></div>' +
        '<div class="mt-10">' + ui.section('Active sessions', { actions: s.sessions.length > 1 ? ui.btn('Sign out other sessions', { size: 'sm', data: 'data-signout-all' }) : '' }) + sessions + '</div>' + (sigX ? sigX.html : '') + (supX ? supX.html : '')),
      mount: function (app) {
        if (supX) supX.mount(app);
        if (sigX) sigX.mount(app);
        var f = app.querySelector('[data-form="pw"]');
        f.querySelector('[data-pw]').addEventListener('input', function (e) { f.querySelector('[data-rules]').innerHTML = rulesHtml(e.target.value); });
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          var d = CF.formData(f), errors = {};
          if (!d.current) errors.current = 'Current password is required.';
          if (!d.next) errors.next = 'New password is required.';
          else if (pwRules(d.next).some(function (r) { return !r[1]; })) errors.next = 'Password must meet all requirements.';
          else if (d.next === d.current) errors.next = 'New password must be different from the current one.';
          if (d.next && d.confirm !== d.next) errors.confirm = 'Passwords do not match.';
          if (!showErrors(f, errors)) return;
          f.reset(); f.querySelector('[data-rules]').innerHTML = rulesHtml('');
          CF.toast('Password updated');
        });
        var on = app.querySelector('[data-2fa-on]');
        if (on) on.addEventListener('click', function () {
          CF.drawer({
            title: 'Set up two-step verification',
            body: '<ol class="space-y-6 text-slate-700"><li><p class="font-medium text-slate-950">1. Scan with your authenticator app</p><div class="mt-3 w-36 h-36 border border-line rounded bg-[repeating-linear-gradient(45deg,#0F1B2D_0_4px,#fff_4px_8px)] opacity-80"></div><p class="mt-2 text-[13px] text-mute">Key: <code class="text-slate-950">JBSW Y3DP EHPK 3PXP</code></p></li>' +
              '<li><p class="font-medium text-slate-950">2. Enter the 6-digit code</p><input class="cf-input mt-2 num tracking-[.4em] max-w-[180px]" maxlength="6" inputmode="numeric" data-code placeholder="000000"><p class="hidden mt-1 text-[12px] text-red-700" data-code-err>Enter the 6-digit code from your app.</p></li></ol>',
            footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Verify and turn on', { kind: 'primary', data: 'data-2fa-ok' }),
            mount: function (box, close) {
              box.querySelector('[data-2fa-ok]').addEventListener('click', function () {
                var v = box.querySelector('[data-code]').value.trim();
                if (!/^\d{6}$/.test(v)) { box.querySelector('[data-code-err]').classList.remove('hidden'); return; }
                s.twoFactor = true; s.recoveryCodes = makeCodes(); CF.save(); close(); CF.render(); showCodes(s.recoveryCodes, 'Two-step verification is on');
              });
            }
          });
        });
        var rc = app.querySelector('[data-2fa-codes]');
        if (rc) rc.addEventListener('click', function () { CF.confirm('Create new recovery codes?', 'Your old recovery codes stop working.', 'Create new codes', function () { s.recoveryCodes = makeCodes(); CF.save(); CF.render(); showCodes(s.recoveryCodes, 'New recovery codes created'); }); });
        var off = app.querySelector('[data-2fa-off]');
        if (off) off.addEventListener('click', function () { CF.confirm('Turn off two-step verification?', 'Anyone with your password can sign in from a new device.', 'Turn off', function () { s.twoFactor = false; CF.save(); CF.render(); CF.toast('Two-step verification is off'); }, true); });
        function signOut(filter, msg) {
          var before = JSON.stringify(s.sessions);
          s.sessions = s.sessions.filter(filter); CF.save(); CF.render();
          if (CF.toastUndo) CF.toastUndo(msg, function () { CF.db.security.sessions = JSON.parse(before); CF.save(); CF.render(); });
          else CF.toast(msg);
        }
        app.querySelectorAll('[data-sess]').forEach(function (b) {
          b.addEventListener('click', function (ev) {
            ev.stopPropagation();
            var id = b.getAttribute('data-sess');
            var x = s.sessions.find(function (y) { return y.id === id; });
            CF.menu(b, [{ label: 'Sign out', meta: x.current ? 'This device' : '', disabled: x.current, onClick: function () { signOut(function (y) { return y.id !== id; }, 'Session signed out'); } }]);
          });
        });
        var all = app.querySelector('[data-signout-all]');
        if (all) all.addEventListener('click', function () { signOut(function (x) { return x.current; }, 'Signed out of other sessions'); });
      }
    };
  }, { layout: 'app', auth: true, group: 'Settings', title: 'Security' });

  CF.route('/settings/rules', function () {
    var rules = CF.db.rules || [], ro = CF.readOnly();
    function cond(r) { var m = r.match || {}, out = []; if (m.accountId) out.push('account is ' + ((CF.account(m.accountId) || {}).name || m.accountId)); if (m.asset) out.push('asset is ' + m.asset); if (m.direction) out.push(m.direction === 'IN' ? 'incoming' : 'outgoing'); if (m.type) out.push('imported as ' + CF.label(m.type).toLowerCase()); if (m.noteContains) out.push('note contains "' + m.noteContains + '"'); if (m.counterparty) out.push('counterparty ' + CF.short(m.counterparty)); return out.join(' and '); }
    function hits(r) { return CF.db.transactions.filter(function (t) { var x = CF.tax.tx(t); return x.ruleId === r.id; }).length; }
    var tbl = ui.table({
      minW: '820px', rows: rules, empty: 'No rules yet. Create one here, or from a transaction with Actions → Create rule from this.',
      columns: [
        { label: 'Rule', render: function (r) { return '<span class="block font-medium text-slate-950">' + esc(r.name) + '</span><span class="block text-[12px] text-mute">When ' + esc(cond(r)) + '</span>'; } },
        { label: 'Sets', render: function (r) { return esc(CF.tax.CATEGORIES[r.set.category] || r.set.category) + (r.set.isSpam ? ' · spam' : ''); } },
        { label: 'Applied to', align: 'right', render: function (r) { return r.off ? '<span class="text-mute">Off</span>' : CF.int(hits(r)); } },
        { label: 'Created', render: function (r) { return '<span class="whitespace-nowrap text-slate-700">' + CF.date(r.createdAt) + '</span>'; } },
        menuCol('data-rule')
      ],
      rowCls: function () { return 'group'; }
    });
    return {
      html: shell('rules', '<div class="flex flex-wrap items-end justify-between gap-3 mb-4"><div><h2 class="text-[14px] font-semibold text-slate-950">Categorization rules</h2><p class="text-[13px] text-mute mt-0.5">Applied to new and existing transactions in order. Anything you categorize by hand is never changed by a rule.</p></div>' + ui.btn(CF.icon('plus', 'w-4 h-4') + 'New rule', { kind: 'primary', data: 'data-newrule', disabled: ro }) + '</div>' + tbl),
      mount: function (app) {
        var nr = app.querySelector('[data-newrule]'); if (nr) nr.addEventListener('click', function () { CF.ruleDrawer(null, {}); });
        app.querySelectorAll('[data-rule]').forEach(function (b) {
          b.addEventListener('click', function (e) {
            e.stopPropagation();
            var r = rules.find(function (x) { return x.id === b.getAttribute('data-rule'); });
            CF.menu(b, [
              { label: 'Edit rule', disabled: ro, onClick: function () { CF.ruleDrawer(r); } },
              { label: r.off ? 'Turn on' : 'Turn off', disabled: ro, onClick: function () { r.off = !r.off; CF.save(); CF.render(); CF.toast(r.off ? 'Rule turned off' : 'Rule turned on'); } },
              '-',
              { label: 'Delete rule', danger: true, disabled: ro, onClick: function () { CF.confirm('Delete this rule?', 'Transactions it categorized go back to their imported category unless you changed them yourself.', 'Delete', function () { CF.db.rules = rules.filter(function (x) { return x.id !== r.id; }); CF.save(); CF.render(); CF.toast('Rule deleted'); }, true); } }
            ]);
          });
        });
      }
    };
  }, { layout: 'app', auth: true, group: 'Settings', title: 'Rules' });

  CF.route('/settings/safe-harbor', function () {
    var shs = CF.db.safeHarbor || { rule: 'FIFO' }, ro = CF.readOnly();
    var locked = !!CF.db.filings[2025];
    var alloc = CF.tax.compute(2025).safeHarborAlloc || [];
    var byKey = {}; alloc.forEach(function (x) { var k = x.asset + '|' + x.accountId; var o = byKey[k] || (byKey[k] = { asset: x.asset, accountId: x.accountId, qty: 0, basis: 0, lots: 0 }); o.qty += x.qty; o.basis += x.basis; o.lots++; });
    var rows = Object.keys(byKey).map(function (k) { return byKey[k]; }).sort(function (a, b) { return a.asset < b.asset ? -1 : a.asset > b.asset ? 1 : b.basis - a.basis; });
    var RULES = [['FIFO', 'Oldest lots first', 'Assign the oldest unused lots to each wallet until its balance is covered.'], ['HIGH_BASIS', 'Highest cost first', 'Assign the most expensive lots first. Lowers future gains in the first wallets listed.'], ['LOW_BASIS', 'Lowest cost first', 'Assign the cheapest lots first.']];
    var html = shell('tax-profile',
      '<a href="#/settings/tax-profile" class="inline-flex items-center gap-1 text-[13px] font-medium text-mute hover:text-slate-950 mb-4">' + CF.icon('chevron', 'w-3.5 h-3.5 rotate-90') + 'Tax settings</a>' +
      '<h2 class="text-[16px] font-semibold text-slate-950">Safe harbor allocation · January 1, 2025</h2>' +
      '<p class="mt-1 text-[13px] text-slate-700 max-w-3xl">Until 2024 you could pool all your crypto when picking lots. From 2025 each wallet and exchange account keeps its own lots. Rev. Proc. 2024-28 lets you assign your unused cost basis to the wallets that held the coins on January 1, 2025, once, using a reasonable rule. Record it before your first 2025 sale or by the due date of your 2025 return.</p>' +
      '<div class="mt-5 border border-line rounded px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[13px]"><span>' + (shs.confirmedAt ? ui.status('Recorded ' + CF.date(shs.confirmedAt) + (shs.confirmedBy ? ' by ' + esc(shs.confirmedBy) : ''), 'good') : ui.status('Not recorded yet', 'warn')) + (locked ? ' <span class="text-mute">· locked because 2025 is filed</span>' : '') + '</span>' +
        (locked || ro ? '' : ui.btn(shs.confirmedAt ? 'Record again' : 'Record allocation', { size: 'sm', kind: 'primary', data: 'data-shconfirm' })) + '</div>' +
      '<h3 class="mt-8 mb-2 text-[13px] font-semibold text-slate-950">Allocation rule</h3><div class="grid sm:grid-cols-3 gap-2">' + RULES.map(function (r) { return '<label class="flex items-start gap-3 border border-line rounded px-3 py-2.5 ' + (locked || ro ? 'opacity-70' : 'cursor-pointer hover:border-slate-400') + ' has-[:checked]:border-slate-950 has-[:checked]:bg-wash"><input type="radio" name="shrule" value="' + r[0] + '"' + (shs.rule === r[0] ? ' checked' : '') + (locked || ro ? ' disabled' : '') + ' class="mt-1 accent-slate-900"><span><span class="block text-[14px] font-medium text-slate-950">' + r[1] + '</span><span class="block text-[12px] text-mute">' + r[2] + '</span></span></label>'; }).join('') + '</div>' +
      '<h3 class="mt-8 mb-2 text-[13px] font-semibold text-slate-950">Result</h3>' + ui.table({
        minW: '720px', rowClick: false, rows: rows, empty: 'Nothing to allocate: no pooled holdings on January 1, 2025.',
        columns: [
          { label: 'Asset', render: function (r) { return ui.asset(r.asset); } },
          { label: 'Wallet or account', render: function (r) { return esc((CF.account(r.accountId) || {}).name || r.accountId); } },
          { label: 'Units', align: 'right', render: function (r) { return CF.num(r.qty, 8); } },
          { label: 'Lots', align: 'right', render: function (r) { return CF.int(r.lots); } },
          { label: 'Basis assigned', align: 'right', render: function (r) { return CF.money(r.basis); } },
          { label: 'Average cost', align: 'right', render: function (r) { return CF.money(r.qty ? r.basis / r.qty : 0); } }
        ]
      }) + '<p class="mt-3 text-[12px] text-mute">Keep this page with your 2025 records. It is included in the cost basis method statement in Reports → Downloads.</p>');
    return {
      html: html,
      mount: function (app) {
        app.querySelectorAll('input[name="shrule"]').forEach(function (r) { r.addEventListener('change', function () { CF.db.safeHarbor = Object.assign({}, CF.db.safeHarbor, { rule: r.value, confirmedAt: null }); CF.save(); CF.render(); CF.toast('Rule changed · record the allocation to confirm it'); }); });
        var c = app.querySelector('[data-shconfirm]'); if (c) c.addEventListener('click', function () { CF.db.safeHarbor = Object.assign({}, CF.db.safeHarbor, { confirmedAt: new Date().toISOString(), confirmedBy: CF.me().firstName + ' ' + CF.me().lastName }); CF.db.activity.unshift({ at: new Date().toISOString(), who: CF.me().firstName + ' ' + CF.me().lastName, what: 'Recorded the safe harbor basis allocation' }); CF.save(); CF.render(); CF.toast('Allocation recorded'); });
      }
    };
  }, { layout: 'app', auth: true, group: 'Settings', title: 'Safe harbor allocation' });

  CF.route('/settings/notifications', function () {
    ensure();
    if (CF.notifPrefsPage) { var np = CF.notifPrefsPage(); return { html: shell('notifications', np.html), mount: np.mount }; }
    var n = CF.db.notifications;
    var rows =
      row('Sync failures', '', toggle('syncFailures', n.syncFailures)) +
      row('New review items', '', ui.segmented('reviewItems', [{ value: 'IMMEDIATE', label: 'Immediately' }, { value: 'DIGEST', label: 'Daily digest' }, { value: 'OFF', label: 'Off' }], n.reviewItems)) +
      row('Form 1099-DA received', '', toggle('form1099', n.form1099)) +
      row('Filing reminders', '', toggle('filingReminders', n.filingReminders)) +
      row('Product updates', '', toggle('productUpdates', n.productUpdates));
    return {
      html: shell('notifications', formSection('notif', 'Email notifications · ' + esc(CF.me().email), rows, 'Save preferences')),
      mount: function (app) {
        var f = app.querySelector('[data-form="notif"]');
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          ['syncFailures', 'form1099', 'filingReminders', 'productUpdates'].forEach(function (k) { n[k] = f.querySelector('[name="' + k + '"]').checked; });
          var p = f.querySelector('[data-seg="reviewItems"] [aria-pressed="true"]'); if (p) n.reviewItems = p.getAttribute('data-v');
          CF.save(); CF.toast('Notification preferences saved');
        });
      }
    };
  }, { layout: 'app', auth: true, group: 'Settings', title: 'Notifications' });

  CF.route('/settings/billing', function () {
    ensure();
    var sub = CF.db.subscription, plan = CF.plan(), used = CF.usage(), pct = Math.round(used / plan.limit * 100);
    var ro = CF.readOnly();
    var planRow = '<div class="border border-line rounded px-5 py-4 flex flex-col md:flex-row md:items-center gap-5">' +
      '<div class="flex-1 min-w-0"><div class="flex flex-wrap items-baseline gap-x-3 gap-y-1"><p class="text-[16px] font-semibold text-slate-950">' + plan.name + '</p><p class="text-[14px] text-mute num">' + CF.money(plan.price, { whole: true }) + ' / year</p>' +
      (sub.cancelAtPeriodEnd ? ui.status('Cancels ' + CF.date(sub.renewsAt), 'warn') : '<span class="text-[13px] text-mute">Renews ' + CF.date(sub.renewsAt) + '</span>') + (CF.billingExtras ? CF.billingExtras(sub) : '') + '</div>' +
      '<div class="mt-3 flex items-center gap-3"><div class="flex-1 max-w-sm">' + ui.progress(pct, pct >= 90 ? 'warn' : null) + '</div><span class="text-[13px] text-mute num whitespace-nowrap">' + CF.int(used) + ' of ' + CF.int(plan.limit) + ' transactions</span></div></div>' +
      '<div class="flex gap-2 shrink-0">' + (sub.cancelAtPeriodEnd ? ui.btn('Reactivate', { data: 'data-reactivate', disabled: ro }) : '') + ui.btn('Change plan', { kind: 'primary', data: 'data-change-plan', disabled: ro }) + '</div></div>';
    var rows =
      row('Payment method', 'Processed by Paddle', '<div class="flex flex-wrap items-center justify-between gap-3"><span class="text-slate-950">' + esc(sub.card) + '</span>' + ui.btn('Update', { size: 'sm', data: 'data-update-card', disabled: ro }) + '</div>') +
      row('Billing email', '', '<div data-be-view class="flex flex-wrap items-center justify-between gap-3"><span class="text-slate-950 break-all">' + esc(sub.billingEmail) + '</span>' + ui.btn('Edit', { size: 'sm', data: 'data-be-edit', disabled: ro }) + '</div>' +
        '<div data-be-form class="hidden"><div class="flex gap-2"><input class="cf-input" data-be type="email" value="' + esc(sub.billingEmail) + '">' + ui.btn('Save', { size: 'sm', kind: 'primary', data: 'data-be-save', cls: 'shrink-0' }) + ui.btn('Cancel', { size: 'sm', kind: 'ghost', data: 'data-be-cancel', cls: 'shrink-0' }) + '</div><p class="hidden mt-1 text-[12px] text-red-700" data-be-err>Enter a valid email address.</p></div>');
    var inv = ui.table({
      columns: [
        { label: 'Invoice', render: function (r) { return '<span class="font-medium text-slate-950">' + esc(r.id) + '</span>'; } },
        { label: 'Date', render: function (r) { return CF.date(r.date); } },
        { label: 'Amount', align: 'right', render: function (r) { return CF.money(r.amount); } },
        { label: 'Status', render: function (r) { return ui.status(r.status, 'good'); } },
        menuCol('data-inv')
      ], rows: sub.invoices, minW: '520px', rowCls: function () { return 'group'; }, empty: 'No invoices yet'
    });
    var cancel = sub.cancelAtPeriodEnd || plan.id === 'FREE' || ro ? '' : '<div class="mt-8"><button type="button" data-cancel class="text-[13px] font-medium text-mute hover:text-red-700 underline underline-offset-2">Cancel subscription</button></div>';
    return {
      html: shell('billing', '<h2 class="text-[14px] font-semibold text-slate-950 pb-2">Plan</h2>' + planRow +
        '<div class="mt-10"><h2 class="text-[14px] font-semibold text-slate-950 pb-2">Payment</h2><div class="border-t border-line">' + rows + '</div></div>' +
        '<div class="mt-10">' + ui.section('Invoices') + inv + '</div>' + cancel),
      mount: function (app) {
        var cp = app.querySelector('[data-change-plan]');
        if (cp) cp.addEventListener('click', CF.guard(function () {
          var chosen = plan.id;
          CF.drawer({
            title: 'Change plan', subtitle: CF.int(used) + ' transactions in this workspace',
            body: '<div class="space-y-2" data-plans>' + CF.db.plans.map(function (p) {
              var tooSmall = p.limit < used;
              return '<label class="flex items-center gap-4 border rounded px-4 py-3 cursor-pointer ' + (p.id === plan.id ? 'border-slate-950' : 'border-line hover:border-slate-400') + (tooSmall ? ' opacity-50' : '') + '"><input type="radio" name="plan" value="' + p.id + '" class="accent-slate-900"' + (p.id === plan.id ? ' checked' : '') + (tooSmall ? ' disabled' : '') + '>' +
                '<span class="flex-1 min-w-0"><span class="block text-[14px] font-medium text-slate-950">' + p.name + (p.id === plan.id ? ' <span class="text-mute font-normal">· current</span>' : '') + '</span><span class="block text-[13px] text-mute">Up to ' + CF.int(p.limit) + ' transactions' + (tooSmall ? ' · below your usage' : '') + '</span></span>' +
                '<span class="text-[14px] text-slate-950 num whitespace-nowrap">' + CF.money(p.price, { whole: true }) + ' / yr</span></label>';
            }).join('') + '</div><p class="mt-4 text-[13px] text-mute">Prorated on your next invoice.</p>',
            footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Switch plan', { kind: 'primary', data: 'data-switch', disabled: true }),
            mount: function (box, close) {
              var btn = box.querySelector('[data-switch]');
              box.querySelectorAll('input[name="plan"]').forEach(function (r) {
                r.addEventListener('change', function () { chosen = r.value; btn.disabled = chosen === plan.id; btn.textContent = chosen === plan.id ? 'Switch plan' : 'Switch to ' + CF.plan(chosen).name; });
              });
              btn.addEventListener('click', function () {
                if (chosen === plan.id) return;
                sub.plan = chosen; sub.cancelAtPeriodEnd = false; CF.save(); close(); CF.render(); CF.toast('Plan changed to ' + CF.plan(chosen).name);
              });
            }
          });
        }));
        var up = app.querySelector('[data-update-card]');
        if (up) up.addEventListener('click', CF.guard(function () {
          CF.drawer({
            title: 'Update payment method', subtitle: 'Processed securely by Paddle',
            body: '<div class="space-y-4">' + ui.field('Card number', '<input class="cf-input num" placeholder="1234 1234 1234 1234" data-card inputmode="numeric">') + '<div class="grid grid-cols-2 gap-3">' + ui.field('Expiry', '<input class="cf-input num" placeholder="MM / YY">') + ui.field('CVC', '<input class="cf-input num" placeholder="123">') + '</div><p class="text-[12px] text-mute">Prototype: card details are not stored.</p></div>',
            footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save card', { kind: 'primary', data: 'data-card-save' }),
            mount: function (box, close) {
              box.querySelector('[data-card-save]').addEventListener('click', function () {
                var v = box.querySelector('[data-card]').value.replace(/\D/g, '');
                sub.card = 'Card ending ' + (v.length >= 4 ? v.slice(-4) : '4242'); CF.save(); close(); CF.render(); CF.toast('Payment method updated');
              });
            }
          });
        }));
        var view = app.querySelector('[data-be-view]'), form = app.querySelector('[data-be-form]');
        var be = app.querySelector('[data-be-edit]');
        if (be) be.addEventListener('click', function () { view.classList.add('hidden'); form.classList.remove('hidden'); form.querySelector('[data-be]').focus(); });
        app.querySelector('[data-be-cancel]').addEventListener('click', function () { form.classList.add('hidden'); view.classList.remove('hidden'); });
        function saveBe() {
          var v = form.querySelector('[data-be]').value.trim();
          if (!EMAIL_RE.test(v)) { form.querySelector('[data-be-err]').classList.remove('hidden'); return; }
          sub.billingEmail = v; CF.save(); CF.render(); CF.toast('Billing email updated');
        }
        app.querySelector('[data-be-save]').addEventListener('click', saveBe);
        form.querySelector('[data-be]').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); saveBe(); } });
        app.querySelectorAll('[data-inv]').forEach(function (b) {
          b.addEventListener('click', function (ev) { ev.stopPropagation(); var id = b.getAttribute('data-inv'); CF.menu(b, [{ label: 'Download PDF', onClick: function () { CF.toast('Downloaded ' + id + '.pdf'); } }]); });
        });
        var re = app.querySelector('[data-reactivate]');
        if (re) re.addEventListener('click', CF.guard(function () { if (CF.churn) { var lastC = CF.churn().records.find(function (r) { return r.email === CF.me().email && r.outcome === 'CANCELED'; }); if (lastC) lastC.outcome = 'WON_BACK'; } sub.cancelAtPeriodEnd = false; CF.save(); CF.render(); CF.toast('Subscription reactivated'); }));
        var c = app.querySelector('[data-cancel]');
        if (c) c.addEventListener('click', CF.guard(function () {
          if (CF.exitSurvey) { CF.exitSurvey(sub, plan); return; }
          dialog({
            title: 'Cancel subscription?', danger: true,
            body: '<p class="text-slate-700">Your ' + plan.name + ' plan stays active until ' + CF.date(sub.renewsAt) + '.</p><div class="mt-4">' + ui.select('reason', ['Reason (optional)', 'Finished filing for this year', 'Too expensive', 'Missing a feature', 'Switching tools', 'Other'], 'Reason (optional)') + '</div>',
            actions: ui.btn('Keep subscription', { data: 'data-close' }) + ui.btn('Cancel subscription', { kind: 'danger', data: 'data-confirm' }),
            onConfirm: function () { sub.cancelAtPeriodEnd = true; CF.save(); CF.render(); CF.toast('Subscription will cancel on ' + CF.date(sub.renewsAt), 'warn'); }
          });
        }));
      }
    };
  }, { layout: 'app', auth: true, group: 'Settings', title: 'Billing' });

  CF.route('/settings/delete', null, { redirect: '/settings/profile' });

  function inviteDrawer() {
    CF.drawer({
      title: 'Invite to ' + esc(CF.workspace().name),
      body: '<div class="space-y-5">' + ui.field('Email', '<input class="cf-input" type="email" data-email placeholder="name@firm.com">' + '<p class="hidden mt-1 text-[12px] text-red-700" data-email-err></p>') +
        '<fieldset><legend class="cf-label">Access</legend><div class="space-y-2">' + ['VIEW_EXPORT', 'EDIT', 'VIEW_ONLY'].map(function (k, i) {
          return '<label class="flex items-start gap-3 border border-line rounded px-3 py-2.5 cursor-pointer hover:bg-wash"><input type="radio" name="acc" value="' + k + '"' + (i === 0 ? ' checked' : '') + ' class="mt-1 accent-slate-900"><span><span class="block font-medium text-slate-950">' + ACCESS[k] + '</span><span class="block text-[13px] text-mute">' + ACCESS_DESC[k] + '</span></span></label>';
        }).join('') + '</div></fieldset>' +
        ui.field('Message', '<textarea class="cf-input" rows="3" placeholder="Optional"></textarea>') + '</div>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Send invite', { kind: 'primary', data: 'data-send' }),
      mount: function (box, close) {
        box.querySelector('[data-send]').addEventListener('click', function () {
          var email = box.querySelector('[data-email]').value.trim(), e = box.querySelector('[data-email-err]');
          var msg = !EMAIL_RE.test(email) ? 'Enter a valid email address.' : CF.db.team.some(function (m) { return m.email.toLowerCase() === email.toLowerCase(); }) ? 'This person already has access or a pending invite.' : '';
          if (msg) { e.textContent = msg; e.classList.remove('hidden'); return; }
          CF.db.team.push({ id: CF.uid('m'), email: email, name: null, access: box.querySelector('input[name="acc"]:checked').value, status: 'PENDING', since: CF.NOW });
          CF.save(); close(); CF.render(); CF.toast('Invite sent to ' + email);
        });
      }
    });
  }

  CF.route('/settings/team', function () {
    ensure();
    var ro = CF.readOnly();
    var owner = { id: '__owner', name: CF.workspace().name, email: CF.me().email, access: 'OWNER', status: 'ACTIVE', since: null };
    var people = ui.table({
      columns: [
        { label: 'Person', render: function (r) { return '<span class="block font-medium text-slate-950">' + esc(r.name || r.email) + '</span>' + (r.name ? '<span class="block text-[13px] text-mute">' + esc(r.email) + '</span>' : ''); } },
        { label: 'Access', render: function (r) { return esc(ACCESS[r.access]); } },
        { label: 'Status', render: function (r) { return r.status === 'ACTIVE' ? ui.status('Active', 'good') : ui.status('Invite pending', 'warn'); } },
        { label: 'Since', render: function (r) { return r.since ? (r.status === 'PENDING' ? 'Invited ' : '') + CF.date(r.since) : '—'; } },
        { label: '<span class="sr-only">Actions</span>', align: 'right', width: '52px', cls: 'sticky right-0 z-[1] bg-wash shadow-[-6px_0_8px_-6px_rgba(15,27,45,.15)]', tdCls: 'sticky right-0 bg-white group-hover:bg-wash shadow-[-6px_0_8px_-6px_rgba(15,27,45,.15)]', render: function (r) { return r.access === 'OWNER' || ro ? '' : menuCol('data-member').render(r); } }
      ],
      rows: [owner].concat(CF.db.team), minW: '620px', rowCls: function () { return 'group'; }
    });
    var clients = CF.db.workspaces.filter(function (w) { return w.kind === 'Client'; });
    var clientTable = ui.table({
      columns: [
        { label: 'Client', render: function (w) { return '<span class="font-medium text-slate-950">' + esc(w.name) + '</span>' + (CF.db.ui.workspace === w.id ? ' <span class="ml-1">' + ui.tag('Current', 'neutral') + '</span>' : ''); } },
        { label: 'Your access', render: function (w) { return esc(ACCESS[w.access]); } },
        { label: 'Status', render: function (w) { return w.status === 'Ready to file' ? ui.status(w.status, 'good') : ui.status(w.status || '—', 'warn'); } },
        menuCol('data-ws-row')
      ],
      rows: clients, minW: '560px', rowCls: function () { return 'group'; }, rowAttrs: function (w) { return 'data-open-ws="' + w.id + '"'; }, empty: 'No client workspaces yet.'
    });
    return {
      html: ui.page({ title: 'Team & access', subtitle: CF.int(CF.db.team.length + 1) + ' people · ' + CF.int(clients.length) + ' client workspaces', actions: ro ? '' : ui.btn(CF.icon('plus', 'w-4 h-4') + 'Invite', { kind: 'primary', data: 'data-invite' }) }) +
        roNote() +
        ui.section('People') + people +
        '<div class="mt-10">' + ui.section('Client workspaces') + clientTable + '</div>',
      mount: function (app) {
        var inv = app.querySelector('[data-invite]');
        if (inv) inv.addEventListener('click', CF.guard(inviteDrawer));
        app.querySelectorAll('[data-member]').forEach(function (b) {
          b.addEventListener('click', function (ev) {
            ev.stopPropagation();
            var m = CF.db.team.find(function (x) { return x.id === b.getAttribute('data-member'); });
            var items = ['VIEW_ONLY', 'VIEW_EXPORT', 'EDIT'].filter(function (k) { return k !== m.access; }).map(function (k) { return { label: 'Change to ' + ACCESS[k], onClick: function () { m.access = k; CF.save(); CF.render(); CF.toast('Access updated'); } }; });
            if (m.status === 'PENDING') items.push({ label: 'Resend invite', onClick: function () { m.since = CF.NOW; CF.save(); CF.render(); CF.toast('Invite resent to ' + m.email); } });
            items.push('-', { label: m.status === 'PENDING' ? 'Cancel invite' : 'Remove access', danger: true, onClick: function () { CF.confirm(m.status === 'PENDING' ? 'Cancel this invite?' : 'Remove access?', esc(m.name || m.email) + ' will no longer be able to open this workspace.', m.status === 'PENDING' ? 'Cancel invite' : 'Remove', function () { CF.db.team = CF.db.team.filter(function (x) { return x.id !== m.id; }); CF.save(); CF.render(); CF.toast('Access removed'); }, true); } });
            CF.menu(b, items);
          });
        });
        function openWs(id) { CF.db.ui.workspace = id; CF.save(); CF.go('/overview'); }
        app.querySelectorAll('tr[data-open-ws]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; openWs(tr.getAttribute('data-open-ws')); }); });
        app.querySelectorAll('[data-ws-row]').forEach(function (b) {
          b.addEventListener('click', function (ev) {
            ev.stopPropagation();
            var w = CF.db.workspaces.find(function (x) { return x.id === b.getAttribute('data-ws-row'); });
            CF.menu(b, [
              { label: 'Open workspace', onClick: function () { openWs(w.id); } },
              '-',
              { label: 'Leave workspace', danger: true, onClick: function () { CF.confirm('Leave ' + esc(w.name) + '?', 'You lose access until they invite you again.', 'Leave', function () { CF.db.workspaces = CF.db.workspaces.filter(function (x) { return x.id !== w.id; }); if (CF.db.ui.workspace === w.id) CF.db.ui.workspace = 'self'; CF.save(); CF.render(); CF.toast('You left ' + w.name); }, true); } }
            ]);
          });
        });
      }
    };
  }, { layout: 'app', auth: true, group: 'Settings', title: 'Team & access' });

  var PAGE = 8;
  var adminState = { q: '', role: '', status: '', plan: '', source: '', page: 0 };
  function adminCount() { return CF.db.users.filter(function (u) { return u.role === 'ADMIN' && u.enabled; }).length; }
  function userStatus(u) { return u.enabled ? ui.status('Active', 'good') : ui.status('Suspended', 'bad'); }
  function planName(id) { var p = CF.plan(id); return p ? p.name : id; }
  var USER_FILTERS = [
    { key: 'role', label: 'Role', options: [['ADMIN', 'Admin'], ['USER', 'User']] },
    { key: 'status', label: 'Status', options: [['ACTIVE', 'Active'], ['SUSPENDED', 'Suspended']] },
    { key: 'plan', label: 'Plan', options: null },
    { key: 'source', label: 'Sign-in', options: [['EMAIL_PASSWORD', 'Email & password'], ['GOOGLE', 'Google']] }
  ];
  function filterOptions(f) { return f.options || CF.db.plans.map(function (p) { return [p.id, p.name]; }); }

  function addUserDrawer() {
    CF.drawer({
      title: 'Add user',
      body: '<form data-nu class="space-y-4" novalidate><div class="grid sm:grid-cols-2 gap-3">' + ui.field('First name', ui.input('firstName') + err('firstName')) + ui.field('Last name', ui.input('lastName') + err('lastName')) + '</div>' +
        ui.field('Email', ui.input('email', { type: 'email', placeholder: 'name@example.com' }) + err('email')) +
        ui.field('Role', ui.select('role', [{ value: 'USER', label: 'User' }, { value: 'ADMIN', label: 'Admin' }], 'USER')) +
        ui.field('Plan', ui.select('plan', CF.db.plans.map(function (p) { return { value: p.id, label: p.name + ' — up to ' + CF.int(p.limit) + ' transactions' }; }), 'FREE')) +
        '<label class="flex items-center gap-3 text-[14px] text-slate-950"><input type="checkbox" name="invite" checked class="accent-slate-900">Send an invitation email</label></form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Create user', { kind: 'primary', data: 'data-nu-save' }),
      onClose: function () { if (CF.path() === '/admin/users/new') history.replaceState(null, '', '#/admin/users'); },
      mount: function (box, close) {
        box.querySelector('[data-nu-save]').addEventListener('click', function () {
          var f = box.querySelector('[data-nu]');
          var d = CF.formData(f), errors = {};
          if (!(d.firstName || '').trim()) errors.firstName = 'First name is required.';
          if (!(d.lastName || '').trim()) errors.lastName = 'Last name is required.';
          if (!EMAIL_RE.test(d.email || '')) errors.email = 'Enter a valid email address.';
          else if (CF.db.users.some(function (u) { return u.email.toLowerCase() === d.email.trim().toLowerCase(); })) errors.email = 'A user with this email already exists.';
          if (!showErrors(f, errors)) return;
          var id = CF.uid('u');
          CF.db.users.push({ id: id, firstName: d.firstName.trim(), lastName: d.lastName.trim(), email: d.email.trim(), role: d.role, enabled: true, plan: d.plan, source: 'EMAIL_PASSWORD', jurisdiction: 'US', wallets: 0, transactions: 0, createdAt: CF.NOW, lastLogin: null });
          CF.save(); close(); CF.go('/admin/users/' + id);
          CF.toast(d.invite ? 'User created. Invitation sent to ' + d.email.trim() : 'User created');
        });
      }
    });
  }

  function usersPage(openAdd) {
    var users = CF.db.users, st = adminState;
    var list = users.filter(function (u) {
      var q = st.q.toLowerCase();
      if (q && (u.firstName + ' ' + u.lastName + ' ' + u.email).toLowerCase().indexOf(q) < 0) return false;
      if (st.role && u.role !== st.role) return false;
      if (st.status && (st.status === 'ACTIVE') !== !!u.enabled) return false;
      if (st.plan && u.plan !== st.plan) return false;
      if (st.source && u.source !== st.source) return false;
      return true;
    });
    var pages = Math.max(1, Math.ceil(list.length / PAGE));
    if (st.page >= pages) st.page = pages - 1;
    var slice = list.slice(st.page * PAGE, st.page * PAGE + PAGE);
    var active = users.filter(function (u) { return u.enabled; }).length;
    var meta = CF.int(users.length) + ' users · ' + CF.int(active) + ' active · ' + CF.int(users.length - active) + ' suspended · ' + CF.int(users.filter(function (u) { return u.role === 'ADMIN'; }).length) + ' admins';
    var chips = USER_FILTERS.map(function (f) {
      var v = st[f.key];
      var lab = v ? (filterOptions(f).find(function (o) { return o[0] === v; }) || [v, v])[1] : 'Any';
      return '<button type="button" data-uchip="' + f.key + '" class="inline-flex items-center gap-1.5 h-9 px-3 rounded border text-[13px] whitespace-nowrap ' + (v ? 'border-slate-400 bg-white text-slate-950' : 'border-line bg-white text-slate-700 hover:border-slate-400') + '"><span class="text-mute">' + f.label + '</span><span class="font-medium">' + esc(lab) + '</span>' + CF.icon('chevron', 'w-3.5 h-3.5 text-mute') + '</button>';
    }).join('');
    var nFilters = USER_FILTERS.filter(function (f) { return st[f.key]; }).length;
    st.sel = st.sel || {};
    var nSel = Object.keys(st.sel).length;
    var allSel = slice.length && slice.every(function (u) { return st.sel[u.id]; });
    var bulk = nSel ? '<div class="flex flex-wrap items-center gap-1 mb-3 bg-slate-950 text-white rounded px-3 min-h-9 py-1 text-[13px]"><span class="font-medium px-1 num">' + nSel + ' selected</span><span class="w-px h-4 bg-white/20 mx-2"></span>' + [['export', 'Export CSV'], ['plan', 'Change plan'], ['tag', 'Add tag'], ['message', 'Send message'], ['suspend', 'Suspend']].map(function (b) { return '<button type="button" data-ubulk="' + b[0] + '" class="px-2.5 py-1 rounded hover:bg-white/10' + (b[0] === 'suspend' ? ' text-red-300' : '') + '">' + b[1] + '</button>'; }).join('') + '<span class="flex-1"></span><button type="button" data-ubulk="clear" class="px-2 py-1 rounded hover:bg-white/10">Clear</button></div>' : '';
    var tbl = ui.table({
      columns: [
        { label: '<input type="checkbox" data-uselall class="accent-slate-900 align-middle"' + (allSel ? ' checked' : '') + ' aria-label="Select page">', width: '40px', render: function (u) { return '<input type="checkbox" data-usel="' + u.id + '" class="accent-slate-900 align-middle"' + (st.sel[u.id] ? ' checked' : '') + ' aria-label="Select">'; } },
        { label: 'User', render: function (u) { var tg = CF.userTags ? CF.userTags(u.id) : []; return '<span class="block font-medium text-slate-950">' + esc(u.firstName + ' ' + u.lastName) + (u.id === CF.me().id ? ' <span class="text-mute font-normal">(you)</span>' : '') + (tg.length ? ' ' + tg.map(function (t) { return ui.tag(t, 'neutral'); }).join(' ') : '') + '</span><span class="block text-[13px] text-mute">' + esc(u.email) + '</span>'; } },
        { label: 'Role', render: function (u) { return u.role === 'ADMIN' ? ui.tag('Admin', 'neutral') : '<span class="text-slate-700">User</span>'; } },
        { label: 'Plan', render: function (u) { return esc(planName(u.plan)); } },
        { label: 'Status', render: userStatus },
        { label: 'Accounts', align: 'right', render: function (u) { return CF.int(u.id === CF.db.currentUserId ? CF.db.accounts.length : u.wallets); } },
        { label: 'Transactions', align: 'right', render: function (u) { return CF.int(u.id === CF.db.currentUserId ? CF.usage() : u.transactions); } },
        { label: 'Created', render: function (u) { return '<span class="whitespace-nowrap">' + CF.date(u.createdAt) + '</span>'; } },
        { label: 'Last sign-in', render: function (u) { return '<span class="whitespace-nowrap">' + esc(CF.ago(u.lastLogin)) + '</span>'; } }
      ],
      rows: slice, minW: '920px', paginate: false, empty: 'No users match these filters.',
      rowAttrs: function (u) { return 'data-href="#/admin/users/' + u.id + '"'; }
    });
    var pager = '<div class="flex items-center justify-between gap-3 mt-3 text-[13px] text-mute"><span class="num">' + (list.length ? (st.page * PAGE + 1) + '–' + Math.min(list.length, st.page * PAGE + PAGE) + ' of ' + list.length : '0 users') + '</span><div class="flex gap-2">' + ui.btn('Previous', { size: 'sm', disabled: st.page === 0, data: 'data-page="-1"' }) + ui.btn('Next', { size: 'sm', disabled: st.page >= pages - 1, data: 'data-page="1"' }) + '</div></div>';
    return {
      html: ui.page({ title: 'Users', subtitle: meta, actions: ui.btn(CF.icon('plus', 'w-4 h-4') + 'Add user', { kind: 'primary', data: 'data-adduser' }) }) +
        '<div class="flex flex-wrap items-center gap-2 mb-3"><div class="relative w-full sm:w-64"><span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-mute">' + CF.icon('search', 'w-4 h-4') + '</span><input class="cf-input" style="padding-left:2rem;height:36px" data-q placeholder="Search name or email" value="' + esc(st.q) + '"></div>' +
        chips + (nFilters ? '<button type="button" data-clear class="h-9 px-2 text-[13px] font-medium text-mute hover:text-slate-950">Clear</button>' : '') + '</div>' +
        bulk + tbl + pager,
      mount: function (app) {
        app.querySelectorAll('[data-usel]').forEach(function (c) { c.addEventListener('click', function (e) { e.stopPropagation(); }); c.addEventListener('change', function () { if (c.checked) st.sel[c.getAttribute('data-usel')] = 1; else delete st.sel[c.getAttribute('data-usel')]; CF.render(); }); });
        var sa = app.querySelector('[data-uselall]'); if (sa) sa.addEventListener('change', function () { slice.forEach(function (u) { if (sa.checked) st.sel[u.id] = 1; else delete st.sel[u.id]; }); CF.render(); });
        app.querySelectorAll('[data-ubulk]').forEach(function (b) { b.addEventListener('click', function () {
          var k = b.getAttribute('data-ubulk'), ids = Object.keys(st.sel), sel = users.filter(function (u) { return st.sel[u.id]; });
          function done(msg) { st.sel = {}; CF.save(); CF.render(); if (msg) CF.toast(msg); }
          function audit(a, t) { if (CF.adminData) CF.adminData().audit.unshift({ id: 'au' + Date.now(), at: new Date().toISOString(), actor: CF.me().email, role: 'Admin', action: a, target: t, ip: '203.0.113.24' }); }
          if (k === 'clear') { done(); return; }
          if (k === 'export') { var rows = [['Name', 'Email', 'Role', 'Plan', 'Status', 'Transactions', 'Created']].concat(sel.map(function (u) { return [u.firstName + ' ' + u.lastName, u.email, u.role, u.plan, u.enabled ? 'Active' : 'Suspended', u.transactions, u.createdAt]; })); var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.map(function (r) { return r.map(function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\n')], { type: 'text/csv' })); a.download = 'users.csv'; a.click(); audit('Exported users', ids.length + ' users'); done('Exported ' + ids.length + ' users'); return; }
          if (k === 'plan') { CF.menu(b, [{ header: 'Change plan for ' + ids.length }].concat(CF.db.plans.map(function (pl) { return { label: pl.name, onClick: function () { CF.confirm('Move ' + ids.length + ' users to ' + pl.name + '?', 'Billing changes are prorated through Paddle.', 'Change plan', function () { sel.forEach(function (u) { u.plan = pl.id; }); audit('Changed plan in bulk', ids.length + ' users → ' + pl.name); done('Plan changed'); }); } }; })), { alignLeft: true }); return; }
          if (k === 'tag') { popover(b, '<div class="p-3 w-60"><input data-btv class="cf-input" placeholder="e.g. Beta" style="height:34px"><div class="mt-2 flex justify-end">' + ui.btn('Add tag', { size: 'sm', kind: 'primary', data: 'data-btok' }) + '</div></div>', function (el, close) { var i = el.querySelector('[data-btv]'); i.focus(); el.querySelector('[data-btok]').addEventListener('click', function () { var v = i.value.trim(); if (!v) return; var T = CF.admin2().userTags; ids.forEach(function (id) { T[id] = T[id] || []; if (T[id].indexOf(v) < 0) T[id].push(v); }); audit('Tagged users', ids.length + ' users · ' + v); close(); done('Tag added'); }); }); return; }
          if (k === 'message') { CF.go('/admin/messages'); CF.toast('Create a message, then choose the audience'); return; }
          if (k === 'suspend') { var mine = ids.indexOf(CF.me().id) >= 0; CF.confirm('Suspend ' + (mine ? ids.length - 1 : ids.length) + ' users?', (mine ? 'Your own account is skipped. ' : '') + 'They cannot sign in and their syncs pause.', 'Suspend', function () { sel.forEach(function (u) { if (u.id !== CF.me().id) u.enabled = false; }); audit('Suspended users in bulk', ids.length + ' users'); done('Users suspended'); }, true); }
        }); });
        var q = app.querySelector('[data-q]');
        q.addEventListener('input', function () { st.q = q.value; st.page = 0; var pos = q.selectionStart; CF.render(); var nq = document.querySelector('[data-q]'); nq.focus(); nq.setSelectionRange(pos, pos); });
        app.querySelectorAll('[data-href]').forEach(function (r) { r.addEventListener('click', function () { location.hash = r.getAttribute('data-href').slice(1); }); });
        app.querySelectorAll('[data-page]').forEach(function (b) { b.addEventListener('click', function () { st.page += Number(b.getAttribute('data-page')); CF.render(); }); });
        var cl = app.querySelector('[data-clear]'); if (cl) cl.addEventListener('click', function () { st.role = st.status = st.plan = st.source = ''; st.page = 0; CF.render(); });
        app.querySelectorAll('[data-uchip]').forEach(function (b) {
          b.addEventListener('click', function () {
            var f = USER_FILTERS.find(function (x) { return x.key === b.getAttribute('data-uchip'); });
            var opts = [['', 'Any']].concat(filterOptions(f));
            popover(b, '<div class="px-3 pt-3 pb-1 text-[12px] font-semibold uppercase tracking-wider text-mute">' + f.label + '</div><div class="p-1.5">' + opts.map(function (o) {
              return '<label class="flex items-center gap-2.5 px-1.5 py-1.5 rounded hover:bg-wash cursor-pointer"><input type="radio" name="uf" value="' + o[0] + '" class="accent-slate-900"' + (st[f.key] === o[0] ? ' checked' : '') + '><span class="text-slate-950">' + esc(o[1]) + '</span></label>';
            }).join('') + '</div>', function (el, close) {
              el.querySelectorAll('input[name="uf"]').forEach(function (r) { r.addEventListener('change', function () { st[f.key] = r.value; st.page = 0; close(); CF.render(); }); });
            });
          });
        });
        app.querySelector('[data-adduser]').addEventListener('click', addUserDrawer);
        if (openAdd) setTimeout(addUserDrawer, 0);
      }
    };
  }

  CF.route('/admin/users', function () { return usersPage(false); }, { layout: 'app', auth: true, admin: true, group: 'Admin', title: 'Users' });
  CF.route('/admin/users/new', function () { return usersPage(true); }, { layout: 'app', auth: true, admin: true, group: 'Admin', title: 'Add user' });

  CF.route('/admin/users/:id', function (params) {
    var u = CF.db.users.find(function (x) { return x.id === params.id; });
    if (!u) return ui.page({ title: 'User not found', crumbs: [['Users', '#/admin/users'], ['Not found']] }) + ui.empty('This user does not exist', 'They may have been deleted.', ui.btn('Back to users', { href: '#/admin/users' }));
    var me = CF.me(), self = u.id === me.id;
    var lastAdmin = u.role === 'ADMIN' && u.enabled && adminCount() <= 1;
    var lockReason = self ? 'You cannot suspend, demote or delete your own account.' : lastAdmin ? 'This is the only active admin.' : '';
    var lockShort = self ? 'Your own account' : lastAdmin ? 'Only active admin' : '';
    var plan = CF.plan(u.plan) || CF.plan('FREE');
    var tx = u.id === CF.db.currentUserId ? CF.usage() : u.transactions;
    var accs = u.id === CF.db.currentUserId ? CF.db.accounts.length : u.wallets;
    var pct = Math.round(tx / plan.limit * 100);
    var profile = ui.kv([
      ['Email', esc(u.email)],
      ['Role', u.role === 'ADMIN' ? 'Admin' : 'User'],
      ['Status', userStatus(u)],
      ['Sign-in method', u.source === 'GOOGLE' ? 'Google' : 'Email & password'],
      ['Country', esc(u.jurisdiction || '—')],
      ['Created', CF.date(u.createdAt)],
      ['Last sign-in', u.lastLogin ? CF.dateTime(u.lastLogin) : 'Never']
    ], { boxed: true });
    var usage = ui.kv([
      ['Plan', esc(plan.name) + ' <span class="text-mute">· ' + CF.money(plan.price, { whole: true }) + ' / year</span>'],
      ['Transactions', '<span class="num">' + CF.int(tx) + ' of ' + CF.int(plan.limit) + '</span><div class="mt-1.5 max-w-[220px]">' + ui.progress(pct, pct >= 100 ? 'bad' : pct >= 90 ? 'warn' : null) + '</div>'],
      ['Connected accounts', '<span class="num">' + CF.int(accs) + '</span>']
    ], { boxed: true });
    var actions = ui.btn(DOTS, { data: 'data-user-more', title: 'More actions', cls: 'px-2.5' }) + ui.btn('Edit user', { kind: 'primary', data: 'data-edit' });
    return {
      html: ui.page({ title: esc(u.firstName + ' ' + u.lastName), subtitle: esc(u.email), crumbs: [['Users', '#/admin/users'], [u.firstName + ' ' + u.lastName]], actions: actions }) +
        (!u.enabled ? '<div class="mb-6">' + ui.banner('bad', 'Suspended. The user cannot sign in and syncs are paused.') + '</div>' : '') +
        '<div class="grid lg:grid-cols-2 gap-8"><div>' + ui.section('Profile') + profile + '</div><div>' + ui.section('Subscription & usage') + usage + '</div></div>' + (CF.adminUserExtras ? CF.adminUserExtras.html(u) : ''),
      mount: function (app) {
        if (CF.adminUserExtras) CF.adminUserExtras.mount(app, u);
        app.querySelector('[data-edit]').addEventListener('click', function () {
          CF.drawer({
            title: 'Edit user', subtitle: esc(u.email),
            body: '<form data-eu class="space-y-4" novalidate><div class="grid sm:grid-cols-2 gap-3">' + ui.field('First name', ui.input('firstName', { value: u.firstName })) + ui.field('Last name', ui.input('lastName', { value: u.lastName })) + '</div>' +
              ui.field('Email', ui.input('email', { type: 'email', value: u.email })) + ui.field('Plan', ui.select('plan', CF.db.plans.map(function (p) { return { value: p.id, label: p.name }; }), u.plan)) +
              ui.field('Country', ui.select('jurisdiction', ['US', 'CA', 'GB', 'DE', 'FR', 'SE'], u.jurisdiction)) + '<p class="hidden text-[12px] text-red-700" data-eu-err></p></form>',
            footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Save changes', { kind: 'primary', data: 'data-eu-save' }),
            mount: function (box, close) {
              box.querySelector('[data-eu-save]').addEventListener('click', function () {
                var d = CF.formData(box.querySelector('[data-eu]')), e = box.querySelector('[data-eu-err]');
                var msg = !d.firstName.trim() || !d.lastName.trim() ? 'Name is required.' : !EMAIL_RE.test(d.email) ? 'Enter a valid email address.' : CF.db.users.some(function (x) { return x.id !== u.id && x.email.toLowerCase() === d.email.trim().toLowerCase(); }) ? 'Another user already uses this email.' : '';
                if (msg) { e.textContent = msg; e.classList.remove('hidden'); return; }
                u.firstName = d.firstName.trim(); u.lastName = d.lastName.trim(); u.email = d.email.trim(); u.plan = d.plan; u.jurisdiction = d.jurisdiction;
                CF.save(); close(); CF.render(); CF.toast('User updated');
              });
            }
          });
        });
        function changeRole() {
          if (u.role === 'ADMIN' && lockReason) return;
          var to = u.role === 'ADMIN' ? 'USER' : 'ADMIN';
          var prev = u.role;
          u.role = to; CF.save(); CF.render();
          if (CF.toastUndo) CF.toastUndo(to === 'ADMIN' ? 'Made admin' : 'Admin role removed', function () { u.role = prev; CF.save(); CF.render(); }); else CF.toast('Role updated');
        }
        function toggleSuspend() {
          if (u.enabled && lockReason) return;
          if (!u.enabled) { u.enabled = true; CF.save(); CF.render(); CF.toast('User reactivated'); return; }
          CF.confirm('Suspend ' + esc(u.firstName + ' ' + u.lastName) + '?', 'They are signed out everywhere until reactivated. Data is kept.', 'Suspend', function () { u.enabled = false; CF.save(); CF.render(); CF.toast('User suspended', 'warn'); }, true);
        }
        function del() {
          if (lockReason) return;
          dialog({
            title: 'Delete ' + esc(u.firstName + ' ' + u.lastName) + '?', danger: true, confirmLabel: 'Delete user',
            body: ui.field('Type <strong>' + esc(u.email) + '</strong> to confirm', '<input class="cf-input" data-dc autocomplete="off">') + '<p class="hidden mt-1 text-[12px] text-red-700" data-dc-err>The email does not match.</p>',
            onConfirm: function (box) {
              if (box.querySelector('[data-dc]').value.trim() !== u.email) { box.querySelector('[data-dc-err]').classList.remove('hidden'); return false; }
              CF.db.users = CF.db.users.filter(function (x) { return x.id !== u.id; }); CF.save(); CF.go('/admin/users'); CF.toast('User deleted');
            }
          });
        }
        var more = app.querySelector('[data-user-more]');
        more.addEventListener('click', function () {
          CF.menu(more, [
            { label: u.role === 'ADMIN' ? 'Make user' : 'Make admin', meta: u.role === 'ADMIN' && lockReason ? lockShort : '', disabled: u.role === 'ADMIN' && !!lockReason, onClick: changeRole },
            { label: u.enabled ? 'Suspend account' : 'Reactivate account', meta: u.enabled && lockReason ? lockShort : '', disabled: u.enabled && !!lockReason, onClick: toggleSuspend },
            { label: 'View as this user', disabled: u.id === CF.me().id, meta: u.id === CF.me().id ? 'You' : '', onClick: function () {
              CF.drawer({ eyebrow: 'Support session', title: 'View as ' + esc(u.firstName + ' ' + u.lastName),
                body: '<p class="text-[13px] text-slate-700">You see their workspace read-only. Nothing can be changed. The session and its reason are recorded in the audit log and shown to the user in their activity.</p><div class="mt-4">' + ui.field('Reason', '<select data-imp-r class="cf-input"><option value="">Choose a reason</option><option>Support ticket</option><option>Investigating a sync failure</option><option>Checking a calculation</option><option>User asked for help on a call</option></select>') + '</div><div class="mt-3">' + ui.field('Ticket or note', '<input data-imp-n class="cf-input" placeholder="e.g. T-1042">') + '</div><p data-imp-err class="hidden mt-2 text-[13px] text-red-700">Choose a reason.</p>',
                footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn('Start session', { kind: 'primary', data: 'data-imp-go' }),
                mount: function (box, close) { box.querySelector('[data-imp-go]').addEventListener('click', function () { var r = box.querySelector('[data-imp-r]').value; if (!r) { box.querySelector('[data-imp-err]').classList.remove('hidden'); return; } var n = box.querySelector('[data-imp-n]').value.trim(); close(); CF.startImpersonation(u, r + (n ? ' (' + n + ')' : '')); }); }
              });
            } },
            '-',
            { label: 'Delete user', danger: true, meta: lockReason ? lockShort : '', disabled: !!lockReason, onClick: del }
          ]);
        });
      }
    };
  }, { layout: 'app', auth: true, admin: true, group: 'Admin', title: 'User', sampleId: 'u2' });

  function annStatus(a) {
    if (!a.active) return ui.status('Inactive', 'muted');
    if (a.expiresAt && Date.parse(a.expiresAt) < Date.parse(CF.NOW)) return ui.status('Expired', 'muted');
    return ui.status('Showing', 'good');
  }
  function annDrawer(a) {
    var isNew = !a;
    a = a || { message: '', type: 'INFO', active: true, expiresAt: '' };
    CF.drawer({
      title: isNew ? 'New announcement' : 'Edit announcement',
      body: '<form data-an class="space-y-4" novalidate>' + ui.field('Message', '<textarea class="cf-input" name="message" rows="4" maxlength="240">' + esc(a.message) + '</textarea>', '240 characters max.') +
        ui.field('Type', ui.select('type', [{ value: 'INFO', label: 'Information' }, { value: 'WARNING', label: 'Warning' }], a.type)) +
        (CF.annAudienceField ? CF.annAudienceField(a) : '') + ui.field('Expires', '<input class="cf-input" type="date" name="expiresAt" value="' + (a.expiresAt ? a.expiresAt.slice(0, 10) : '') + '">', 'Optional') +
        '<label class="flex items-center gap-3 text-[14px]"><input type="checkbox" name="active" class="accent-slate-900"' + (a.active ? ' checked' : '') + '><span class="text-slate-950">Show now</span></label><p class="hidden text-[12px] text-red-700" data-an-err></p></form>',
      footer: ui.btn('Cancel', { data: 'data-close' }) + ui.btn(isNew ? 'Publish' : 'Save changes', { kind: 'primary', data: 'data-an-save' }),
      mount: function (box, close) {
        box.querySelector('[data-an-save]').addEventListener('click', function () {
          var f = box.querySelector('[data-an]'), d = CF.formData(f);
          if (!(d.message || '').trim()) { var e = box.querySelector('[data-an-err]'); e.textContent = 'Message is required.'; e.classList.remove('hidden'); return; }
          var active = f.querySelector('[name="active"]').checked;
          if (isNew) { a = { id: CF.uid('n'), createdAt: CF.NOW, startsAt: CF.NOW }; CF.db.announcements.unshift(a); }
          a.message = d.message.trim(); a.type = d.type; a.expiresAt = d.expiresAt ? d.expiresAt + 'T00:00:00Z' : null; if (CF.annAudienceRead) a.audience = CF.annAudienceRead(f);
          if (active && !a.active) a.startsAt = CF.NOW;
          a.active = active;
          if (active) CF.db.ui.dismissedAnnouncement = false;
          CF.save(); close(); CF.render(); CF.toast(isNew ? 'Announcement published' : 'Announcement saved');
        });
      }
    });
  }

  CF.route('/admin/announcements', function () {
    ensure();
    var list = CF.db.announcements;
    var showing = list.filter(function (a) { return a.active; }).length;
    var tbl = ui.table({
      columns: [
        { label: 'Message', render: function (a) { return '<span class="block text-slate-950 max-w-md">' + esc(a.message) + '</span>'; } },
        { label: 'Type', render: function (a) { return a.type === 'WARNING' ? ui.tag('Warning', 'warn') : ui.tag('Information', 'neutral'); } },
        { label: 'Audience', render: function (a) { return '<span class="whitespace-nowrap text-slate-700">' + esc(CF.annAudienceText ? CF.annAudienceText(a) : 'Everyone') + '</span>'; } },
        { label: 'Status', render: annStatus },
        { label: 'Starts', render: function (a) { return '<span class="whitespace-nowrap">' + CF.date(a.startsAt) + '</span>'; } },
        { label: 'Expires', render: function (a) { return '<span class="whitespace-nowrap">' + (a.expiresAt ? CF.date(a.expiresAt) : 'No end date') + '</span>'; } },
        menuCol('data-an-row')
      ],
      rows: list, minW: '880px', rowCls: function () { return 'group'; }, rowAttrs: function (a) { return 'data-an-open="' + a.id + '"'; }, empty: 'No announcements yet.'
    });
    return {
      html: ui.page({ title: 'Announcements', subtitle: CF.int(list.length) + ' announcements · ' + CF.int(showing) + ' showing', actions: ui.btn(CF.icon('plus', 'w-4 h-4') + 'New announcement', { kind: 'primary', data: 'data-an-new' }) }) + tbl,
      mount: function (app) {
        app.querySelector('[data-an-new]').addEventListener('click', function () { annDrawer(null); });
        function find(id) { return list.find(function (x) { return x.id === id; }); }
        function toggleAn(a) { a.active = !a.active; if (a.active) { a.startsAt = CF.NOW; CF.db.ui.dismissedAnnouncement = false; } CF.save(); CF.render(); CF.toast(a.active ? 'Announcement is showing' : 'Announcement turned off'); }
        function delAn(id) { CF.confirm('Delete this announcement?', 'It stops showing immediately.', 'Delete', function () { CF.db.announcements = CF.db.announcements.filter(function (x) { return x.id !== id; }); CF.save(); CF.render(); CF.toast('Announcement deleted'); }, true); }
        app.querySelectorAll('tr[data-an-open]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; annDrawer(find(tr.getAttribute('data-an-open'))); }); });
        app.querySelectorAll('[data-an-row]').forEach(function (btn) {
          btn.addEventListener('click', function (ev) {
            ev.stopPropagation();
            var a = find(btn.getAttribute('data-an-row'));
            CF.menu(btn, [
              { label: 'Edit announcement', onClick: function () { annDrawer(a); } },
              { label: a.active ? 'Turn off' : 'Show now', onClick: function () { toggleAn(a); } },
              '-',
              { label: 'Delete announcement', danger: true, onClick: function () { delAn(a.id); } }
            ]);
          });
        });
      }
    };
  }, { layout: 'app', auth: true, admin: true, group: 'Admin', title: 'Announcements' });

  var ops = { status: '', type: '', auto: false, timer: null };
  var JOB_STATUS = { RUNNING: ['Running', 'info'], QUEUED: ['Queued', 'muted'], COMPLETED: ['Completed', 'good'], FAILED: ['Failed', 'bad'] };
  function fmtDur(s) { if (s == null) return '—'; if (s < 60) return s + 's'; return Math.floor(s / 60) + 'm ' + (s % 60) + 's'; }
  function opsTick() {
    if (CF.path() !== '/admin/ops') { clearInterval(ops.timer); ops.timer = null; ops.auto = false; return; }
    var changed = false;
    CF.db.syncJobs.forEach(function (j) {
      if (j.status === 'RUNNING') { j.progress = Math.min(100, j.progress + 7); changed = true; if (j.progress >= 100) { j.status = 'COMPLETED'; j.durationSec = Math.round((Date.now() - (j._t || Date.now())) / 1000) + 60; } }
    });
    if (changed) { CF.save(); CF.render(); }
  }
  function retry(j) {
    j.status = 'QUEUED'; j.error = null; j.progress = 0; j.startedAt = null; CF.save(); CF.render(); CF.toast('Retry queued for ' + j.account);
    setTimeout(function () { j.status = 'RUNNING'; j.startedAt = CF.NOW; j._t = Date.now(); j.progress = 15; CF.save(); if (CF.path() === '/admin/ops') CF.render(); CF.toast(j.account + ' sync started'); }, 1200);
    setTimeout(function () { j.status = 'COMPLETED'; j.progress = 100; j.durationSec = 42; CF.save(); if (CF.path() === '/admin/ops') CF.render(); CF.toast(j.account + ' sync completed'); }, 3600);
  }

  var JOB_TYPE = { ACCOUNT_SYNC: 'Account sync', PRICE_ENRICHMENT: 'Price enrichment' };
  function jobDrawer(j) {
    var s = JOB_STATUS[j.status] || [j.status, 'neutral'];
    CF.drawer({
      eyebrow: 'Sync job · ' + esc(j.id), title: esc(j.account) + ' · ' + JOB_TYPE[j.type],
      body: ui.kv([['Status', ui.status(s[0], s[1])], ['User', esc(j.user)], ['Account', esc(j.account)], ['Started', j.startedAt ? CF.dateTime(j.startedAt) : '—'], ['Duration', fmtDur(j.durationSec)], ['Progress', (j.progress || 0) + '%'], ['Job ID', '<span class="font-mono text-[13px]">' + esc(j.id) + '</span>']]) +
        (j.error ? '<h3 class="text-[14px] font-semibold text-slate-950 mt-7 mb-2">Error</h3><pre class="whitespace-pre-wrap text-[13px] text-red-700 bg-wash border border-line rounded p-3">' + esc(j.error) + '</pre>' : ''),
      footer: ui.btn('Close', { data: 'data-close' }) + (j.status === 'FAILED' ? ui.btn('Retry job', { kind: 'primary', data: 'data-dretry' }) : ''),
      mount: function (box, close) { var r = box.querySelector('[data-dretry]'); if (r) r.addEventListener('click', function () { close(); retry(j); }); }
    });
  }

  CF.route('/admin/ops', function (p, q) {
    q = q || {};
    var jobs = CF.db.syncJobs;
    var status = JOB_STATUS[q.status] ? q.status : '';
    var type = JOB_TYPE[q.type] ? q.type : '';
    var list = jobs.filter(function (j) { return (!status || j.status === status) && (!type || j.type === type); });
    var done = jobs.filter(function (j) { return j.durationSec != null; });
    var avg = done.length ? Math.round(done.reduce(function (s, j) { return s + j.durationSec; }, 0) / done.length) : null;
    var count = function (st) { return jobs.filter(function (j) { return j.status === st; }).length; };
    var figs = ui.figures([
      { label: 'Running', value: CF.int(count('RUNNING')) },
      { label: 'Queued', value: CF.int(count('QUEUED')) },
      { label: 'Failed (24h)', value: CF.int(jobs.filter(function (j) { return j.status === 'FAILED' && Date.parse(CF.NOW) - Date.parse(j.startedAt || CF.NOW) < 86400000 * 3; }).length), tone: count('FAILED') ? 'loss' : null },
      { label: 'Average duration', value: fmtDur(avg) }
    ]);
    function href(st, ty) { var qs = [st ? 'status=' + st : '', ty ? 'type=' + ty : ''].filter(Boolean).join('&'); return '#/admin/ops' + (qs ? '?' + qs : ''); }
    var tabs = ui.tabs([{ key: '', label: 'All', count: jobs.length }].concat(['RUNNING', 'QUEUED', 'FAILED', 'COMPLETED'].map(function (st) { return { key: st, label: JOB_STATUS[st][0], count: count(st) }; })).map(function (t) { t.href = href(t.key, type); return t; }), status);

    var chip = '<button type="button" data-typechip class="inline-flex items-center gap-1.5 h-9 px-3 rounded border text-[13px] whitespace-nowrap bg-white ' + (type ? 'border-slate-400' : 'border-line hover:border-slate-400') + '"><span class="text-mute">Job type</span><span class="font-medium text-slate-950">' + (type ? JOB_TYPE[type] : 'All') + '</span>' + CF.icon('chevron', 'w-3.5 h-3.5 text-mute') + '</button>';
    var bar = '<div class="flex flex-wrap items-center gap-2 mb-3">' + chip + (type ? '<a href="' + href(status, '') + '" class="h-9 px-2 inline-flex items-center text-[13px] font-medium text-mute hover:text-slate-950">Clear</a>' : '') +
      '<span class="ml-auto text-[13px] text-mute">' + (ops.auto ? 'Refreshing every 2 seconds' : 'Updated ' + new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })) + '</span></div>';

    var tbl = ui.table({
      minW: '900px',
      columns: [
        { label: 'Job', render: function (j) { return '<span class="block font-medium text-slate-950 whitespace-nowrap">' + JOB_TYPE[j.type] + '</span><span class="block text-[12px] text-mute whitespace-nowrap">' + (j.account && j.account !== '—' ? esc(j.account) : 'All assets') + '</span>'; } },
        { label: 'User', render: function (j) { return '<span class="block text-slate-950 whitespace-nowrap">' + esc(j.user) + '</span><span class="block text-[12px] text-mute font-mono">' + esc(j.id) + '</span>'; } },
        { label: 'Status', width: '300px', render: function (j) {
          var st = JOB_STATUS[j.status] || [j.status, 'neutral'];
          var sub = j.status === 'RUNNING' ? '<span class="mt-1.5 flex items-center gap-2 w-40"><span class="flex-1">' + ui.progress(j.progress) + '</span><span class="text-[12px] text-mute num">' + j.progress + '%</span></span>'
            : j.status === 'FAILED' && j.error ? '<span class="block mt-0.5 text-[12px] text-red-700 truncate max-w-[280px]" title="' + esc(j.error) + '">' + esc(j.error) + '</span>'
            : j.status === 'QUEUED' ? '<span class="block mt-0.5 text-[12px] text-mute">Waiting for a worker</span>'
            : '<span class="block mt-0.5 text-[12px] text-mute">No errors</span>';
          return '<span class="block whitespace-nowrap">' + ui.status(st[0], st[1]) + '</span>' + sub;
        } },
        { label: 'Started', render: function (j) { return j.startedAt ? '<span class="block whitespace-nowrap text-slate-700">' + esc(CF.ago(j.startedAt)) + '</span><span class="block text-[12px] text-mute whitespace-nowrap">' + CF.dateTime(j.startedAt) + '</span>' : '<span class="text-mute">Not started</span>'; } },
        { label: 'Duration', align: 'right', render: function (j) { return '<span class="text-slate-950">' + (j.durationSec == null ? '<span class="text-mute">—</span>' : fmtDur(j.durationSec)) + '</span>'; } },
        menuCol('data-job')
      ],
      rows: list, rowCls: function () { return 'group'; }, empty: 'No jobs match these filters.',
      rowAttrs: function (j) { return 'data-jobrow="' + esc(j.id) + '"'; },
      footer: list.length ? '<tr><td colspan="6" class="px-3 py-2 text-[13px]">' + list.length + (list.length === 1 ? ' job' : ' jobs') + '</td></tr>' : ''
    });
    var actions = '<label class="flex items-center gap-2 h-9 px-3 rounded border border-line bg-white text-[13px] text-slate-700 cursor-pointer">' + toggle('auto', ops.auto) + '<span>Auto-refresh</span></label>';
    return {
      html: ui.page({ title: 'Sync operations', subtitle: CF.int(jobs.length) + ' jobs across all users', actions: actions }) +
        figs + '<div class="mt-8">' + tabs + '</div><div class="mt-4">' + bar + tbl + '</div>',
      mount: function (app) {
        var tc = app.querySelector('[data-typechip]');
        tc.addEventListener('click', function () {
          CF.menu(tc, [{ label: 'All job types', onClick: function () { location.hash = href(status, '').slice(1); } }].concat(Object.keys(JOB_TYPE).map(function (k) {
            return { label: JOB_TYPE[k], meta: CF.int(jobs.filter(function (j) { return j.type === k; }).length), onClick: function () { location.hash = href(status, k).slice(1); } };
          })));
        });
        app.querySelectorAll('tr[data-jobrow]').forEach(function (tr) { tr.addEventListener('click', function (e) { if (e.target.closest('button')) return; jobDrawer(CF.db.syncJobs.find(function (x) { return x.id === tr.getAttribute('data-jobrow'); })); }); });
        app.querySelectorAll('[data-job]').forEach(function (b) {
          b.addEventListener('click', function (ev) {
            ev.stopPropagation();
            var j = CF.db.syncJobs.find(function (x) { return x.id === b.getAttribute('data-job'); });
            CF.menu(b, [
              { label: 'View details', onClick: function () { jobDrawer(j); } },
              { label: 'Retry job', meta: j.status === 'FAILED' ? '' : 'Only failed jobs', disabled: j.status !== 'FAILED', onClick: function () { retry(j); } },
              { label: 'Copy job ID', onClick: function () { CF.copy(j.id); } }
            ]);
          });
        });
        var auto = app.querySelector('input[name="auto"]');
        auto.addEventListener('change', function () {
          ops.auto = auto.checked;
          if (ops.timer) { clearInterval(ops.timer); ops.timer = null; }
          if (ops.auto) { ops.timer = setInterval(opsTick, 2000); CF.toast('Auto-refresh on'); } else CF.toast('Auto-refresh off');
          CF.render();
        });
      }
    };
  }, { layout: 'app', auth: true, admin: true, group: 'Admin', title: 'Sync operations' });
})();
