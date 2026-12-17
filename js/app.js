(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const dictionaries = window.TRANSLATIONS;
  const config = window.APP_CONFIG || {};
  const configured = Boolean(config.supabaseUrl && config.supabaseKey);
  const store = { get(key) { try { return localStorage.getItem(key); } catch { return null; } }, set(key, value) { try { localStorage.setItem(key, value); } catch {} }, remove(key) { try { localStorage.removeItem(key); } catch {} } };
  const languageKey = 'ijui-mobilidade.language';
  let language = Object.hasOwn(dictionaries, store.get(languageKey)) ? store.get(languageKey) : 'pt-BR';
  let client = null, user = null, demo = false, busy = false, ready = !configured, mode = 'login', message = null;
  const t = key => dictionaries[language][key] ?? dictionaries['pt-BR'][key] ?? key;
  const form = $('auth-form');
  const fields = ['name', 'email', 'password', 'confirm'].map($);
  const routes = new Set(['login','cadastro','sobre','como-utilizar','inicio']);
  function setTextKey(id, key) { const el = $(id); el.dataset.i18n = key; el.textContent = t(key); }
  function renderMessage() {
    const el = $('auth-message'); el.hidden = !message; el.textContent = message ? t(message.key) : '';
    el.classList.toggle('error', Boolean(message?.error));
  }
  function showMessage(key, error = false) { message = key ? { key, error } : null; renderMessage(); }
  function translate() {
    document.documentElement.lang = language;
    document.querySelectorAll('[data-i18n]').forEach(el => el.textContent = t(el.dataset.i18n));
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => el.placeholder = t(el.dataset.i18nPlaceholder));
    document.querySelectorAll('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
    $('language-code').textContent = language.toUpperCase();
    $('language-toggle').setAttribute('aria-label', `${t('languageTitle')} (${language.toUpperCase()})`);
    document.querySelectorAll('[data-lang]').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.lang === language)));
    fields.forEach(el => el.setCustomValidity(''));
    renderMessage(); updateUser(); window.NaviUrbanMap.translate();
  }
  function panel(open) { $('language-panel').hidden = !open; $('language-toggle').setAttribute('aria-expanded', String(open)); }
  $('language-toggle').addEventListener('click', () => panel($('language-panel').hidden));
  document.querySelectorAll('[data-lang]').forEach(el => el.addEventListener('click', () => {
    language = el.dataset.lang; store.set(languageKey, language); translate(); panel(false); $('language-toggle').focus();
  }));
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !$('language-panel').hidden) { panel(false); $('language-toggle').focus(); } });
  function passwordVisibility(visible) {
    $('password').type = visible ? 'text' : 'password';
    $('toggle-password').setAttribute('aria-pressed', String(visible));
    $('toggle-password').dataset.i18nAria = visible ? 'hidePassword' : 'showPassword';
    $('toggle-password').setAttribute('aria-label', t($('toggle-password').dataset.i18nAria));
  }
  $('toggle-password').addEventListener('click', () => passwordVisibility($('password').type === 'password'));
  function setMode(next) {
    if (mode !== next) { form.reset(); fields.forEach(el => el.setCustomValidity('')); passwordVisibility(false); showMessage(null); }
    mode = next; const register = mode === 'cadastro';
    $('name-field').hidden = $('confirm-field').hidden = !register;
    $('name').required = $('confirm').required = register;
    $('name').disabled = $('confirm').disabled = !register;
    $('password').autocomplete = register ? 'new-password' : 'current-password';
    $('email').autocomplete = register ? 'email' : 'username';
    $('password').minLength = register ? 8 : 1;
    setTextKey('auth-title', register ? 'registerTitle' : 'loginTitle');
    setTextKey('auth-subtitle', register ? 'registerSubtitle' : 'loginSubtitle');
    setTextKey('submit-label', busy || !ready ? 'loading' : register ? 'createAccount' : 'enter');
    setTextKey('switch-text', register ? 'alreadyAccount' : 'newHere');
    setTextKey('switch-link', register ? 'loginNav' : 'createAccount');
    $('switch-link').href = register ? '#login' : '#cadastro';
  }
  function updateUser() {
    const signedIn = Boolean(user || demo);
    $('logout').hidden = !signedIn; $('nav-login').hidden = signedIn; $('nav-map').hidden = !signedIn;
    $('brand').href = signedIn ? '#inicio' : '#login';
    $('user-name').textContent = demo ? t('demoUser') : user?.user_metadata?.full_name || user?.email || t('accountUser');
    document.querySelectorAll('.inline-link').forEach(el => el.href = signedIn ? '#inicio' : '#login');
  }
  function navigate(route) { if (location.hash === '#' + route) renderRoute(); else location.hash = route; }
  function renderRoute() {
    let route = location.hash.slice(1);
    if (!routes.has(route)) route = user || demo ? 'inicio' : 'login';
    if (ready && route === 'inicio' && !user && !demo) { navigate('login'); return; }
    if ((user || demo) && ['login','cadastro'].includes(route)) { navigate('inicio'); return; }
    const view = route === 'sobre' ? 'about-view' : route === 'como-utilizar' ? 'how-view' : route === 'inicio' && (user || demo) ? 'dashboard-view' : 'auth-view';
    document.querySelectorAll('.view').forEach(el => el.hidden = el.id !== view);
    document.body.classList.toggle('map-active', view === 'dashboard-view');
    if(view === 'dashboard-view') panel(false);
    document.querySelectorAll('.nav-links a').forEach(el => { if (el.hash === '#' + route) el.setAttribute('aria-current','page'); else el.removeAttribute('aria-current'); });
    if (view === 'auth-view') setMode(route === 'cadastro' ? 'cadastro' : 'login');
    updateUser();
    if (view === 'dashboard-view') window.NaviUrbanMap.show(client, configured); else window.NaviUrbanMap.hide(ready && !user && !demo);
  }
  window.addEventListener('hashchange', renderRoute);
  function setBusy(value) { busy = value; $('submit').disabled = busy || !ready; $('logout').disabled = busy; form.setAttribute('aria-busy',String(busy||!ready)); setTextKey('submit-label', busy || !ready ? 'loading' : mode === 'cadastro' ? 'createAccount' : 'enter'); }
  function errorKey(error) {
    const keys = {
      invalid_credentials:'invalidCredentials', email_not_confirmed:'emailNotConfirmed',
      weak_password:'passwordShort', over_request_rate_limit:'rateLimit',
      over_email_send_rate_limit:'rateLimit', email_address_invalid:'invalidEmail',
      signup_disabled:'signupDisabled', email_provider_disabled:'providerDisabled',
      provider_disabled:'providerDisabled', user_already_exists:'accountExists',
      email_exists:'accountExists', validation_failed:'invalidAuthData'
    };
    if(keys[error?.code]) return keys[error.code];
    if(error?.status===429)return 'rateLimit';
    if(error?.name==='AuthRetryableFetchError'||error?.status===0||error?.status>=500)return 'serviceError';
    return 'authError';
  }
  fields.forEach(el => { el.addEventListener('input', () => el.setCustomValidity('')); el.addEventListener('invalid', () => { if (el.validity.valueMissing) el.setCustomValidity(t('requiredField')); else if (el.validity.typeMismatch) el.setCustomValidity(t('invalidEmail')); else if (el.validity.tooShort) el.setCustomValidity(t('passwordShort')); }); });
  form.addEventListener('submit', async event => {
    event.preventDefault(); if (busy || !ready) return;
    if (!configured) { form.reset(); passwordVisibility(false); showMessage('demoBlocked', true); return; }
    if (!client) { showMessage('serviceError', true); return; }
    const email = $('email').value.trim(), password = $('password').value, name = $('name').value.trim();
    const register = mode === 'cadastro';
    if (register && !name) { showMessage('nameRequired', true); return; }
    if (register && password.length < 8) { showMessage('passwordShort', true); return; }
    if (register && password !== $('confirm').value) { showMessage('passwordMismatch', true); return; }
    showMessage(null); setBusy(true);
    try {
      const { data, error } = register
        ? await client.auth.signUp({ email, password, options: { data: { full_name: name } } })
        : await client.auth.signInWithPassword({ email, password });
      if (error) { showMessage(errorKey(error), true); return; }
      form.reset(); passwordVisibility(false);
      if (data.session) { user = data.session.user; navigate('inicio'); }
      else if (register) {
        // Confirm email is managed server-side. Never simulate a session.
        navigate('login'); renderRoute(); showMessage('confirmationStillEnabled',true);
      } else { showMessage('authError',true); }
    } catch { showMessage('serviceError', true); }
    finally { setBusy(false); }
  });
  $('demo-button').addEventListener('click', () => { if (configured) return; form.reset(); passwordVisibility(false); showMessage(null); demo = true; navigate('inicio'); });
  $('logout').addEventListener('click', async () => {
    if (busy) return; setBusy(true);
    try { if (client && user) { const { error } = await client.auth.signOut(); if (error) throw error; } user = null; demo = false; navigate('login'); renderRoute(); showMessage('signedOut'); }
    catch { window.alert(t('authError')); }
    finally { setBusy(false); }
  });
  async function initialize() {
    $('year').textContent = new Date().getFullYear(); $('demo-area').hidden = configured;
    translate(); renderRoute(); setBusy(false);
    if (!configured) return;
    // Carrega a biblioteca somente quando o Supabase foi configurado.
    try {
      // The dashboard URL is not the project API URL.
      const apiURL = new URL(config.supabaseUrl);
      if(apiURL.protocol!=='https:' || apiURL.hostname==='supabase.com' || apiURL.pathname!=='/' || !String(config.supabaseKey).startsWith('sb_publishable_') && !String(config.supabaseKey).startsWith('eyJ')) {
        showMessage('invalidConfig',true); return;
      }
      const loadSdk = url => new Promise((resolve,reject) => {
        const script = document.createElement('script'); script.src=url;
        const timer=setTimeout(()=>{script.remove();reject(new Error('SDK timeout'));},10000);
        script.onload=()=>{clearTimeout(timer);window.supabase?.createClient?resolve():reject(new Error('SDK unavailable'));};
        script.onerror=()=>{clearTimeout(timer);script.remove();reject(new Error('SDK unavailable'));};
        document.head.append(script);
      });
      if (!window.supabase?.createClient) {
        try { await loadSdk('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'); }
        catch { await loadSdk('https://unpkg.com/@supabase/supabase-js@2'); }
      }
      const confirmationError = new URLSearchParams(location.hash.slice(1)).has('error') || new URLSearchParams(location.search).has('error');
      client = window.supabase.createClient(config.supabaseUrl, config.supabaseKey);
      const { data, error } = await client.auth.getSession(); if (error) throw error;
      user = data.session?.user ?? null;
      client.auth.onAuthStateChange((event, session) => {
        user = session?.user ?? null;
        if (ready) setTimeout(() => { if (event === 'SIGNED_IN' && user && !['#sobre','#como-utilizar'].includes(location.hash)) navigate('inicio'); else renderRoute(); },0);
      });
      if (confirmationError) { history.replaceState(null,'',location.pathname + '#login'); showMessage('emailConfirmationError', true); }
    } catch { showMessage('serviceError', true); }
    finally { ready = true; renderRoute(); setBusy(false); }
  }
  initialize();
})();
