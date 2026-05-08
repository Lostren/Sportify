const ProfileController = (() => {
  let currentUser = null;
  let unreadNotifications = {};
  let groupMentions = {};

  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  async function loadProfile() {
    const session = await supabaseApp.auth.getSession();
    if (!session.data?.session?.user) {
      window.location.href = '../views/login.html';
      return;
    }
    const { data, error } = await supabaseApp.from('profiles').select('*').eq('id', session.data.session.user.id).single();
    if (error || !data) {
      console.error('Erro ao carregar perfil:', error);
      currentUser = { name: session.data.session.user.email.split('@')[0], age: null, matched_sports: [], quiz_done: false };
    } else {
      currentUser = data;
    }

    const { data: joinedData } = await supabaseApp
      .from('group_members')
      .select('group_name')
      .eq('user_id', session.data.session.user.id);

    const state = AppController.getState();
    state.joinedGroups = joinedData ? joinedData.map(g => ({ name: g.group_name })) : [];
    AppController.saveState(state);

    await loadNotifications();
    render();
  }

  async function loadNotifications() {
    try {
      const session = await supabaseApp.auth.getSession();
      if (!session?.data?.session?.user) return;
      const userId = session.data.session.user.id;

      const { data: joinedGroups } = await supabaseApp
        .from('group_members')
        .select('group_name')
        .eq('user_id', userId);

      if (!joinedGroups || joinedGroups.length === 0) return;

      const groupNames = joinedGroups.map(g => g.group_name);

      const { data: readStatus } = await supabaseApp
        .from('notification_reads')
        .select('*')
        .eq('user_id', userId);

      const readMap = {};
      (readStatus || []).forEach(r => { readMap[r.group_name] = r.last_read_at; });

      const { data: chats } = await supabaseApp
        .from('group_chats')
        .select('id, group_name')
        .in('group_name', groupNames);

      if (!chats || chats.length === 0) return;

      const chatIds = {};
      chats.forEach(c => { chatIds[c.group_name] = c.id; });

      const chatIdList = Object.values(chatIds);
      const { data: messages } = await supabaseApp
        .from('chat_messages')
        .select('chat_id, created_at, mentions')
        .in('chat_id', chatIdList)
        .order('created_at', { ascending: false });

      if (!messages) return;

      for (const gn of groupNames) {
        const chatId = chatIds[gn];
        if (!chatId) continue;

        const groupMsgs = messages.filter(m => m.chat_id === chatId);
        const lastRead = readMap[gn];
        const hasNew = groupMsgs.some(m => !lastRead || new Date(m.created_at) > new Date(lastRead));
        unreadNotifications[gn] = !!hasNew;

        const hasMention = groupMsgs.some(m => m.mentions?.includes(currentUser?.name));
        groupMentions[gn] = !!hasMention;
      }
    } catch (err) {
      // tabelas de chat ainda não existem
      console.log('Notificações de chat indisponíveis:', err);
    }
  }

  async function render() {
    if (!currentUser) return;
    const session = await supabaseApp.auth.getSession();
    const state = AppController.getState();
    
    const name = currentUser.name || session.data?.session?.user?.email?.split('@')[0] || 'Usuário';
    const age = currentUser.age;
    const email = session.data?.session?.user?.email;
    const matchedSports = currentUser.matched_sports || [];
    const quizDone = currentUser.quiz_done;
    const joinedGroups = state.joinedGroups || [];

    const container = document.getElementById('profile-container');
    if (!container) return;

    container.innerHTML = `
      <div class="profile-header">
        <button class="btn-back" onclick="window.history.back()">← Voltar</button>
        <h1 class="profile-title">Meu Perfil</h1>
      </div>

      <div class="profile-info-card">
        <div class="profile-avatar" onclick="ProfileController.changeAvatar()" title="Clique para trocar foto">
          ${currentUser.avatar_url ? `<img src="${escapeHtml(currentUser.avatar_url)}" alt="${escapeHtml(name)}" />` : escapeHtml(name.charAt(0).toUpperCase())}
        </div>
        <div class="profile-details">
          <div class="profile-field">
            <label>Nome</label>
            <span id="profile-name">${escapeHtml(name)}</span>
          </div>
          <div class="profile-field">
            <label>Idade</label>
            <span id="profile-age">${age || 'Não informada'}</span>
          </div>
          <div class="profile-field">
            <label>E-mail</label>
            <span id="profile-email">${escapeHtml(email)}</span>
          </div>
        </div>
        <button class="btn-edit-profile" onclick="ProfileController.showEditForm()">✏️ Editar</button>
      </div>

      <div class="profile-sports-section">
        <h2>Esportes com Match 🎯</h2>
        <div id="profile-sports-list">
          ${matchedSports.length > 0 ? matchedSports.map((s, i) => `
            <div class="profile-sport-card" style="animation-delay: ${i * 0.05}s">
              <span class="profile-sport-emoji">${s.emoji}</span>
              <span class="profile-sport-name">${escapeHtml(s.name)}</span>
              <button class="btn-view-sport" onclick="AppController.openDetail('${escapeHtml(s.id)}')">Ver detalhes</button>
            </div>
          `).join('') : '<p class="profile-empty-text">Você ainda não fez o quiz. 🤔</p>'}
        </div>
      </div>

      <div class="profile-groups-section">
        <h2>Meus Grupos 👥</h2>
        <div id="profile-groups-list">
          ${joinedGroups.length > 0 ? joinedGroups.map((g, i) => {
            const gName = g.name || g;
            const hasUnread = unreadNotifications[gName];
            const hasMention = groupMentions[gName];
            const safeName = escapeHtml(gName);
            const encodedName = encodeURIComponent(gName);
            return `
            <div class="profile-group-card" style="animation-delay: ${i * 0.05}s">
              <span class="profile-group-name">
                ${safeName}
                ${hasMention ? '<span class="notification-badge-at">@</span>' : ''}
                ${hasUnread && !hasMention ? '<span class="notification-badge-dot"></span>' : ''}
              </span>
              <span class="profile-group-loc"></span>
              <button class="btn-group-chat" onclick="window.location.href='../views/group-chat.html?group=${encodedName}'">Chat</button>
              <button class="btn-leave-group" onclick="ProfileController.leaveGroup('${safeName.replace(/'/g, "\\'")}')">Sair</button>
            </div>
          `;
          }).join('') : '<p class="profile-empty-text">Você ainda não participa de nenhum grupo. 🏃</p>'}
        </div>
      </div>

      <div class="profile-actions">
        ${quizDone ? `
          <button class="btn-retake-quiz" onclick="ProfileController.retakeQuiz()">🔄 Refazer Quiz</button>
        ` : `
          <button class="btn-start-quiz" onclick="window.location.href='../views/index.html'">🚀 Iniciar Quiz</button>
        `}
        <button class="btn-logout" onclick="AuthController.logout()">Sair da conta</button>
      </div>

      <div id="edit-profile-form" class="edit-form hidden"></div>
      <input type="file" id="avatar-file-input" style="display:none;" accept="image/*" onchange="ProfileController.handleAvatarUpload(event)" />
    `;
  }

  async function changeAvatar() {
    const input = document.getElementById('avatar-file-input');
    if (input) input.click();
  }

  async function handleAvatarUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const session = await supabaseApp.auth.getSession();
    if (!session?.data?.session?.user) return;
    const userId = session.data.session.user.id;

    ToastController.show('Enviando foto...');

    const fileExt = file.name.split('.').pop();
    const fileName = `avatars/${userId}-${Date.now()}.${fileExt}`;

    const { data, error } = await supabaseApp.storage
      .from('chat-uploads')
      .upload(fileName, file, { upsert: true });

    if (error) {
      ToastController.show('Erro ao enviar foto.');
      console.error(error);
      return;
    }

    const { data: { publicUrl } } = supabaseApp.storage
      .from('chat-uploads')
      .getPublicUrl(fileName);

    const { error: updateError } = await supabaseApp
      .from('profiles')
      .update({ avatar_url: publicUrl })
      .eq('id', userId);

    if (updateError) {
      ToastController.show('Erro ao salvar foto.');
      console.error(updateError);
      return;
    }

    currentUser.avatar_url = publicUrl;
    ToastController.show('Foto de perfil atualizada!');
    render();
  }

  function showEditForm() {
    const formEl = document.getElementById('edit-profile-form');
    if (!formEl) return;
    formEl.classList.remove('hidden');
    formEl.innerHTML = `
      <h4>Editar Perfil</h4>
      <div class="edit-field">
        <label>Nome</label>
        <input type="text" class="form-input" id="edit-name" value="${currentUser.name}" />
      </div>
      <div class="edit-field">
        <label>Idade</label>
        <input type="number" class="form-input" id="edit-age" value="${currentUser.age || ''}" min="10" max="120" />
      </div>
      <div class="edit-actions">
        <button class="btn-cancel" onclick="ProfileController.hideEditForm()">Cancelar</button>
        <button class="btn-save" onclick="ProfileController.saveProfile()">Salvar</button>
      </div>
    `;
    formEl.scrollIntoView({ behavior: 'smooth' });
  }

  function hideEditForm() {
    const formEl = document.getElementById('edit-profile-form');
    if (formEl) formEl.classList.add('hidden');
  }

  async function saveProfile() {
    const name = document.getElementById('edit-name')?.value?.trim();
    const age = document.getElementById('edit-age')?.value?.trim();
    const session = await supabaseApp.auth.getSession();
    
    if (!name || name.length < 2) { ToastController.show('Nome deve ter pelo menos 2 caracteres.'); return; }
    if (!age || parseInt(age) < 10 || parseInt(age) > 120) { ToastController.show('Idade deve ser entre 10 e 120.'); return; }
    
    const { error } = await supabaseApp.from('profiles').update({ name, age: parseInt(age) }).eq('id', session.data.session.user.id);
    if (!error) {
      currentUser.name = name;
      currentUser.age = parseInt(age);
      ToastController.show('Perfil atualizado com sucesso! ✅');
      render();
    } else {
      ToastController.show('Erro ao atualizar perfil.');
    }
  }

  async function retakeQuiz() {
    const session = await supabaseApp.auth.getSession();
    await supabaseApp.from('profiles').update({ quiz_done: false, matched_sports: [] }).eq('id', session.data.session.user.id);
    currentUser.quiz_done = false;
    currentUser.matched_sports = [];
    
    const state = AppController.getState();
    state.quizAnswers = [];
    state.matchResults = [];
    AppController.saveState(state);
    window.location.href = '../views/quiz.html';
  }

  async function leaveGroup(name) {
    const state = AppController.getState();
    state.joinedGroups = (state.joinedGroups || []).filter(g => (g.name || g) !== name);
    AppController.saveState(state);
    
    const session = await supabaseApp.auth.getSession();
    await supabaseApp.from('group_members').delete().match({ user_id: session.data.session.user.id, group_name: name });
    await supabaseApp.from('notification_reads').delete().match({ user_id: session.data.session.user.id, group_name: name });
    await supabaseApp.from('group_mutes').delete().match({ user_id: session.data.session.user.id, group_name: name });

    delete unreadNotifications[name];
    delete groupMentions[name];
    
    ToastController.show(`Você saiu do grupo "${name}".`);
    render();
  }

  function clearNotification(name) {
    delete unreadNotifications[name];
    delete groupMentions[name];
    render();
  }

  return { loadProfile, showEditForm, hideEditForm, saveProfile, retakeQuiz, leaveGroup, changeAvatar, handleAvatarUpload, clearNotification };
})();
