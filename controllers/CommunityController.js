// ============================================================
//  COMMUNITY CONTROLLER
// ============================================================

const CommunityController = (() => {
  let allGroups = [];
  let currentFilter = 'all';
  let currentCityFilter = '';
  let memberCountsCache = {};

  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  const mockGroups = [
    {
      name: "Iniciantes Unidos",
      level: "Iniciante",
      activity: "Ativo agora",
      emoji: "🌱",
      location: "Parque da Cidade",
    },
    {
      name: "Treino da Manhã",
      level: "Todos os níveis",
      activity: "Ontem às 07h",
      emoji: "🌅",
      location: "Praia do Canto",
    },
    {
      name: "Desafio 30 Dias",
      level: "Intermediário",
      activity: "Há 2 horas",
      emoji: "🔥",
      location: "Academia Smart Fit",
    },
    {
      name: "Fim de Semana Ativo",
      level: "Todos os níveis",
      activity: "Há 3 dias",
      emoji: "🎯",
      location: "Quadra Poliesportiva",
    },
    {
      name: "Elite Training",
      level: "Avançado",
      activity: "Ativo agora",
      emoji: "⚡",
      location: "Crossfit Box Central",
    },
  ];

  async function loadGroupMemberCounts() {
    const { data, error } = await supabaseApp
      .from('group_members')
      .select('group_name');

    if (error || !data) {
      console.warn('Erro ao contar membros:', error);
      return {};
    }

    const counts = {};
    data.forEach(row => {
      counts[row.group_name] = (counts[row.group_name] || 0) + 1;
    });
    return counts;
  }

  async function loadUserGroups() {
    const session = await supabaseApp.auth.getSession();
    if (session?.data?.session?.user) {
      const { data } = await supabaseApp
        .from('group_members')
        .select('group_name')
        .eq('user_id', session.data.session.user.id);
      return data ? data.map(g => g.group_name) : [];
    }
    return [];
  }

  async function loadGroupsFromDatabase(sportId) {
    const { data: dbGroups, error } = await supabaseApp
      .from('groups')
      .select('id, name, sport, level, city_id, cities(name)')
      .order('created_at', { ascending: false });

    if (error || !dbGroups) {
      console.warn('Erro ao carregar grupos do banco:', error);
      return [];
    }

    return dbGroups.map(g => ({
      id: g.id,
      name: g.name,
      city: g.cities?.name || '',
      level: g.level || 'Todos os níveis',
      desc: g.sport || '',
      members: 0,
      activity: "Ativo",
      emoji: '',
      location: "A definir",
    }));
  }

  async function render() {
    const state = AppController.getState();
    const sport = state.selectedSport;
    if (!sport) { window.location.href = "../views/index.html"; return; }

    memberCountsCache = await loadGroupMemberCounts();
    const userGroups = await loadUserGroups();

    const dbGroups = await loadGroupsFromDatabase(sport.id);

    const groups = sport.groups
      ? sport.groups.map((g, i) => {
          const levelIndex = i % 3;
          const levels = ["Iniciante", "Intermediário", "Avançado"];
          const groupName = g.split("—")[0].trim();
          return {
            name: groupName,
            city: '',
            desc: g.split("—")[1]?.trim() || "",
            members: memberCountsCache[groupName] || 0,
            level: levels[levelIndex],
            activity: "Ativo",
            emoji: sport.emoji,
            location: sport.where?.[0] || "A definir",
          };
        })
      : [];

    const mergedMockGroups = mockGroups.map(g => ({
      ...g,
      city: '',
      members: memberCountsCache[g.name] || 0,
    }));

    allGroups = [...dbGroups, ...groups, ...mergedMockGroups];
    currentFilter = 'all';
    currentCityFilter = '';

    const container = document.getElementById("community-container");
    if (!container) return;

    container.innerHTML = `
      <div class="community-header">
        <button class="btn-back" onclick="window.history.back()">← Voltar</button>
        <button class="btn-profile-nav" onclick="AppController.goTo('profile')">👤 Perfil</button>
        <h1 class="community-title">Comunidade</h1>
        <p class="community-subtitle">${sport.emoji} ${sport.name} — encontre sua turma</p>
      </div>

      <div class="community-intro">
        <div class="community-intro-card">
          <span class="community-intro-emoji">🤝</span>
          <div>
            <strong>Aprenda mais rápido em grupo</strong>
            <p>Pessoas que treinam em comunidade têm 65% mais chance de manter a rotina por mais de 3 meses.</p>
          </div>
        </div>
      </div>

      <div class="community-search">
        <input type="text" placeholder="Buscar grupos ou locais..." class="search-input" oninput="CommunityController.filter(this.value)" />
      </div>

      <div class="filters-row">
        <div class="filter-dropdown">
          <button class="filter-dropdown-btn" onclick="CommunityController.toggleCityDropdown(event)">
            <span>Cidade: <span id="city-filter-label">${currentCityFilter || 'Todas'}</span></span>
            <span class="dropdown-arrow">▼</span>
          </button>
          <div class="filter-dropdown-content" id="city-dropdown">
            <button class="${currentCityFilter === '' ? 'active' : ''}" onclick="CommunityController.setCityFilter('')">Todas</button>
            <button class="${currentCityFilter === 'Vitória' ? 'active' : ''}" onclick="CommunityController.setCityFilter('Vitória')">Vitória</button>
            <button class="${currentCityFilter === 'Vila Velha' ? 'active' : ''}" onclick="CommunityController.setCityFilter('Vila Velha')">Vila Velha</button>
            <button class="${currentCityFilter === 'Cariacica' ? 'active' : ''}" onclick="CommunityController.setCityFilter('Cariacica')">Cariacica</button>
            <button class="${currentCityFilter === 'Serra' ? 'active' : ''}" onclick="CommunityController.setCityFilter('Serra')">Serra</button>
          </div>
        </div>

        <div class="filter-dropdown">
          <button class="filter-dropdown-btn" onclick="CommunityController.toggleLevelDropdown(event)">
            <span>Nível: <span id="level-filter-label">${currentFilter === 'all' ? 'Todos' : currentFilter}</span></span>
            <span class="dropdown-arrow">▼</span>
          </button>
          <div class="filter-dropdown-content" id="level-dropdown">
            <button class="${currentFilter === 'all' ? 'active' : ''}" onclick="CommunityController.setLevelFilter('all')">Todos</button>
            <button class="${currentFilter === 'Iniciante' ? 'active' : ''}" onclick="CommunityController.setLevelFilter('Iniciante')">🌱 Iniciante</button>
            <button class="${currentFilter === 'Intermediário' ? 'active' : ''}" onclick="CommunityController.setLevelFilter('Intermediário')">🔥 Intermediário</button>
            <button class="${currentFilter === 'Avançado' ? 'active' : ''}" onclick="CommunityController.setLevelFilter('Avançado')">⚡ Avançado</button>
          </div>
        </div>
      </div>

      <div class="groups-grid" id="groups-grid">
        ${renderGroups(applyFilters(allGroups), userGroups)}
      </div>

      <div class="community-map-hint">
        <span>📍</span>
        <p>Em breve: mapa com locais de prática próximos a você.</p>
      </div>

      <div class="create-group-section">
        <h3>Não encontrou seu grupo?</h3>
        <p>Crie um e reúna pessoas na mesma jornada que você.</p>
        <button class="btn-create-group" onclick="CommunityController.showCreateForm()">+ Criar novo grupo</button>
      </div>

      <div id="create-group-form" class="create-form hidden"></div>
    `;
  }

  function renderGroups(groups, userGroups) {
    if (groups.length === 0) {
      return '<p class="no-groups-text">Nenhum grupo encontrado com esse filtro. 😕</p>';
    }
    
    return groups
      .map(
        (g, i) => {
          const isJoined = userGroups.includes(g.name);
          const memberText = g.members === 0
            ? '👥 Seja o primeiro!'
            : `👥 ${g.members} membro${g.members > 1 ? 's' : ''}`;
          const safeName = escapeHtml(g.name);
          const safeDesc = escapeHtml(g.desc || g.level);
          const safeLocation = g.location ? ` • ${escapeHtml(g.location)}` : '';
          const encodedName = encodeURIComponent(g.name);
          return `
      <div class="group-card" data-level="${escapeHtml(g.level)}" style="animation-delay: ${i * 0.07}s">
        <div class="group-card-top">
          <span class="group-emoji">${g.emoji}</span>
          <div class="group-info">
            <strong class="group-name">${safeName}</strong>
            <span class="group-desc">${safeDesc}${safeLocation}</span>
          </div>
        </div>
        <div class="group-card-bottom">
          <span class="group-members">${memberText}</span>
          <span class="group-activity">${escapeHtml(g.activity)}</span>
          <span class="group-level-badge level-${g.level.toLowerCase().replace(' ', '-')}">${escapeHtml(g.level)}</span>
        </div>
        <div class="group-card-actions">
          <button class="group-chat-btn" ${!isJoined ? 'disabled' : ''} onclick="window.location.href='../views/group-chat.html?group=${encodedName}'">💬 Abrir Chat</button>
          <button class="group-join-btn ${isJoined ? 'joined' : ''}" ${isJoined ? 'disabled' : ''} onclick="CommunityController.joinGroup(this, '${safeName.replace(/'/g, "\\'")}')">${isJoined ? '✓ Participando!' : 'Entrar no grupo'}</button>
        </div>
      </div>
    `;
        }
      )
      .join("");
  }

  function filter(query) {
    const cards = document.querySelectorAll(".group-card");
    const q = query.toLowerCase();
    cards.forEach((card) => {
      const text = card.textContent.toLowerCase();
      card.style.display = text.includes(q) ? "" : "none";
    });
  }

  function toggleCityDropdown(event) {
    if (event) event.stopPropagation();
    const dropdown = document.getElementById('city-dropdown');
    const levelDropdown = document.getElementById('level-dropdown');

    dropdown.classList.toggle('show');
    levelDropdown.classList.remove('show');
  }

  function toggleLevelDropdown(event) {
    if (event) event.stopPropagation();
    const dropdown = document.getElementById('level-dropdown');
    const cityDropdown = document.getElementById('city-dropdown');

    dropdown.classList.toggle('show');
    cityDropdown.classList.remove('show');
  }

  async function setCityFilter(city) {
    currentCityFilter = city;
    document.getElementById('city-dropdown').classList.remove('show');

    const label = document.getElementById('city-filter-label');
    if (label) label.textContent = city || 'Todas';

    const cityButtons = document.querySelectorAll('#city-dropdown button');
    cityButtons.forEach(btn => {
      const btnText = btn.textContent;
      const isActive = (btnText === 'Todas' && (city === '' || city === null || !city)) || (btnText === city);
      btn.classList.toggle('active', isActive);
    });

    const userGroups = await loadUserGroups();
    const grid = document.getElementById('groups-grid');
    if (grid) {
      const filtered = applyFilters(allGroups);
      grid.innerHTML = renderGroups(filtered, userGroups);
    }
  }

  async function setLevelFilter(level) {
    currentFilter = level;
    document.getElementById('level-dropdown').classList.remove('show');

    const label = document.getElementById('level-filter-label');
    if (label) label.textContent = level === 'all' ? 'Todos' : level;

    const levelButtons = document.querySelectorAll('#level-dropdown button');
    const levelMap = { 'Todos': 'all', '🌱 Iniciante': 'Iniciante', '🔥 Intermediário': 'Intermediário', '⚡ Avançado': 'Avançado' };
    levelButtons.forEach(btn => {
      const btnText = btn.textContent;
      const btnLevel = levelMap[btnText];
      const isActive = btnLevel === level;
      btn.classList.toggle('active', isActive);
    });

    const userGroups = await loadUserGroups();
    const grid = document.getElementById('groups-grid');
    if (grid) {
      const filtered = applyFilters(allGroups);
      grid.innerHTML = renderGroups(filtered, userGroups);
    }
  }

  function closeAllDropdowns() {
    document.getElementById('city-dropdown')?.classList.remove('show');
    document.getElementById('level-dropdown')?.classList.remove('show');
  }

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.filter-dropdown')) {
      closeAllDropdowns();
    }
  });

  async function joinGroup(btn, name) {
    const success = await saveJoinedGroup(name);
    
    if (!success) {
      ToastController.show('Erro ao entrar no grupo. Tente novamente.');
      return;
    }
    
    const card = btn.closest('.group-card');
    btn.textContent = "✓ Participando!";
    btn.classList.add("joined");
    btn.disabled = true;
    ToastController.show(`Você entrou no grupo "${name}"! 🎉`);
    
    memberCountsCache[name] = (memberCountsCache[name] || 0) + 1;
    
    const membersEl = card?.querySelector('.group-members');
    if (membersEl) {
      membersEl.textContent = `👥 ${memberCountsCache[name]} membro${memberCountsCache[name] > 1 ? 's' : ''}`;
    }
    
    const chatBtn = card?.querySelector('.group-chat-btn');
    if (chatBtn) {
      chatBtn.disabled = false;
    }
  }

  async function saveJoinedGroup(name) {
    const session = await supabaseApp.auth.getSession();
    if (!session?.data?.session?.user) {
      console.error('Sem sessão autenticada');
      return false;
    }
    
    const { error: insertError } = await supabaseApp.from('group_members').insert({
      user_id: session.data.session.user.id,
      group_name: name
    });

    if (insertError) {
      console.error('Erro no insert, tentando update:', insertError);
      const { error: updateError } = await supabaseApp
        .from('group_members')
        .update({})
        .match({ user_id: session.data.session.user.id, group_name: name });

      if (updateError) {
        console.error('Erro no update:', updateError);
        return false;
      }
    }
    
    return true;
  }

  function showCreateForm() {
    const formEl = document.getElementById("create-group-form");
    if (!formEl) return;
    formEl.classList.remove("hidden");
    formEl.innerHTML = `
      <h4>Criar grupo</h4>
      <div class="create-field">
        <label>Nome do grupo</label>
        <input type="text" placeholder="Ex: Treino Manhã Segunda" class="form-input" id="new-group-name" />
      </div>
      <div class="create-field">
        <label>Cidade</label>
        <select class="form-input" id="new-group-city">
          <option value="">Selecione a cidade...</option>
          <option value="Vitória">Vitória</option>
          <option value="Vila Velha">Vila Velha</option>
          <option value="Cariacica">Cariacica</option>
          <option value="Serra">Serra</option>
        </select>
      </div>
      <div class="create-field">
        <label>Atividade / Esporte</label>
        <input type="text" placeholder="Ex: Corrida, Yoga..." class="form-input" id="new-group-sport" />
      </div>
      <div class="create-field">
        <label>Nível</label>
        <select class="form-input" id="new-group-level">
          <option value="Iniciante">Iniciante</option>
          <option value="Intermediário">Intermediário</option>
          <option value="Avançado">Avançado</option>
          <option value="Todos os níveis">Todos os níveis</option>
        </select>
      </div>
      <div class="create-field">
        <label>Local</label>
        <input type="text" placeholder="Onde o grupo se encontra?" class="form-input" id="new-group-location" />
      </div>
      <div class="create-field">
        <label>Frequência (ex: toda terça às 7h)</label>
        <input type="text" placeholder="Quando vocês treinam?" class="form-input" id="new-group-freq" />
      </div>
      <div class="create-actions">
        <button class="btn-cancel" onclick="CommunityController.hideCreateForm()">Cancelar</button>
        <button class="btn-primary" onclick="CommunityController.createGroup()">Criar grupo 🚀</button>
      </div>
    `;
    formEl.scrollIntoView({ behavior: "smooth" });
  }

  function hideCreateForm() {
    const formEl = document.getElementById("create-group-form");
    if (formEl) formEl.classList.add("hidden");
  }

  async function createGroup() {
    const name = document.getElementById("new-group-name")?.value?.trim();
    const city = document.getElementById("new-group-city")?.value?.trim();
    const sport = document.getElementById("new-group-sport")?.value?.trim();
    const level = document.getElementById("new-group-level")?.value?.trim();
    const location = document.getElementById("new-group-location")?.value?.trim();

    if (!name) {
      ToastController.show('Digite um nome para o grupo.');
      return;
    }

    if (!city) {
      ToastController.show('Selecione uma cidade.');
      return;
    }

    const state = AppController.getState();
    const sportEmoji = state.selectedSport ? state.selectedSport.emoji : '🏆';

    try {
      const { data: { session } } = await supabaseApp.auth.getSession();
      const userId = session?.user?.id || null;

      const { data: cityData, error: cityError } = await supabaseApp
        .from('cities')
        .select('id')
        .ilike('name', city)
        .single();

      if (cityError || !cityData) {
        ToastController.show('Erro ao buscar cidade. Tente novamente.');
        return;
      }

      const { data: groupData, error: groupError } = await supabaseApp
        .from('groups')
        .insert({
          name: name,
          sport: sport || state.selectedSport?.name || null,
          level: level,
          city_id: cityData.id,
          creator_id: userId,
        })
        .select()
        .single();

      if (groupError) {
        console.error('Erro ao criar grupo:', groupError);
        ToastController.show('Erro ao criar grupo. Tente novamente.');
        return;
      }

      const newGroup = {
        id: groupData.id,
        name: name,
        city: city,
        members: 1,
        level: level,
        location: location || "A definir",
        activity: "Agora mesmo",
        emoji: sportEmoji,
        desc: sport || state.selectedSport?.name || "Grupo novo",
      };

      memberCountsCache[name] = 1;
      allGroups.unshift(newGroup);

      const userGroups = await loadUserGroups();
      const grid = document.getElementById('groups-grid');
      if (grid) {
        let filtered = applyFilters(allGroups);
        grid.innerHTML = renderGroups(filtered, userGroups);
      }

      hideCreateForm();
      ToastController.show(`Grupo "${name}" criado com sucesso! 🚀`);
    } catch (err) {
      console.error('Erro ao criar grupo:', err);
      ToastController.show('Erro ao criar grupo. Tente novamente.');
    }
  }

  function applyFilters(groups) {
    let filtered = groups;

    if (currentCityFilter) {
      filtered = filtered.filter(g => g.city === currentCityFilter);
    }

    if (currentFilter !== 'all') {
      filtered = filtered.filter(g => g.level === currentFilter || g.level === 'Todos os níveis');
    }

    return filtered;
  }

  return { render, filter, toggleCityDropdown, toggleLevelDropdown, setCityFilter, setLevelFilter, joinGroup, showCreateForm, hideCreateForm, createGroup, loadUserGroups };
})();