(function () {
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var RULES = [
    { id: 'length', label: 'At least 8 characters', test: function (p) { return p.length >= 8; } },
    { id: 'upper', label: 'One uppercase letter', test: function (p) { return /[A-Z]/.test(p); } },
    { id: 'lower', label: 'One lowercase letter', test: function (p) { return /[a-z]/.test(p); } },
    { id: 'number', label: 'One number', test: function (p) { return /[0-9]/.test(p); } },
    { id: 'special', label: 'One special character', test: function (p) { return /[^A-Za-z0-9]/.test(p); } }
  ];

  var googleIcon = '<svg class="w-[18px] h-[18px]" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

  function card(inner) { return '<div class="bg-white border border-line rounded p-6 sm:p-8">' + inner + '</div>'; }
  function head(title, sub) { return '<h1 class="font-head text-[24px] font-bold tracking-tight text-slate-950">' + title + '</h1><p class="mt-1.5 text-[14px] text-mute">' + sub + '</p>'; }
  function googleBtn(label) { return '<button type="button" data-google class="mt-6 w-full inline-flex items-center justify-center gap-2.5 border border-line hover:border-slate-400 bg-white text-slate-950 text-[14px] font-medium px-4 py-2.5 rounded">' + googleIcon + label + '</button>'; }
  function divider() { return '<div class="my-6 flex items-center gap-3 text-[12px] text-mute"><span class="flex-1 h-px bg-line"></span>or<span class="flex-1 h-px bg-line"></span></div>'; }
  function err(name) { return '<p data-err="' + name + '" class="hidden mt-1 text-[12px] text-red-600"></p>'; }
  function alertBox() { return '<div data-alert class="hidden mb-4 border border-red-200 bg-red-50 text-red-700 text-[13px] rounded px-3 py-2.5"></div>'; }
  function footLink(text, label, href) { return '<p class="mt-6 text-center text-[14px] text-mute">' + text + ' <a href="' + href + '" class="font-medium text-em hover:text-em-dark">' + label + '</a></p>'; }

  function pwField(name, label, placeholder) {
    return '<label class="block"><span class="cf-label">' + label + '</span><div class="relative">' +
      '<input class="cf-input pr-16" name="' + name + '" type="password" placeholder="' + CF.esc(placeholder) + '" autocomplete="' + (name === 'password' && label === 'Password' ? 'current-password' : 'new-password') + '">' +
      '<button type="button" data-showpw="' + name + '" class="absolute right-2 top-1/2 -translate-y-1/2 text-[12px] font-medium text-mute hover:text-slate-950 px-2 py-1" aria-label="Show password">Show</button></div>' + err(name) + '</label>';
  }
  function reqList() {
    return '<div class="mt-2 border border-line rounded bg-wash px-3 py-2.5"><p class="text-[12px] font-semibold text-slate-700 mb-1.5">Password must contain:</p><ul class="grid sm:grid-cols-2 gap-x-4 gap-y-1 text-[12px]">' +
      RULES.map(function (r) { return '<li data-rule="' + r.id + '" class="flex items-center gap-1.5 text-mute"><span class="w-3.5 h-3.5 rounded-full border border-slate-300 inline-flex items-center justify-center text-[9px]"></span>' + r.label + '</li>'; }).join('') + '</ul></div>';
  }
  function paintRules(root, pw) {
    RULES.forEach(function (r) {
      var li = root.querySelector('[data-rule="' + r.id + '"]'); if (!li) return;
      var ok = r.test(pw), dot = li.firstChild;
      li.className = 'flex items-center gap-1.5 ' + (ok ? 'text-em-dark' : 'text-mute');
      dot.className = 'w-3.5 h-3.5 rounded-full inline-flex items-center justify-center text-[9px] ' + (ok ? 'bg-em text-white border border-em' : 'border border-slate-300');
      dot.innerHTML = ok ? '<svg class="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3.5" d="M5 13l4 4L19 7"/></svg>' : '';
    });
  }
  function strong(pw) { return RULES.every(function (r) { return r.test(pw); }); }

  function setErr(root, name, msg) {
    var p = root.querySelector('[data-err="' + name + '"]'), input = root.querySelector('[name="' + name + '"]');
    if (p) { p.textContent = msg || ''; p.classList.toggle('hidden', !msg); }
    if (input) { input.style.borderColor = msg ? '#DC2626' : ''; }
    return !msg;
  }
  function showAlert(root, msg) { var a = root.querySelector('[data-alert]'); a.textContent = msg || ''; a.classList.toggle('hidden', !msg); }
  function busy(btn, label) { btn.disabled = true; btn.dataset.label = btn.innerHTML; btn.innerHTML = label; btn.classList.add('opacity-70'); }
  function idle(btn) { btn.disabled = false; btn.innerHTML = btn.dataset.label; btn.classList.remove('opacity-70'); }

  function bindCommon(root, onGoogle) {
    root.addEventListener('click', function (e) {
      var s = e.target.closest('[data-showpw]');
      if (s) {
        var i = root.querySelector('[name="' + s.getAttribute('data-showpw') + '"]');
        var show = i.type === 'password'; i.type = show ? 'text' : 'password';
        s.textContent = show ? 'Hide' : 'Show'; s.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      }
      var g = e.target.closest('[data-google]');
      if (g && onGoogle) { busy(g, 'Authenticating...'); setTimeout(onGoogle, 600); }
    });
  }

  CF.route('/auth/login', function (params, query) {
    var html = card(head('Welcome back', 'Log in to your account to continue managing your assets securely.') +
      googleBtn('Sign in with Google') + divider() + alertBox() +
      '<form data-form novalidate class="space-y-4">' +
      '<label class="block"><span class="cf-label">Email address</span>' + CF.input('email', { type: 'email', placeholder: 'your.email@example.com', attrs: 'autocomplete="email"' }) + err('email') + '</label>' +
      '<div>' + pwField('password', 'Password', '••••••••') + '<div class="mt-2 text-right"><a href="#/auth/forgot-password" class="text-[13px] font-medium text-em hover:text-em-dark">Forgot password?</a></div></div>' +
      CF.btn('Log In', { type: 'submit', cls: 'w-full py-2.5', data: 'data-submit' }) + '</form>' +
      footLink("Don't have an account?", 'Sign up', '#/auth/signup')) +
      '<p class="mt-4 text-center text-[12px] text-mute">Prototype: any email and password signs you in as the demo user.</p>';
    return {
      html: html,
      mount: function (app) {
        var finish = function () { CF.login('u1'); CF.toast('Welcome back, ' + CF.me().firstName); CF.go(query.returnUrl || '/overview'); };
        var done = function () {
          var sec = CF.db.security;
          if (!sec || !sec.twoFactor) { finish(); return; }
          var cardEl = app.querySelector('[data-form]').parentElement;
          var useCode = false;
          function paint() {
            cardEl.innerHTML = head('Two-step verification', useCode ? 'Enter one of the recovery codes you saved when you turned on two-step verification.' : 'Open your authenticator app and enter the 6-digit code for CoinFetchr.') + alertBox() +
              '<form data-2fa novalidate class="mt-6 space-y-4"><label class="block"><span class="cf-label">' + (useCode ? 'Recovery code' : 'Code') + '</span><input name="code" class="cf-input ' + (useCode ? 'font-mono' : 'num tracking-[.4em] text-[18px]') + '" ' + (useCode ? 'placeholder="xxxxx-xxxxx"' : 'inputmode="numeric" maxlength="6" placeholder="000000"') + ' autocomplete="one-time-code"></label>' +
              '<label class="flex items-center gap-2 text-[13px] text-slate-700"><input type="checkbox" class="accent-slate-900">Trust this device for 30 days</label>' +
              CF.btn('Verify', { type: 'submit', cls: 'w-full py-2.5' }) + '</form>' +
              '<p class="mt-5 text-center text-[13px]"><button type="button" data-swap class="font-medium text-em hover:text-em-dark">' + (useCode ? 'Use the authenticator app instead' : 'Use a recovery code') + '</button></p>' +
              '<p class="mt-2 text-center text-[13px]"><button type="button" data-lost class="font-medium text-mute hover:text-slate-950">Lost your phone and recovery codes?</button></p>' +
              '<p class="mt-3 text-center text-[12px] text-mute">Prototype: any 6 digits work except 000000.</p>';
            var f2 = cardEl.querySelector('[data-2fa]'); f2.code.focus();
            cardEl.querySelector('[data-swap]').addEventListener('click', function () { useCode = !useCode; paint(); });
            var lost = cardEl.querySelector('[data-lost]'); if (lost && CF.recoveryFlow) lost.addEventListener('click', function () { CF.recoveryFlow(cardEl, (CF.db.users.find(function (x) { return x.id === 'u1'; }) || {}).email || '', paint); });
            f2.addEventListener('submit', function (ev) {
              ev.preventDefault();
              var v = f2.code.value.trim().toLowerCase();
              if (useCode) {
                var hit = (sec.recoveryCodes || []).find(function (c) { return !c.used && c.code === v; });
                if (!hit) { showAlert(cardEl, 'That recovery code is not valid or was already used.'); return; }
                hit.used = true; CF.save(); finish(); CF.toast('Recovery code used · ' + sec.recoveryCodes.filter(function (c) { return !c.used; }).length + ' left'); return;
              }
              if (!/^\d{6}$/.test(v) || v === '000000') { showAlert(cardEl, 'That code is not right. Codes change every 30 seconds.'); return; }
              finish();
            });
          }
          paint();
        };
        bindCommon(app, done);
        var form = app.querySelector('[data-form]');
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var d = CF.formData(form), ok = true;
          showAlert(app, '');
          ok = setErr(app, 'email', !d.email ? 'Email is required.' : !EMAIL_RE.test(d.email) ? 'Please enter a valid email.' : '') && ok;
          ok = setErr(app, 'password', !d.password ? 'Password is required.' : '') && ok;
          if (!ok) return;
          var btn = app.querySelector('[data-submit]'); busy(btn, 'Logging in...');
          setTimeout(function () {
            if (d.password === 'wrong') { idle(btn); showAlert(app, 'Login Failed — Invalid credentials'); return; }
            done();
          }, 600);
        });
      }
    };
  }, { layout: 'auth', guest: true, group: 'Auth', title: 'Log in' });

  CF.route('/auth/signup', function () {
    var html = card(head('Create Account', 'Join CoinFetchr and get started immediately - no extra login step needed') +
      googleBtn('Continue with Google') + divider() + alertBox() +
      '<form data-form novalidate class="space-y-4">' +
      '<div class="grid sm:grid-cols-2 gap-4">' +
      '<label class="block"><span class="cf-label">First Name</span>' + CF.input('firstName', { placeholder: 'Enter your first name', attrs: 'autocomplete="given-name"' }) + err('firstName') + '</label>' +
      '<label class="block"><span class="cf-label">Last Name</span>' + CF.input('lastName', { placeholder: 'Enter your last name', attrs: 'autocomplete="family-name"' }) + err('lastName') + '</label></div>' +
      '<label class="block"><span class="cf-label">Email Address</span>' + CF.input('email', { type: 'email', placeholder: 'your.email@example.com', attrs: 'autocomplete="email"' }) + err('email') + '</label>' +
      '<div>' + pwField('password', 'Password ', 'Create a strong password') + reqList() + '</div>' +
      pwField('confirmPassword', 'Confirm Password', 'Confirm your password') +
      '<label class="flex items-start gap-2.5 text-[13px] text-slate-700"><input type="checkbox" name="terms" class="mt-0.5 accent-[#047857]"><span>I agree to the <a href="#/terms-and-conditions" class="text-em font-medium hover:text-em-dark">Terms of Service</a> and <a href="#/privacy-policy" class="text-em font-medium hover:text-em-dark">Privacy Policy</a>.</span></label>' + err('terms') +
      CF.btn('Create Account &amp; Sign In', { type: 'submit', cls: 'w-full py-2.5', data: 'data-submit' }) + '</form>' +
      footLink('Already have an account?', 'Sign In', '#/auth/login'));
    return {
      html: html,
      mount: function (app) {
        bindCommon(app, function () { CF.login('u1'); CF.toast('Welcome ' + CF.me().firstName); CF.go('/overview'); });
        var form = app.querySelector('[data-form]');
        var pw = form.querySelector('[name="password"]');
        pw.addEventListener('input', function () { paintRules(app, pw.value); });
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var d = CF.formData(form), ok = true;
          showAlert(app, '');
          ok = setErr(app, 'firstName', !d.firstName.trim() ? 'First name is required.' : d.firstName.trim().length < 2 ? 'First name must be at least 2 characters.' : '') && ok;
          ok = setErr(app, 'lastName', !d.lastName.trim() ? 'Last name is required.' : d.lastName.trim().length < 2 ? 'Last name must be at least 2 characters.' : '') && ok;
          ok = setErr(app, 'email', !d.email ? 'Email is required.' : !EMAIL_RE.test(d.email) ? 'Please enter a valid email address.' : '') && ok;
          ok = setErr(app, 'password', !d.password ? 'Password is required.' : d.password.length < 8 ? 'Password must be at least 8 characters.' : !strong(d.password) ? 'Password must meet all requirements above.' : '') && ok;
          ok = setErr(app, 'confirmPassword', !d.confirmPassword ? 'Please confirm your password.' : d.confirmPassword !== d.password ? 'Passwords do not match.' : '') && ok;
          ok = setErr(app, 'terms', !d.terms ? 'You must accept the Terms of Service and Privacy Policy.' : '') && ok;
          if (!ok) { showAlert(app, 'Please fill in all required fields correctly to continue'); return; }
          var email = d.email.trim().toLowerCase();
          if (CF.db.users.some(function (u) { return u.email.toLowerCase() === email; })) {
            setErr(app, 'email', 'An account with this email already exists.');
            showAlert(app, 'Signup Failed — An account with this email already exists.');
            return;
          }
          var btn = app.querySelector('[data-submit]'); busy(btn, 'Creating Account...');
          setTimeout(function () {
            var id = CF.uid('u');
            CF.db.users.push({ id: id, firstName: d.firstName.trim(), lastName: d.lastName.trim(), email: email, role: 'USER', enabled: true, plan: 'FREE', source: 'EMAIL_PASSWORD', jurisdiction: 'US', wallets: 0, transactions: 0, createdAt: new Date().toISOString(), lastLogin: new Date().toISOString() });
            CF.db.session = { userId: id };
            CF.save();
            CF.toast('Account created successfully! Welcome to CoinFetchr');
            CF.go('/overview');
          }, 700);
        });
      }
    };
  }, { layout: 'auth', guest: true, group: 'Auth', title: 'Sign up' });

  CF.route('/auth/forgot-password', function () {
    var html = card(head('Reset Password', "Enter your email address and we'll send you a link to reset your password") +
      '<form data-form novalidate class="mt-6 space-y-4">' + alertBox() +
      '<label class="block"><span class="cf-label">Email Address</span>' + CF.input('email', { type: 'email', placeholder: 'your.email@example.com', attrs: 'autocomplete="email"' }) + err('email') + '</label>' +
      '<p class="text-[12px] text-mute">Reset links expire in 1 hour for your protection.</p>' +
      '<div class="flex gap-2">' + CF.btn('Cancel', { kind: 'secondary', href: '#/auth/login', cls: 'flex-1' }) + CF.btn('Send Reset Link', { type: 'submit', cls: 'flex-1', data: 'data-submit' }) + '</div></form>' +
      footLink('Remember your password?', 'Sign In', '#/auth/login'));
    return {
      html: html,
      mount: function (app) {
        var form = app.querySelector('[data-form]');
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var d = CF.formData(form);
          if (!setErr(app, 'email', !d.email ? 'Email is required' : !EMAIL_RE.test(d.email) ? 'Please enter a valid email address' : '')) return;
          var btn = app.querySelector('[data-submit]'); busy(btn, 'Sending...');
          setTimeout(function () { CF.go('/auth/check-email?email=' + encodeURIComponent(d.email.trim())); }, 600);
        });
      }
    };
  }, { layout: 'auth', guest: true, group: 'Auth', title: 'Forgot password' });

  CF.route('/auth/check-email', function (params, query) {
    var email = query.email || 'your email address';
    var html = card('<div class="w-11 h-11 rounded bg-em-50 text-em flex items-center justify-center mb-5"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M3 8l7.9 5.3a2 2 0 002.2 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg></div>' +
      head('Check Your Email', "We've sent a password reset link to your email address") +
      '<p class="mt-4 text-[14px] text-slate-950 font-medium break-all">' + CF.esc(email) + '</p>' +
      '<p class="mt-4 text-[13px] text-mute border border-line rounded bg-wash px-3 py-2.5">For security, reset links expire in 1 hour. If you need more time, you can request a new link.</p>' +
      '<div class="mt-6 flex flex-col sm:flex-row gap-2">' + CF.btn('Resend Email', { cls: 'flex-1', data: 'data-resend' }) + CF.btn('Change Email', { kind: 'secondary', href: '#/auth/forgot-password', cls: 'flex-1' }) + '</div>' +
      '<p class="mt-4 text-center text-[12px] text-mute">Prototype: <a href="#/auth/reset-password/demo-token" class="text-em hover:text-em-dark">open the reset link</a> · <a href="#/auth/reset-password/expired" class="text-em hover:text-em-dark">expired link</a></p>' +
      footLink('Remember your password?', 'Sign In', '#/auth/login'));
    return {
      html: html,
      mount: function (app) {
        var btn = app.querySelector('[data-resend]'), timer = null;
        btn.addEventListener('click', function () {
          CF.toast('Reset email has been resent. Please check your inbox.');
          var left = 30; btn.disabled = true; btn.classList.add('opacity-60');
          btn.textContent = 'Resend in ' + left + 's';
          clearInterval(timer);
          timer = setInterval(function () {
            left--;
            if (!document.body.contains(btn)) { clearInterval(timer); return; }
            if (left <= 0) { clearInterval(timer); btn.disabled = false; btn.classList.remove('opacity-60'); btn.textContent = 'Resend Email'; return; }
            btn.textContent = 'Resend in ' + left + 's';
          }, 1000);
        });
      }
    };
  }, { layout: 'auth', guest: true, group: 'Auth', title: 'Check your email' });

  function resetPage(params) {
    if (params.token === 'expired') {
      return card('<div class="w-11 h-11 rounded bg-red-50 text-red-600 flex items-center justify-center mb-5"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg></div>' +
        head('Link expired', 'We could not reset your password. The link may have expired — request a new one.') +
        '<div class="mt-6">' + CF.btn('Request a new link', { href: '#/auth/forgot-password', cls: 'w-full py-2.5' }) + '</div>' +
        footLink('Remember your password?', 'Sign In', '#/auth/login'));
    }
    var html = card(head('Reset Your Password', 'Create a new secure password for your account') +
      '<form data-form novalidate class="mt-6 space-y-4">' + alertBox() +
      '<div>' + pwField('password', 'New Password', 'Enter your new password') + reqList() + '</div>' +
      '<div>' + pwField('confirmPassword', 'Confirm New Password', 'Confirm your new password') + '<p data-match class="hidden mt-1 text-[12px]"></p></div>' +
      '<p class="text-[12px] text-mute">Your new password will be active immediately. Make sure to save it securely.</p>' +
      CF.btn('Reset Password', { type: 'submit', cls: 'w-full py-2.5', data: 'data-submit' }) + '</form>' +
      footLink('Remember your password?', 'Sign In', '#/auth/login'));
    return {
      html: html,
      mount: function (app) {
        bindCommon(app);
        var form = app.querySelector('[data-form]');
        var pw = form.querySelector('[name="password"]'), cf = form.querySelector('[name="confirmPassword"]'), m = app.querySelector('[data-match]');
        function match() {
          if (!cf.value) { m.classList.add('hidden'); return; }
          var ok = cf.value === pw.value;
          m.textContent = ok ? 'Passwords match' : 'Passwords do not match';
          m.className = 'mt-1 text-[12px] ' + (ok ? 'text-em-dark' : 'text-red-600');
        }
        pw.addEventListener('input', function () { paintRules(app, pw.value); match(); });
        cf.addEventListener('input', match);
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var d = CF.formData(form), ok = true;
          showAlert(app, '');
          ok = setErr(app, 'password', !d.password ? 'New password is required' : !strong(d.password) ? 'Password must meet all requirements above.' : '') && ok;
          ok = setErr(app, 'confirmPassword', !d.confirmPassword ? 'Please confirm your password' : '') && ok;
          if (!ok || d.password !== d.confirmPassword) { showAlert(app, 'Please ensure all password requirements are met and passwords match.'); return; }
          var btn = app.querySelector('[data-submit]'); busy(btn, 'Resetting…');
          setTimeout(function () { CF.toast('Password has been successfully reset! You can now sign in with your new password.'); CF.go('/auth/login'); }, 700);
        });
      }
    };
  }
  CF.route('/auth/reset-password', resetPage, { layout: 'auth', guest: true, group: 'Auth', title: 'Reset password' });
  CF.route('/auth/reset-password/:token', resetPage, { layout: 'auth', guest: true, group: 'Auth', title: 'Reset password (link)' });
})();
