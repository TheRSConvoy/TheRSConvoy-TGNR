(() => {
  const dialog = document.createElement('dialog');
  dialog.className = 'trs-account';
  dialog.setAttribute('aria-labelledby', 'account-title');
  dialog.innerHTML = `
    <form>
      <header><img src="/assets/convoy/trs.png" alt="TRS">
        <button type="button" class="close-account" aria-label="Close">×</button>
      </header>
      <h2 id="account-title">Login</h2>
      <output></output>
      <label>Username<input name="username" autocomplete="username" required pattern="[a-zA-Z0-9_.\\-]{3,32}" title="3–32 letters, numbers, dots, underscores or hyphens" maxlength="32"></label>
      <label>Password<input type="password" name="password" autocomplete="current-password" required minlength="10" maxlength="128" placeholder="10 characters minimum"></label>
      <div role="alert"></div>
      <button class="account-action" type="submit">Login</button>
      <button class="secondary switch-account" type="button">Create account</button>
      <button type="button" class="secondary guest-account">Continue as guest</button>
    </form>`;
  document.body.append(dialog);
  const find = selector => dialog.querySelector(selector);
  const form = find('form'), submit = find('[type="submit"]'), toggle = find('.switch-account');
  const guest = find('.guest-account'), warning = find('[role="alert"]');
  let user = null, mode, pending = false;
  // The static Vercel preview has no access to the local SQLite server.
  const guestPreview = location.hostname.endsWith('.vercel.app');
  function show(next) {
    mode = next;
    form.reset();
    warning.textContent = '';
    const profile = mode === 'logout', register = mode === 'register';
    find('h2').textContent = profile ? 'Profile' : register ? 'Create account' : 'Login';
    submit.textContent = profile ? 'Log out' : find('h2').textContent;
    toggle.textContent = register ? 'Back to login' : 'Create account';
    toggle.hidden = guest.hidden = profile;
    for (const field of form.querySelectorAll('input')) {
      field.disabled = field.parentElement.hidden = profile;
    }
    form.password.autocomplete = register ? 'new-password' : 'current-password';
    find('output').hidden = !profile;
    const role = {admin:'Administrator', member:'Member', guest:'Guest'}[user?.role];
    find('output').textContent = !profile ? '' : user.role==='guest' ? role : user.username + ' · ' + role;
    if (guestPreview && !profile) {
      for (const field of form.querySelectorAll('input')) field.disabled = field.parentElement.hidden = true;
      submit.hidden = toggle.hidden = true;
      find('output').hidden = false;
      find('output').textContent = 'Guest access only on this preview.';
      guest.className = 'account-action guest-account';
    } else submit.hidden = false;
    if (!dialog.open) dialog.showModal();
    (profile ? submit : guestPreview ? guest : form.username).focus();
  }
  async function session(action) {
    if (pending) return;
    pending = true;
    warning.textContent = '';
    submit.disabled = toggle.disabled = guest.disabled = true;
    try {
      if (guestPreview) {
        if (action === 'guest') sessionStorage.setItem('trs-guest','1');
        if (action === 'logout') sessionStorage.removeItem('trs-guest');
        user = sessionStorage.getItem('trs-guest') === '1' ? {username:'Guest',role:'guest'} : null;
      } else {
        const credentials = action==='login'||action==='register' ? Object.fromEntries(new FormData(form)) : {};
        const response = await fetch('/api/session',action ? {
          method:'POST', headers:{'Content-Type':'application/json'},
          body:JSON.stringify({action,...credentials})
        } : {cache:'no-store'});
        const data = await response.json();
        if (!response.ok) { warning.textContent = data.error; return; }
        user = data.user;
      }
      document.documentElement.classList.toggle('trs-signed-in', !!user);
      if (action) {
        dialog.close();
        document.querySelector(user ? '.trs-profile' : '.trs-login')?.focus({preventScroll:true});
      }
    } catch { warning.textContent = 'Could not reach the server. Please try again.'; }
    finally { pending = submit.disabled = toggle.disabled = guest.disabled = false; }
  }
  document.addEventListener('click', event => {
    if (event.target.closest('.trs-login,.trs-profile')) show(user ? 'logout' : 'login');
  });
  form.onsubmit = event => { event.preventDefault(); session(mode); };
  toggle.onclick = () => show(mode === 'register' ? 'login' : 'register');
  guest.onclick = () => session('guest');
  find('.close-account').onclick = () => dialog.close();
  dialog.onclose = () => form.reset();
  dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
  session();
})();
