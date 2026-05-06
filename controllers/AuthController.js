// ============================================================
//  AUTH CONTROLLER
//  Gerencia login, cadastro, recuperação de senha e sessão.
//
//  Armazenamento: Supabase Auth + Database
// ============================================================

const AUTH_KEY = 'sportify_auth';

const AuthController = (() => {

  // ── HELPERS DE SESSÃO ──────────────────────────────────────

  async function getSession() {
    const { data: { session } } = await supabaseApp.auth.getSession();
    return session?.user ? session : null;
  }

  function saveSessionToLocal(user) {
    const session = {
      user: { id: user.id, name: user.user_metadata?.name || user.email, email: user.email, age: user.user_metadata?.age },
      token: user.access_token,
      createdAt: Date.now(),
    };
    localStorage.setItem(AUTH_KEY, JSON.stringify(session));
    return session;
  }

  function clearSession() {
    localStorage.removeItem(AUTH_KEY);
    supabaseApp.auth.signOut();
  }

  async function isLoggedIn() {
    const { data: { session } } = await supabaseApp.auth.getSession();
    if (!session) return false;
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return true;
    const local = JSON.parse(raw);
    if (Date.now() - local.createdAt > 7 * 24 * 60 * 60 * 1000) {
      clearSession();
      return false;
    }
    return true;
  }

  // ── VALIDAÇÕES ────────────────────────────────────────────

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  }

  function showError(formId, message) {
    const el = document.getElementById(formId + '-error');
    if (!el) return;
    el.textContent = message;
    el.style.display = 'block';
  }

  function hideError(formId) {
    const el = document.getElementById(formId + '-error');
    if (el) el.style.display = 'none';
  }

  function shakeInput(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('error', 'shake');
    setTimeout(() => el.classList.remove('shake'), 500);
    el.focus();
  }

  // ── UI: TROCA DE ABAS ─────────────────────────────────────

  function showTab(tab) {
    ['login', 'register', 'forgot'].forEach(f => {
      const el = document.getElementById('form-' + f);
      if (el) el.style.display = 'none';
    });

    const target = document.getElementById('form-' + tab);
    if (target) target.style.display = 'block';

    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    const activeTab = document.getElementById('tab-' + tab);
    if (activeTab) activeTab.classList.add('active');

    const indicator = document.getElementById('tab-indicator');
    if (indicator) indicator.classList.toggle('right', tab === 'register');

    hideError('login');
    hideError('register');
    hideError('forgot');
  }

  // ── UI: MOSTRAR/ESCONDER SENHA ────────────────────────────

  function togglePassword(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const isHidden = input.type === 'password';
    input.type = isHidden ? 'text' : 'password';
    btn.classList.toggle('visible', isHidden);
    btn.innerHTML = isHidden
      ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`
      : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
  }

  // ── UI: FORÇA DA SENHA ────────────────────────────────────

  function checkPasswordStrength(password) {
    const bars = [
      document.getElementById('bar-1'),
      document.getElementById('bar-2'),
      document.getElementById('bar-3'),
      document.getElementById('bar-4'),
    ];
    const label = document.getElementById('strength-label');
    if (!bars[0] || !label) return;

    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    bars.forEach((bar, i) => {
      bar.className = 'strength-bar';
      if (i < score) bar.classList.add(score <= 1 ? 'weak' : score <= 2 ? 'medium' : 'strong');
    });

    const labels = ['', 'Senha fraca', 'Razoável', 'Boa senha', 'Senha forte'];
    label.textContent = password.length === 0 ? 'Digite uma senha' : (labels[score] || 'Senha forte');
  }

  // ── AÇÕES ─────────────────────────────────────────────────

  async function login() {
    hideError('login');
    const email = (document.getElementById('login-email')?.value || '').trim();
    const password = (document.getElementById('login-password')?.value || '');

    if (!isValidEmail(email)) { showError('login', 'Digite um e-mail válido.'); shakeInput('login-email'); return; }
    if (password.length < 1) { showError('login', 'Digite sua senha.'); shakeInput('login-password'); return; }

    const { data, error } = await supabaseApp.auth.signInWithPassword({ email, password });
    if (error) { showError('login', error.message || 'E-mail ou senha incorretos.'); shakeInput('login-email'); return; }

    saveSessionToLocal(data.user);
    window.location.href = '../views/index.html';
  }

  async function register() {
    hideError('register');
    const name = (document.getElementById('reg-name')?.value || '').trim();
    const age = (document.getElementById('reg-age')?.value || '').trim();
    const email = (document.getElementById('reg-email')?.value || '').trim();
    const password = (document.getElementById('reg-password')?.value || '');

    if (name.length < 2) { showError('register', 'Digite seu nome (mínimo 2 caracteres).'); shakeInput('reg-name'); return; }
    if (!age || parseInt(age) < 10 || parseInt(age) > 120) { showError('register', 'Digite uma idade válida (10-120).'); shakeInput('reg-age'); return; }
    if (!isValidEmail(email)) { showError('register', 'Digite um e-mail válido.'); shakeInput('reg-email'); return; }
    if (password.length < 8) { showError('register', 'A senha deve ter pelo menos 8 caracteres.'); shakeInput('reg-password'); return; }

    const { data, error } = await supabaseApp.auth.signUp({
      email, password,
      options: { data: { name, age: parseInt(age) } }
    });

    if (error) { showError('register', error.message); shakeInput('reg-email'); return; }
    if (data.user) {
      saveSessionToLocal(data.user);
      const { error: profileError } = await supabaseApp.from('profiles').insert({
        id: data.user.id, name, age: parseInt(age), matched_sports: [], quiz_done: false
      });
      if (profileError) console.warn('Erro ao criar perfil:', profileError);
    }

    window.location.href = '../views/quiz.html';
  }

  function showForgot() { showTab('forgot'); document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active')); }

  async function sendReset() {
    hideError('forgot');
    const forgotSuccess = document.getElementById('forgot-success');
    if (forgotSuccess) forgotSuccess.style.display = 'none';
    const email = (document.getElementById('forgot-email')?.value || '').trim();

    if (!isValidEmail(email)) { showError('forgot', 'Digite um e-mail válido.'); shakeInput('forgot-email'); return; }

    const { error } = await supabaseApp.auth.resetPasswordForEmail(email);
    if (error) { showError('forgot', error.message); return; }
    if (forgotSuccess) forgotSuccess.style.display = 'block';
  }

  function loginSocial(provider) {
    alert(`Login com ${provider} ainda não está integrado.\nAdicione seu OAuth endpoint aqui.`);
  }

  async function logout() {
    await supabaseApp.auth.signOut();
    localStorage.removeItem(AUTH_KEY);
    window.location.href = '../views/login.html';
  }

  async function requireAuth() {
    const { data: { session } } = await supabaseApp.auth.getSession();
    if (!session) {
      window.location.href = '../views/login.html';
      return false;
    }
    return true;
  }

  async function init() {
    const { data: { session } } = await supabaseApp.auth.getSession();
    if (session) {
      const { data: profile } = await supabaseApp.from('profiles').select('quiz_done').eq('id', session.user.id).single();
      if (profile?.quiz_done) window.location.href = '../views/result.html';
      else window.location.href = '../views/index.html';
    }
  }

  return {
    showTab, togglePassword, checkPasswordStrength, login, register,
    showForgot, sendReset, loginSocial, logout, requireAuth, isLoggedIn, getSession, init,
    saveSession: saveSessionToLocal
  };
})();

if (document.getElementById('screen-auth')) AuthController.init();
