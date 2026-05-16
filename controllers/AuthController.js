// ============================================================
//  AUTH CONTROLLER
//  Gerencia login, cadastro, recuperação de senha e sessão.
//
//  Armazenamento: Supabase Auth + Database
// ============================================================

const AUTH_KEY = 'sportify_auth';

const AuthController = (() => {

  let resolvedAddress = null;
  let addressMode = 'auto'; // 'auto' or 'manual'
  const supportedCities = ['Vitória', 'Vila Velha', 'Cariacica', 'Serra'];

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

  // ── CEP: FORMATAÇÃO ────────────────────────────────────────

  function formatZipcode(input) {
    let value = input.value.replace(/\D/g, '');
    if (value.length > 5) {
      value = value.slice(0, 5) + '-' + value.slice(5, 8);
    }
    input.value = value;
  }

  // ── MODO DE ENDEREÇO: TOGGLE AUTO ↔ MANUAL ─────────────────────

  function toggleAddressMode(mode) {
    addressMode = mode;
    const addressRow = document.getElementById('address-mode-row');
    const badge = document.getElementById('address-mode-badge');
    const btnUseCep = document.getElementById('btn-use-cep');
    const btnLinkCep = document.querySelector('.btn-link-cep');
    const streetEl = document.getElementById('reg-street');
    const neighborhoodEl = document.getElementById('reg-neighborhood');
    const cityEl = document.getElementById('reg-city');
    const stateEl = document.getElementById('reg-state');

    if (mode === 'manual') {
      // Show row container
      if (addressRow) addressRow.style.display = 'flex';
      // Update badge
      if (badge) {
        badge.className = 'address-mode-badge manual';
        badge.querySelector('.badge-icon').textContent = '✎';
        badge.querySelector('.badge-text').textContent = 'Preenchimento manual';
      }
      // Show "Usar CEP" button, hide "Não sei meu CEP"
      if (btnUseCep) btnUseCep.style.display = 'inline-block';
      if (btnLinkCep) btnLinkCep.style.display = 'none';

      // Enable city select
      if (cityEl) {
        cityEl.disabled = false;
        cityEl.removeAttribute('readonly');
      }

      // Enable street and neighborhood
      if (streetEl) {
        streetEl.removeAttribute('readonly');
        streetEl.classList.remove('address-field');
      }
      if (neighborhoodEl) {
        neighborhoodEl.removeAttribute('readonly');
        neighborhoodEl.classList.remove('address-field');
      }

      // Clear resolvedAddress
      resolvedAddress = null;

      // Set state to ES
      if (stateEl) stateEl.value = 'ES';

    } else {
      // Mode: auto (CEP)

      // Show row container
      if (addressRow) addressRow.style.display = 'flex';
      // Update badge
      if (badge) {
        badge.className = 'address-mode-badge auto';
        badge.querySelector('.badge-icon').textContent = '✓';
        badge.querySelector('.badge-text').textContent = 'Preenchimento automático';
      }
      // Hide "Usar CEP" button, show "Não sei meu CEP"
      if (btnUseCep) btnUseCep.style.display = 'none';
      if (btnLinkCep) btnLinkCep.style.display = 'inline-block';

      // Enable CEP input (keep the value user typed)
      const cepInput = document.getElementById('reg-zipcode');
      if (cepInput) {
        cepInput.disabled = false;
      }

      // Disable city dropdown
      if (cityEl) {
        cityEl.disabled = true;
        cityEl.value = '';
      }

      // Make street and neighborhood readonly again
      if (streetEl) {
        streetEl.setAttribute('readonly', true);
        streetEl.classList.add('address-field');
        streetEl.value = '';
      }
      if (neighborhoodEl) {
        neighborhoodEl.setAttribute('readonly', true);
        neighborhoodEl.classList.add('address-field');
        neighborhoodEl.value = '';
      }

      // Clear resolvedAddress
      resolvedAddress = null;

      // Clear state
      if (stateEl) stateEl.value = '';

      // Clear feedback
      const feedback = document.getElementById('zipcode-feedback');
      if (feedback) {
        feedback.textContent = '';
        feedback.className = 'zipcode-feedback';
      }
    }
  }

  // ── NORMALIZAR TEXTO PARA COMPARAÇÃO ───────────────────────────

  function normalizeText(text) {
    if (!text) return '';
    return text.toLowerCase().trim()
      .replace(/av\./gi, 'avenida')
      .replace(/rua/gi, 'rua')
      .replace(/\s+/g, ' ');
  }

  // ── COMPARAR DADOS ENDEREÇO ─────────────────────────────────────

  function hasAddressConflict(cepData) {
    const streetEl = document.getElementById('reg-street');
    const neighborhoodEl = document.getElementById('reg-neighborhood');
    const cityEl = document.getElementById('reg-city');

    const currentStreet = normalizeText(streetEl?.value);
    const currentNeighborhood = normalizeText(neighborhoodEl?.value);
    const currentCity = normalizeText(cityEl?.value);

    const cepStreet = normalizeText(cepData.address);
    const cepNeighborhood = normalizeText(cepData.district);
    const cepCity = normalizeText(cepData.city);

    console.log('=== hasAddressConflict DEBUG ===');
    console.log('Current street:', currentStreet, '| CEP street:', cepStreet);
    console.log('Current neighborhood:', currentNeighborhood, '| CEP neighborhood:', cepNeighborhood);
    console.log('Current city:', currentCity, '| CEP city:', cepCity);

    // Check if any field is different
    if (currentStreet && currentStreet !== cepStreet) {
      console.log('>>> CONFLICT: street different');
      return true;
    }
    if (currentNeighborhood && currentNeighborhood !== cepNeighborhood) {
      console.log('>>> CONFLICT: neighborhood different');
      return true;
    }
    if (currentCity && currentCity !== cepCity) {
      console.log('>>> CONFLICT: city different');
      return true;
    }

    console.log('>>> NO CONFLICT');
    return false;
  }

  // ── CEP: DETECTAR MUDANÇA ───────────────────────────────────

  async function onZipcodeChange() {
    resolvedAddress = null;
    const feedback = document.getElementById('zipcode-feedback');

    // Only clear fields in auto mode - in manual mode we need them for conflict check
    if (addressMode === 'auto') {
      const fields = ['reg-street', 'reg-neighborhood', 'reg-city', 'reg-state'];
      fields.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
    }

    if (feedback) {
      feedback.textContent = '';
      feedback.className = 'zipcode-feedback';
    }

    // Show badge row in auto mode when user starts typing CEP
    const addressRow = document.getElementById('address-mode-row');
    const badge = document.getElementById('address-mode-badge');
    if (addressMode === 'auto' && addressRow) {
      addressRow.style.display = 'flex';
      badge.className = 'address-mode-badge auto';
      badge.querySelector('.badge-icon').textContent = '✓';
      badge.querySelector('.badge-text').textContent = 'Preenchimento automático';
    }

    const zipcodeInput = document.getElementById('reg-zipcode');
    const cep = zipcodeInput?.value || '';
    console.log('CEP input:', cep, '| Length (digits only):', cep.replace(/\D/g, '').length);

    if (cep.replace(/\D/g, '').length === 8) {
      console.log('Calling fetchAddress...');
      await fetchAddress(cep);
    }
  }

  // ── CEP: BUSCAR ENDEREÇO ────────────────────────────────────

  async function fetchAddress(cep) {
    const cleanCep = cep.replace(/\D/g, '');
    console.log('fetchAddress called with:', cleanCep);
    if (cleanCep.length !== 8) {
      console.log('CEP length not 8, returning null');
      return null;
    }

    const feedback = document.getElementById('zipcode-feedback');
    if (feedback) {
      feedback.textContent = 'Buscando CEP...';
      feedback.className = 'zipcode-feedback loading';
    }

    try {
      console.log('Calling AwesomeAPI...');
      const response = await fetch(`https://cep.awesomeapi.com.br/json/${cleanCep}`);
      console.log('Response status:', response.status);
      const data = await response.json();
      console.log('Response data:', data);

      if (data.status === 404 || data.status === 400) {
        if (feedback) {
          feedback.textContent = 'CEP não encontrado';
          feedback.className = 'zipcode-feedback error';
        }
        return null;
      }

      const cityMatch = supportedCities.find(c => data.city.toLowerCase().includes(c.toLowerCase()));

      if (!cityMatch) {
        if (feedback) {
          feedback.textContent = `Cidade não suportada. App disponível para: ${supportedCities.join(', ')}`;
          feedback.className = 'zipcode-feedback error';
        }
        return null;
      }

      // Check for conflict in manual mode
      console.log('AddressMode:', addressMode);
      if (addressMode === 'manual') {
        const hasConflict = hasAddressConflict(data);
        console.log('Has conflict:', hasConflict);
        if (hasConflict) {
          const useCep = confirm('Encontramos um endereço diferente para este CEP. Deseja usar os dados encontrados?');
          console.log('User choice:', useCep);
          if (!useCep) {
            if (feedback) {
              feedback.textContent = 'CEP encontrado - mantendo seus dados';
              feedback.className = 'zipcode-feedback success';
            }
            return null;
          }
        }
      }

      // In manual mode with no conflict, automatically switch to auto mode
      if (addressMode === 'manual') {
        toggleAddressMode('auto');
      }

      const streetEl = document.getElementById('reg-street');
      const neighborhoodEl = document.getElementById('reg-neighborhood');
      const cityEl = document.getElementById('reg-city');
      const stateEl = document.getElementById('reg-state');

      if (streetEl) streetEl.value = data.address || '';
      if (neighborhoodEl) neighborhoodEl.value = data.district || '';
      if (cityEl) cityEl.value = data.city;
      if (stateEl) stateEl.value = data.state;

      resolvedAddress = {
        zipcode: data.cep,
        street: data.address || '',
        neighborhood: data.district || '',
        city: data.city,
        state: data.state,
        latitude: data.lat ? parseFloat(data.lat) : null,
        longitude: data.lng ? parseFloat(data.lng) : null,
      };

      if (feedback) {
        feedback.textContent = 'CEP encontrado';
        feedback.className = 'zipcode-feedback success';
      }

      return resolvedAddress;
    } catch (err) {
      if (feedback) {
        feedback.textContent = 'Erro ao buscar CEP';
        feedback.className = 'zipcode-feedback error';
      }
      return null;
    }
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

    // Handle address based on mode
    let cityName;
    if (addressMode === 'auto') {
      // Auto mode: use resolvedAddress from CEP
      if (!resolvedAddress) { showError('register', 'Informe um CEP válido de Vitória, Vila Velha, Cariacica ou Serra.'); shakeInput('reg-zipcode'); return; }
      cityName = resolvedAddress.city;
    } else {
      // Manual mode: get city from select dropdown
      const citySelect = document.getElementById('reg-city');
      cityName = citySelect?.value || '';
      if (!cityName) { showError('register', 'Selecione uma cidade.'); shakeInput('reg-city'); return; }
      if (!supportedCities.includes(cityName)) { showError('register', 'Cidade não suportada. Escolha: Vitória, Vila Velha, Cariacica ou Serra.'); shakeInput('reg-city'); return; }

      // Build resolvedAddress from manual fields
      const streetEl = document.getElementById('reg-street');
      const neighborhoodEl = document.getElementById('reg-neighborhood');
      const zipcodeInput = document.getElementById('reg-zipcode');

      resolvedAddress = {
        zipcode: zipcodeInput?.value || '',
        street: streetEl?.value || '',
        neighborhood: neighborhoodEl?.value || '',
        city: cityName,
        state: 'ES',
        latitude: null,
        longitude: null,
      };
    }

    const { data: cityData, error: cityError } = await supabaseApp
      .from('cities')
      .select('id')
      .ilike('name', cityName)
      .single();

    if (cityError || !cityData) { showError('register', 'Cidade não cadastrada. Entre em contato com o suporte.'); return; }

    const number = (document.getElementById('reg-number')?.value || '').trim();
    const complement = (document.getElementById('reg-complement')?.value || '').trim();

    const { data: signUpData, error: signUpError } = await supabaseApp.auth.signUp({
      email, password,
      options: { data: { name, age: parseInt(age) } }
    });

    if (signUpError) { showError('register', signUpError.message); shakeInput('reg-email'); return; }
    if (!signUpData.user) { showError('register', 'Erro ao criar conta. Tente novamente.'); return; }

    console.log('SIGNUP DATA:', signUpData);
    console.log('HAS SESSION:', !!signUpData.session);

    if (signUpData.session) {
      console.log('SETTING SESSION...');
      await supabaseApp.auth.setSession({
        access_token: signUpData.session.access_token,
        refresh_token: signUpData.session.refresh_token,
      });
      console.log('Session set successfully');
    } else {
      console.log('NO SESSION IN SIGNUP RESPONSE');
    }

    const { data: userData, userError } = await supabaseApp.auth.getUser();
    console.log('GET USER RESULT:', userData?.user, 'ERROR:', userError);

    const { data: addressData, error: addressError } = await supabaseApp
      .from('addresses')
      .insert({
        city_id: cityData.id,
        zipcode: resolvedAddress.zipcode,
        street: resolvedAddress.street,
        number: number,
        complement: complement || null,
        neighborhood: resolvedAddress.neighborhood,
        latitude: resolvedAddress.latitude,
        longitude: resolvedAddress.longitude,
      })
      .select('id')
      .single();

    if (addressError) {
      console.error('Erro ao criar endereço:', addressError);
      showError('register', 'Erro ao salvar endereço. Tente novamente.');
      return;
    }

    const { error: profileError } = await supabaseApp.from('profiles').insert({
      id: signUpData.user.id,
      name,
      age: parseInt(age),
      matched_sports: [],
      quiz_done: false,
      address_id: addressData.id,
    });

    if (profileError) console.warn('Erro ao criar perfil:', profileError);

    saveSessionToLocal(signUpData.user);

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
    saveSession: saveSessionToLocal,
    formatZipcode, onZipcodeChange, fetchAddress, toggleAddressMode
  };
})();

if (document.getElementById('screen-auth')) AuthController.init();
