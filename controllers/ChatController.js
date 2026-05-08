const ChatController = (() => {
  let currentGroupName = null;
  let currentChatId = null;
  let currentUser = null;
  let groupMembers = [];
  let groupEvents = [];
  let messageSubscription = null;
  let isMuted = false;
  let showEmojiPicker = false;
  let isShowingEventForm = false;
  let mediaRecorder = null;
  let mediaStream = null;
  let audioChunks = [];

  const EMOJIS = [
    '😀','😂','🤣','😍','🥰','😎','🤩','😤','😱','🥳',
    '👍','👎','👊','✊','🙌','💪','🔥','⚡','💯','🎉',
    '❤️','💔','👀','🎯','🏆','⭐','💡','🚀','📍','✅',
    '❌','⏰','📅','🎵','🎶','💬','🗣️','👥','🤝','🙏',
  ];

  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  async function init(groupName) {
    currentGroupName = groupName;
    const session = await supabaseApp.auth.getSession();
    if (!session?.data?.session?.user) {
      window.location.href = '../views/login.html';
      return;
    }
    currentUser = session.data.session.user;

    try {
      const { data: profile } = await supabaseApp
        .from('profiles')
        .select('name')
        .eq('id', currentUser.id)
        .single();

      currentUser.name = profile?.name || currentUser.email?.split('@')[0] || 'Usuário';
    } catch {
      currentUser.name = currentUser.email?.split('@')[0] || 'Usuário';
    }

    await ensureChatExists();
    if (!currentChatId) return;

    await loadMembers();
    await loadEvents();
    await checkMuteStatus();
    await markAsRead();
    render();
    subscribeToMessages();
  }

  async function ensureChatExists() {
    try {
      let { data, error } = await supabaseApp
        .from('group_chats')
        .select('id')
        .eq('group_name', currentGroupName)
        .maybeSingle();

      if (error) {
        console.warn('group_chats query failed:', error.message);
      }

      if (!data) {
        const { data: inserted, error: insertError } = await supabaseApp
          .from('group_chats')
          .insert({ group_name: currentGroupName })
          .select('id')
          .single();
        
        if (insertError) {
          console.warn('group_chats insert failed:', insertError.message);
        }
        currentChatId = inserted?.id;
      } else {
        currentChatId = data.id;
      }

      if (!currentChatId) {
        console.error('Não foi possível obter chat_id');
        ToastController.show('Erro ao carregar chat. Execute a migração SQL completa.');
      }
    } catch (err) {
      console.error('Erro ao acessar group_chats:', err);
      currentChatId = null;
      ToastController.show('Erro ao carregar chat. Execute a migração SQL primeiro.');
    }
  }

  async function loadMembers() {
    try {
      const { data } = await supabaseApp
        .from('group_members')
        .select('user_id, group_name')
        .eq('group_name', currentGroupName);

      if (data) {
        const userIds = data.map(m => m.user_id);
        if (userIds.length > 0) {
          try {
            const { data: profiles } = await supabaseApp
              .from('profiles')
              .select('id, name')
              .in('id', userIds);
            groupMembers = profiles || [];
          } catch {
            groupMembers = userIds.map(id => ({ id, name: 'Usuário' }));
          }
        }
      }
    } catch (err) {
      console.error('Erro ao carregar membros:', err);
    }
  }

  async function loadEvents() {
    try {
      const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

      const { data } = await supabaseApp
        .from('events')
        .select('*')
        .eq('group_name', currentGroupName)
        .gte('event_time', twoDaysAgo)
        .order('event_time', { ascending: true });

      groupEvents = data || [];
    } catch (err) {
      console.error('Erro ao carregar eventos:', err);
      groupEvents = [];
    }
  }

  function updateSidebarEvents() {
    const list = document.getElementById('sidebar-events-list');
    if (!list) return;

    const titleEl = list.closest('.chat-sidebar-section')?.querySelector('.chat-sidebar-section-title');
    if (titleEl) titleEl.textContent = `Eventos (${groupEvents.length})`;

    if (groupEvents.length === 0) {
      list.innerHTML = '<p class="chat-empty-msg">Nenhum evento recente.</p>';
      return;
    }

    list.innerHTML = groupEvents.map(e => {
      const isPast = new Date(e.event_time) < new Date();
      const statusLabel = isPast ? 'Encerrado' : formatDateTime(e.event_time);
      return `
        <div class="chat-event-item ${isPast ? 'past' : 'upcoming'}">
          <span class="chat-event-emoji">📅</span>
          <div class="chat-event-info">
            <span class="chat-event-title">${escapeHtml(e.title)}</span>
            <span class="chat-event-meta">${statusLabel} · por ${escapeHtml(e.created_by_name)}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  async function checkMuteStatus() {
    try {
      const { data, error } = await supabaseApp
        .from('group_mutes')
        .select('id')
        .eq('user_id', currentUser.id)
        .eq('group_name', currentGroupName)
        .maybeSingle();
      
      if (error) {
        console.warn('group_mutes query failed:', error.message);
      }
      isMuted = !!data;
    } catch {
      isMuted = false;
    }
  }

  async function markAsRead() {
    if (!currentGroupName || !currentUser?.id) return;
    try {
      await supabaseApp
        .from('notification_reads')
        .upsert(
          { user_id: currentUser.id, group_name: currentGroupName, last_read_at: new Date().toISOString() },
          { onConflict: 'user_id,group_name' }
        );
    } catch {
      // ignore
    }
  }

  function render() {
    const container = document.getElementById('chat-container');
    if (!container) return;

    container.innerHTML = `
      ${renderSidebar()}
      ${renderMainArea()}
      ${renderEmojiPicker()}
      ${renderEventForm()}
    `;

    loadMessages();
    setupMessageInput();
  }

  function renderSidebar() {
    const pinned = window.__chatPinnedMessages || [];
    return `
      <aside class="chat-sidebar" id="chat-sidebar">
        <div class="chat-sidebar-header">
          <button class="chat-sidebar-back" onclick="window.history.back()">← Voltar</button>
          <h2 class="chat-sidebar-title">${escapeHtml(currentGroupName)}</h2>
          <button class="chat-sidebar-close" onclick="ChatController.toggleSidebar()">✕</button>
        </div>
        <div class="chat-sidebar-section">
          <h3 class="chat-sidebar-section-title">Membros (${groupMembers.length})</h3>
          <div class="chat-members-list">
            ${groupMembers.map(m => `
              <div class="chat-member-item">
                <div class="chat-member-avatar">
                  ${m.avatar_url ? `<img src="${escapeHtml(m.avatar_url)}" alt="${escapeHtml(m.name)}" />` : escapeHtml(m.name?.charAt(0).toUpperCase())}
                </div>
                <span class="chat-member-name">${escapeHtml(m.name || 'Usuário')}</span>
                ${m.id === currentUser.id ? '<span class="chat-member-badge">(você)</span>' : ''}
              </div>
            `).join('')}
          </div>
        </div>
        <div class="chat-sidebar-section">
          <h3 class="chat-sidebar-section-title">Mensagens Fixadas</h3>
          <div id="pinned-messages-list" class="chat-pinned-list">
            <p class="chat-empty-msg">Nenhuma mensagem fixada.</p>
          </div>
        </div>
        <div class="chat-sidebar-section">
          <h3 class="chat-sidebar-section-title">Eventos (${groupEvents.length})</h3>
          <div id="sidebar-events-list" class="chat-events-list">
            ${groupEvents.length > 0 ? groupEvents.map(e => {
              const isPast = new Date(e.event_time) < new Date();
              const statusLabel = isPast ? 'Encerrado' : formatDateTime(e.event_time);
              return `
              <div class="chat-event-item ${isPast ? 'past' : 'upcoming'}">
                <span class="chat-event-emoji">📅</span>
                <div class="chat-event-info">
                  <span class="chat-event-title">${escapeHtml(e.title)}</span>
                  <span class="chat-event-meta">${statusLabel} · por ${escapeHtml(e.created_by_name)}</span>
                </div>
              </div>
            `;
            }).join('') : '<p class="chat-empty-msg">Nenhum evento recente.</p>'}
          </div>
        </div>
        <div class="chat-sidebar-section">
          <h3 class="chat-sidebar-section-title">Configurações</h3>
          <button class="chat-setting-btn ${isMuted ? 'muted' : ''}" onclick="ChatController.toggleMute()">
            ${isMuted ? '🔇 Desativar silêncio' : '🔔 Silenciar grupo'}
          </button>
          <button class="chat-setting-btn" onclick="ChatController.showEventForm()">
            📅 Criar evento
          </button>
        </div>
      </aside>
    `;
  }

  function renderMainArea() {
    return `
      <main class="chat-main">
        <header class="chat-header">
          <button class="chat-menu-btn" onclick="ChatController.toggleSidebar()">☰</button>
          <div class="chat-header-info">
            <strong class="chat-header-name">${escapeHtml(currentGroupName)}</strong>
            <span class="chat-header-members">${groupMembers.length} membros</span>
          </div>
          <div class="chat-header-actions">
            <button class="chat-header-action-btn" onclick="ChatController.showEventForm()" title="Criar evento">📅</button>
            <button class="chat-header-action-btn ${isMuted ? 'muted' : ''}" onclick="ChatController.toggleMute()" title="${isMuted ? 'Ativar notificações' : 'Silenciar'}">${isMuted ? '🔇' : '🔔'}</button>
          </div>
        </header>

        <div class="chat-messages" id="chat-messages">
          <div class="chat-loading">Carregando mensagens...</div>
        </div>

        ${renderMessageInput()}
      </main>
    `;
  }

  function renderMessageInput() {
    return `
      <div class="chat-input-area">
        <div class="chat-input-toolbar">
          <button class="chat-toolbar-btn" onclick="ChatController.toggleEmojiPicker()" title="Emojis">😊</button>
          <button class="chat-toolbar-btn" onclick="ChatController.attachFile('image')" title="Imagem">🖼️</button>
          <button class="chat-toolbar-btn" onclick="ChatController.attachFile('video')" title="Vídeo">🎬</button>
          <button class="chat-toolbar-btn" onclick="ChatController.attachFile('audio')" title="Áudio">🎵</button>
          <button class="chat-toolbar-btn" onclick="ChatController.showEventForm()" title="Evento">📅</button>
        </div>
        <div class="chat-input-row">
          <input type="text" class="chat-input" id="chat-input" placeholder="Conversar em ${escapeHtml(currentGroupName)}..." autocomplete="off" />
          <button class="chat-send-btn" id="chat-send-btn" onclick="ChatController.sendMessage()">➤</button>
        </div>
        <div class="chat-recording" id="chat-recording" style="display:none;">
          <span class="recording-dot"></span>
          <span>Gravando áudio...</span>
          <button class="chat-stop-rec-btn" onclick="ChatController.stopRecording()">⏹ Parar</button>
          <button class="chat-cancel-rec-btn" onclick="ChatController.cancelRecording()">✕</button>
        </div>
        <input type="file" id="chat-file-input" style="display:none;" accept="image/*,video/*,audio/*" onchange="ChatController.handleFileSelect(event)" />
      </div>
    `;
  }

  function renderEmojiPicker() {
    return `
      <div class="emoji-picker-overlay hidden" id="emoji-picker-overlay" onclick="ChatController.toggleEmojiPicker()">
        <div class="emoji-picker" onclick="event.stopPropagation()">
          <div class="emoji-picker-header">Emojis</div>
          <div class="emoji-grid">
            ${EMOJIS.map(e => `<button class="emoji-btn" onclick="ChatController.insertEmoji('${e}')">${e}</button>`).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderEventForm() {
    return `
      <div class="event-form-overlay hidden" id="event-form-overlay" onclick="ChatController.hideEventForm()">
        <div class="event-form-card" onclick="event.stopPropagation()">
          <h3>Criar Evento</h3>
          <div class="event-field">
            <label>Título</label>
            <input type="text" class="form-input" id="event-title" placeholder="Ex: Treino de sábado" />
          </div>
          <div class="event-field">
            <label>Descrição</label>
            <textarea class="form-input" id="event-desc" rows="3" placeholder="Detalhes do evento..."></textarea>
          </div>
          <div class="event-field">
            <label>Local</label>
            <input type="text" class="form-input" id="event-location" placeholder="Onde será?" />
          </div>
          <div class="event-field">
            <label>Data e Horário</label>
            <input type="datetime-local" class="form-input" id="event-time" />
          </div>
          <div class="event-actions">
            <button class="btn-cancel" onclick="ChatController.hideEventForm()">Cancelar</button>
            <button class="btn-primary" onclick="ChatController.createEvent()">Criar Evento 🚀</button>
          </div>
        </div>
      </div>
    `;
  }

  async function loadMessages() {
    if (!currentChatId) {
      const messagesEl = document.getElementById('chat-messages');
      if (messagesEl) {
        messagesEl.innerHTML = `
          <div class="chat-welcome">
            <div class="chat-welcome-emoji">⚠️</div>
            <h3>Chat indisponível</h3>
            <p>Execute a migração SQL para habilitar o chat.</p>
          </div>
        `;
      }
      return;
    }

    const { data, error } = await supabaseApp
      .from('chat_messages')
      .select('*')
      .eq('chat_id', currentChatId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Erro ao carregar mensagens:', error);
      const messagesEl = document.getElementById('chat-messages');
      if (messagesEl) {
        messagesEl.innerHTML = `
          <div class="chat-welcome">
            <div class="chat-welcome-emoji">⚠️</div>
            <h3>Erro ao carregar mensagens</h3>
            <p>${error.message}</p>
          </div>
        `;
      }
      return;
    }

    const messagesEl = document.getElementById('chat-messages');
    if (!messagesEl) return;

    if (!data || data.length === 0) {
      messagesEl.innerHTML = `
        <div class="chat-welcome">
          <div class="chat-welcome-emoji">💬</div>
          <h3>Bem-vindo ao chat do ${currentGroupName}!</h3>
          <p>Seja o primeiro a enviar uma mensagem.</p>
        </div>
      `;
      return;
    }

    messagesEl.innerHTML = data.map(msg => renderMessage(msg)).join('');
    loadPinnedMessages(data);
    messagesEl.scrollTop = messagesEl.scrollHeight;

    data.forEach(msg => {
      if (msg.message_type === 'event') {
        const eventData = (() => { try { return JSON.parse(msg.content); } catch { return null; } })();
        if (eventData?.eventId) {
          setTimeout(() => loadEventResults(eventData.eventId), 300);
        }
      }
    });
  }

  function renderMessage(msg) {
    const isOwn = msg.user_id === currentUser.id;
    const isPinned = msg.pinned;
    const time = formatTime(msg.created_at);

    if (msg.message_type === 'event') {
      return renderEventMessage(msg);
    }

    let contentHtml = '';
    if (msg.message_type === 'image' && msg.file_url) {
      contentHtml = `<img src="${escapeHtml(msg.file_url)}" alt="imagem" class="chat-msg-image" onclick="ChatController.openFullscreen(this.src)" />`;
    } else if (msg.message_type === 'video' && msg.file_url) {
      contentHtml = `<video src="${escapeHtml(msg.file_url)}" controls class="chat-msg-video"></video>`;
    } else if (msg.message_type === 'audio' && msg.file_url) {
      contentHtml = `<audio src="${escapeHtml(msg.file_url)}" controls class="chat-msg-audio"></audio>`;
    }

    const parsedContent = msg.content ? parseMentions(escapeHtml(msg.content)) : '';

    return `
      <div class="chat-msg ${isOwn ? 'own' : ''} ${isPinned ? 'pinned' : ''}" data-msg-id="${escapeHtml(msg.id)}">
        ${isPinned ? '<div class="chat-msg-pin-badge">📌 Fixada</div>' : ''}
        <div class="chat-msg-avatar">
          ${msg.user_avatar ? `<img src="${escapeHtml(msg.user_avatar)}" alt="${escapeHtml(msg.user_name)}" />` : escapeHtml(msg.user_name?.charAt(0).toUpperCase())}
        </div>
        <div class="chat-msg-body">
          <div class="chat-msg-header">
            <span class="chat-msg-author">${escapeHtml(msg.user_name)}</span>
            <span class="chat-msg-time">${time}</span>
          </div>
          ${parsedContent ? `<div class="chat-msg-content">${parsedContent}</div>` : ''}
          ${contentHtml}
          <div class="chat-msg-actions">
            ${!isOwn ? `<button class="chat-msg-action" onclick="ChatController.mentionUser('${escapeHtml(msg.user_name).replace(/'/g, "\\'")}')">@</button>` : ''}
            <button class="chat-msg-action" onclick="ChatController.pinMessage('${escapeHtml(msg.id)}')">📌</button>
            <button class="chat-msg-action" onclick="ChatController.replyTo('${escapeHtml(msg.id)}', '${escapeHtml(msg.user_name).replace(/'/g, "\\'")}')">↩</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderEventMessage(msg) {
    const isOwn = msg.user_id === currentUser.id;
    const eventData = (() => {
      try { return JSON.parse(msg.content); } catch { return null; }
    })();

    if (!eventData) return '';

    return `
      <div class="chat-msg event-msg ${isOwn ? 'own' : ''}" data-msg-id="${escapeHtml(msg.id)}" data-event-id="${escapeHtml(eventData.eventId)}">
        <div class="chat-msg-avatar">
          ${msg.user_avatar ? `<img src="${escapeHtml(msg.user_avatar)}" alt="${escapeHtml(msg.user_name)}" />` : escapeHtml(msg.user_name?.charAt(0).toUpperCase())}
        </div>
        <div class="chat-msg-body">
          <div class="chat-msg-header">
            <span class="chat-msg-author">${escapeHtml(msg.user_name)}</span>
            <span class="chat-msg-time">📅 Evento</span>
          </div>
          <div class="event-card" id="event-${escapeHtml(eventData.eventId)}">
            <div class="event-card-header">
              <span class="event-card-emoji">📅</span>
              <div>
                <strong class="event-card-title">${escapeHtml(eventData.title)}</strong>
                <span class="event-card-meta">por ${escapeHtml(msg.user_name)}</span>
              </div>
            </div>
            ${eventData.description ? `<p class="event-card-desc">${escapeHtml(eventData.description)}</p>` : ''}
            <div class="event-card-details">
              ${eventData.location ? `<span>📍 ${escapeHtml(eventData.location)}</span>` : ''}
              ${eventData.time ? `<span>⏰ ${formatDateTime(eventData.time)}</span>` : ''}
            </div>
            <div class="event-card-poll" id="event-poll-${escapeHtml(eventData.eventId)}">
              <div class="event-poll-options">
                <button class="event-poll-btn going" onclick="ChatController.voteEvent('${escapeHtml(eventData.eventId)}', 'going')">✅ Vou participar</button>
                <button class="event-poll-btn not-going" onclick="ChatController.voteEvent('${escapeHtml(eventData.eventId)}', 'not_going')">❌ Não vou</button>
              </div>
              <div class="event-poll-results" id="event-results-${escapeHtml(eventData.eventId)}"></div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function parseMentions(text) {
    if (!text) return '';
    return text.replace(/@([^\s,.;:!?)\]}\n]+)/g, (match, name) => {
      return `<span class="chat-mention">@${escapeHtml(name)}</span>`;
    });
  }

  function setupMessageInput() {
    const input = document.getElementById('chat-input');
    if (!input) return;

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });

    input.addEventListener('input', () => {
      showMentionSuggestions(input.value);
    });
  }

  function showMentionSuggestions(value) {
    let existing = document.getElementById('mention-suggestions');
    if (existing) existing.remove();

    const match = value.match(/@([^\s,.;:!?)\]}\n]*)$/);
    if (!match) return;

    const query = match[1].toLowerCase();
    if (query.length < 1) return;

    const matches = groupMembers.filter(m =>
      (m.name || '').toLowerCase().includes(query)
    ).slice(0, 5);

    if (matches.length === 0) return;

    const input = document.getElementById('chat-input');
    const rect = input.getBoundingClientRect();

    const el = document.createElement('div');
    el.id = 'mention-suggestions';
    el.className = 'mention-suggestions';
    el.style.top = (rect.bottom + 4) + 'px';
    el.style.left = rect.left + 'px';
    el.innerHTML = matches.map(m => `
      <button class="mention-item" onclick="ChatController.selectMention('${escapeHtml(m.name).replace(/'/g, "\\'")}')">
        <div class="mention-avatar">
          ${m.avatar_url ? `<img src="${escapeHtml(m.avatar_url)}" />` : escapeHtml(m.name?.charAt(0).toUpperCase())}
        </div>
        <span>${escapeHtml(m.name)}</span>
      </button>
    `).join('');

    document.body.appendChild(el);
  }

  function selectMention(name) {
    const input = document.getElementById('chat-input');
    if (!input) return;
    const match = input.value.match(/@([^\s,.;:!?)\]}\n]*)$/);
    if (match) {
      const before = input.value.substring(0, match.index);
      const after = input.value.substring(match.index + match[0].length);
      input.value = before + `@${name} ` + after;
    }
    const existing = document.getElementById('mention-suggestions');
    if (existing) existing.remove();
    input.focus();
  }

  async function sendMessage(content, messageType = 'text', fileUrl = null) {
    if (content === undefined) {
      const input = document.getElementById('chat-input');
      content = input?.value?.trim() || '';
    }
    if (!content && !fileUrl) return;
    if (!currentChatId) {
      ToastController.show('Chat não inicializado. Recarregue a página.');
      return;
    }

    const mentions = extractMentions(content || '');

    const insertData = {
      chat_id: currentChatId,
      user_id: currentUser.id,
      user_name: currentUser.name,
      content: content || '',
      message_type: messageType,
    };

    if (fileUrl) insertData.file_url = fileUrl;
    if (mentions.length > 0) insertData.mentions = mentions;

    const { data, error } = await supabaseApp
      .from('chat_messages')
      .insert(insertData)
      .select()
      .single();

    if (error) {
      ToastController.show('Erro ao enviar mensagem: ' + error.message);
      console.error(error);
      return;
    }

    const messagesEl = document.getElementById('chat-messages');
    const welcome = messagesEl?.querySelector('.chat-welcome');
    if (welcome) welcome.remove();

    messagesEl?.insertAdjacentHTML('beforeend', renderMessage(data));
    if (messagesEl) messagesEl.scrollTop = messagesEl.scrollHeight;

    const input = document.getElementById('chat-input');
    if (input) input.value = '';

    await notifyMentionedUsers(mentions, data.id);
  }

  function extractMentions(text) {
    const matches = text.match(/@([^\s,.;:!?)\]}\n]+)/g);
    if (!matches) return [];
    return matches.map(m => m.substring(1).trim());
  }

  async function notifyMentionedUsers(mentions, messageId) {
    for (const mentionedName of mentions) {
      const member = groupMembers.find(m => m.name === mentionedName);
      if (!member || member.id === currentUser.id) continue;

      try {
        const { data: muteCheck } = await supabaseApp
          .from('group_mutes')
          .select('id')
          .eq('user_id', member.id)
          .eq('group_name', currentGroupName)
          .maybeSingle();

        if (muteCheck) continue;

        ToastController.show(`Notificação enviada para ${mentionedName}`);
      } catch {
        // ignore
      }
    }
  }

  async function attachFile(type) {
    const input = document.getElementById('chat-file-input');
    if (!input) return;

    if (type === 'audio') {
      startRecording();
      return;
    }

    const acceptMap = { image: 'image/*', video: 'video/*' };
    input.accept = acceptMap[type] || '*/*';
    input.dataset.fileType = type;
    input.click();
  }

  async function handleFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;

    const type = event.target.dataset.fileType || file.type.split('/')[0];

    ToastController.show('Enviando arquivo...');

    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `${currentGroupName}/${fileName}`;

    const { data, error } = await supabaseApp.storage
      .from('chat-uploads')
      .upload(filePath, file);

    if (error) {
      ToastController.show('Erro ao enviar arquivo. Tente novamente.');
      console.error(error);
      return;
    }

    const { data: { publicUrl } } = supabaseApp.storage
      .from('chat-uploads')
      .getPublicUrl(filePath);

    const input = document.getElementById('chat-input');
    const content = input?.value?.trim() || '';

    await sendMessage(content, type, publicUrl);
    event.target.value = '';
  }

  function startRecording() {
    navigator.mediaDevices.getUserMedia({ audio: true })
      .then(stream => {
        mediaStream = stream;
        mediaRecorder = new MediaRecorder(stream);
        audioChunks = [];

        mediaRecorder.ondataavailable = (e) => {
          audioChunks.push(e.data);
        };

        mediaRecorder.onstop = async () => {
          const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
          const file = new File([audioBlob], 'recording.webm', { type: 'audio/webm' });

          ToastController.show('Enviando áudio...');

          const fileName = `${Date.now()}-recording.webm`;
          const filePath = `${currentGroupName}/${fileName}`;

          const { data, error } = await supabaseApp.storage
            .from('chat-uploads')
            .upload(filePath, file);

          if (error) {
            ToastController.show('Erro ao enviar áudio.');
            return;
          }

          const { data: { publicUrl } } = supabaseApp.storage
            .from('chat-uploads')
            .getPublicUrl(filePath);

          await sendMessage('', 'audio', publicUrl);
        };

        mediaRecorder.start();

        const recEl = document.getElementById('chat-recording');
        if (recEl) recEl.style.display = 'flex';
      })
      .catch(err => {
        ToastController.show('Não foi possível acessar o microfone.');
        console.error(err);
      });
  }

  function stopRecording() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
      mediaRecorder = null;
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach(t => t.stop());
      mediaStream = null;
    }
    const recEl = document.getElementById('chat-recording');
    if (recEl) recEl.style.display = 'none';
  }

  function cancelRecording() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
      mediaRecorder = null;
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach(t => t.stop());
      mediaStream = null;
    }
    audioChunks = [];
    const recEl = document.getElementById('chat-recording');
    if (recEl) recEl.style.display = 'none';
  }

  function mentionUser(name) {
    const input = document.getElementById('chat-input');
    if (input) {
      input.value += ` @${name}`;
      input.focus();
    }
  }

  function replyTo(msgId, userName) {
    const input = document.getElementById('chat-input');
    if (input) {
      input.value = `@${userName} `;
      input.focus();
    }
  }

  async function pinMessage(msgId) {
    const { error } = await supabaseApp
      .from('chat_messages')
      .update({ pinned: true, pinned_at: new Date().toISOString() })
      .eq('id', msgId);

    if (error) {
      ToastController.show('Erro ao fixar mensagem.');
      return;
    }

    ToastController.show('Mensagem fixada! 📌');

    const msgEl = document.querySelector(`[data-msg-id="${CSS.escape(msgId)}"]`);
    if (msgEl) msgEl.classList.add('pinned');

    const badge = msgEl?.querySelector('.chat-msg-pin-badge');
    if (!badge) {
      const header = msgEl?.querySelector('.chat-msg-header');
      if (header) {
        header.insertAdjacentHTML('beforebegin', '<div class="chat-msg-pin-badge">📌 Fixada</div>');
      }
    }

    loadPinnedMessages();
  }

  async function loadPinnedMessages(messages) {
    if (!messages) {
      const { data } = await supabaseApp
        .from('chat_messages')
        .select('*')
        .eq('chat_id', currentChatId)
        .eq('pinned', true)
        .order('pinned_at', { ascending: false });
      messages = data || [];
    } else {
      messages = messages.filter(m => m.pinned);
    }

    window.__chatPinnedMessages = messages;

    const list = document.getElementById('pinned-messages-list');
    if (!list) return;

    if (messages.length === 0) {
      list.innerHTML = '<p class="chat-empty-msg">Nenhuma mensagem fixada.</p>';
      return;
    }

    list.innerHTML = messages.map(m => {
      const displayContent = m.content || '[arquivo]';
      const truncated = displayContent.length > 60 ? displayContent.substring(0, 60) + '...' : displayContent;
      return `
        <div class="pinned-msg-item" onclick="ChatController.scrollToMessage('${escapeHtml(m.id)}')">
          <div class="pinned-msg-author">${escapeHtml(m.user_name)}</div>
          <div class="pinned-msg-content">${escapeHtml(truncated)}</div>
        </div>
      `;
    }).join('');
  }

  function scrollToMessage(msgId) {
    const el = document.querySelector(`[data-msg-id="${CSS.escape(msgId)}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('msg-highlight');
      setTimeout(() => el.classList.remove('msg-highlight'), 2000);
    }
  }

  async function toggleMute() {
    isMuted = !isMuted;

    if (isMuted) {
      const { error } = await supabaseApp.from('group_mutes').insert({
        user_id: currentUser.id,
        group_name: currentGroupName,
      });
      if (error) {
        isMuted = false;
        ToastController.show('Erro ao silenciar grupo.');
        return;
      }
      ToastController.show('Grupo silenciado 🔇');
    } else {
      const { error } = await supabaseApp.from('group_mutes').delete().match({
        user_id: currentUser.id,
        group_name: currentGroupName,
      });
      if (error) {
        isMuted = true;
        ToastController.show('Erro ao ativar notificações.');
        return;
      }
      ToastController.show('Notificações ativadas 🔔');
    }

    render();
  }

  function toggleSidebar() {
    const sidebar = document.getElementById('chat-sidebar');
    if (sidebar) sidebar.classList.toggle('open');
  }

  function toggleEmojiPicker() {
    showEmojiPicker = !showEmojiPicker;
    const overlay = document.getElementById('emoji-picker-overlay');
    if (overlay) overlay.classList.toggle('hidden', !showEmojiPicker);
  }

  function insertEmoji(emoji) {
    const input = document.getElementById('chat-input');
    if (input) {
      input.value += emoji;
      input.focus();
    }
  }

  function showEventForm() {
    isShowingEventForm = true;
    const overlay = document.getElementById('event-form-overlay');
    if (overlay) overlay.classList.remove('hidden');
  }

  function hideEventForm() {
    isShowingEventForm = false;
    const overlay = document.getElementById('event-form-overlay');
    if (overlay) overlay.classList.add('hidden');
  }

  async function createEvent() {
    const title = document.getElementById('event-title')?.value?.trim();
    const description = document.getElementById('event-desc')?.value?.trim();
    const location = document.getElementById('event-location')?.value?.trim();
    const time = document.getElementById('event-time')?.value;

    if (!title) {
      ToastController.show('Digite um título para o evento.');
      return;
    }
    if (!time) {
      ToastController.show('Selecione data e horário.');
      return;
    }

    const { data: eventData, error: eventError } = await supabaseApp
      .from('events')
      .insert({
        group_name: currentGroupName,
        title,
        description,
        location,
        event_time: new Date(time).toISOString(),
        created_by: currentUser.id,
        created_by_name: currentUser.name,
      })
      .select()
      .single();

    if (eventError) {
      ToastController.show('Erro ao criar evento.');
      console.error(eventError);
      return;
    }

    const eventPayload = JSON.stringify({
      eventId: eventData.id,
      title,
      description,
      location,
      time: new Date(time).toISOString(),
    });

    await sendMessage(eventPayload, 'event');

    await loadEvents();
    updateSidebarEvents();

    hideEventForm();
    ToastController.show(`Evento "${title}" criado! 📅`);

    document.getElementById('event-title').value = '';
    document.getElementById('event-desc').value = '';
    document.getElementById('event-location').value = '';
    document.getElementById('event-time').value = '';
  }

  async function voteEvent(eventId, status) {
    const { error } = await supabaseApp
      .from('event_participants')
      .upsert(
        {
          event_id: eventId,
          user_id: currentUser.id,
          user_name: currentUser.name,
          status,
        },
        { onConflict: 'event_id,user_id' }
      );

    if (error) {
      ToastController.show('Erro ao votar.');
      return;
    }

    loadEventResults(eventId);
  }

  async function loadEventResults(eventId) {
    const { data } = await supabaseApp
      .from('event_participants')
      .select('*')
      .eq('event_id', eventId);

    if (!data) return;

    const going = data.filter(p => p.status === 'going');
    const notGoing = data.filter(p => p.status === 'not_going');
    const total = data.length;

    const resultsEl = document.getElementById(`event-results-${eventId}`);
    if (!resultsEl) return;

    const goingPct = total > 0 ? Math.round((going.length / total) * 100) : 0;
    const notGoingPct = total > 0 ? Math.round((notGoing.length / total) * 100) : 0;

    resultsEl.innerHTML = `
      <div class="event-result-bar">
        <div class="event-result-segment going" style="width:${goingPct}%">
          <span>✅ ${going.length}</span>
        </div>
        <div class="event-result-segment not-going" style="width:${notGoingPct}%">
          <span>❌ ${notGoing.length}</span>
        </div>
      </div>
      <div class="event-result-names">
        ${going.length > 0 ? `<div class="event-names-group"><strong>Vão (${going.length}):</strong> ${going.map(p => p.user_name).join(', ')}</div>` : ''}
        ${notGoing.length > 0 ? `<div class="event-names-group"><strong>Não vão (${notGoing.length}):</strong> ${notGoing.map(p => p.user_name).join(', ')}</div>` : ''}
      </div>
    `;
  }

  async function subscribeToMessages() {
    if (!currentChatId) return;

    if (messageSubscription) {
      messageSubscription.unsubscribe();
    }

    try {
      messageSubscription = supabaseApp
        .channel('chat-messages')
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `chat_id=eq.${currentChatId}` },
          (payload) => {
          const msg = payload.new;
          if (msg.user_id === currentUser.id) return;

          const messagesEl = document.getElementById('chat-messages');
          const welcome = messagesEl?.querySelector('.chat-welcome');
          if (welcome) welcome.remove();

          messagesEl?.insertAdjacentHTML('beforeend', renderMessage(msg));
          messagesEl.scrollTop = messagesEl.scrollHeight;

          if (msg.message_type === 'event') {
            const eventData = (() => { try { return JSON.parse(msg.content); } catch { return null; } })();
            if (eventData) {
              loadEvents().then(() => updateSidebarEvents());
              setTimeout(() => loadEventResults(eventData.eventId), 500);
            }
          }

          if (!isMuted) {
            showNotificationToast(msg);
          }
        }
      )
      .subscribe();
    } catch (err) {
      console.error('Erro ao conectar ao chat em tempo real:', err);
    }
  }

  function showNotificationToast(msg) {
    const preview = msg.message_type === 'image' ? '📷 Imagem' :
                    msg.message_type === 'video' ? '🎬 Vídeo' :
                    msg.message_type === 'audio' ? '🎵 Áudio' :
                    msg.message_type === 'event' ? '📅 Evento' :
                    msg.content?.substring(0, 50) || '';

    ToastController.show(`${msg.user_name}: ${preview}`);
  }

  function openFullscreen(src) {
    const overlay = document.createElement('div');
    overlay.className = 'chat-image-fullscreen';
    overlay.onclick = () => overlay.remove();
    overlay.innerHTML = `<img src="${src}" alt="fullscreen" />`;
    document.body.appendChild(overlay);
  }

  async function cleanup() {
    await markAsRead();
    if (messageSubscription) {
      messageSubscription.unsubscribe();
      messageSubscription = null;
    }
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
      mediaRecorder = null;
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach(t => t.stop());
      mediaStream = null;
    }
    currentGroupName = null;
    currentChatId = null;
  }

  function formatTime(iso) {
    const d = new Date(iso);
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  function formatDateTime(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('pt-BR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }

  return {
    init, sendMessage, attachFile, handleFileSelect, startRecording, stopRecording, cancelRecording,
    mentionUser, replyTo, selectMention, pinMessage, scrollToMessage,
    toggleMute, toggleSidebar, toggleEmojiPicker, insertEmoji,
    showEventForm, hideEventForm, createEvent, voteEvent,
    openFullscreen, cleanup, loadEventResults,
  };
})();
