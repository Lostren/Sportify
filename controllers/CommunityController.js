// ============================================================
//  COMMUNITY CONTROLLER
// ============================================================

const CommunityController = (() => {
  let allGroups = [];
  let currentFilter = 'all';

  const mockGroups = [
    {
      name: "Iniciantes Unidos",
      members: 243,
      level: "Iniciante",
      activity: "Ativo agora",
      emoji: "🌱",
      location: "Parque da Cidade",
    },
    {
      name: "Treino da Manhã",
      members: 178,
      level: "Todos os níveis",
      activity: "Ontem às 07h",
      emoji: "🌅",
      location: "Praia do Canto",
    },
    {
      name: "Desafio 30 Dias",
      members: 512,
      level: "Intermediário",
      activity: "Há 2 horas",
      emoji: "🔥",
      location: "Academia Smart Fit",
    },
    {
      name: "Fim de Semana Ativo",
      members: 89,
      level: "Todos os níveis",
      activity: "Há 3 dias",
      emoji: "🎯",
      location: "Quadra Poliesportiva",
    },
    {
      name: "Elite Training",
      members: 67,
      level: "Avançado",
      activity: "Ativo agora",
      emoji: "⚡",
      location: "Crossfit Box Central",
    },
  ];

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

  async function render() {
    const state = AppController.getState();
    const sport = state.selectedSport;
    if (!sport) { window.location.href = "../views/index.html"; return; }

    const userGroups = await loadUserGroups();
    
    const groups = sport.groups
      ? sport.groups.map((g, i) => {
          const levelIndex = i % 3;
          const levels = ["Iniciante", "Intermediário", "Avançado"];
          return {
            name: g.split("—")[0].trim(),
            desc: g.split("—")[1]?.trim() || "",
            members: Math.floor(Math.random() * 400) + 50,
            level: levels[levelIndex],
            activity: "Ativo",
            emoji: sport.emoji,
            location: sport.where?.[0] || "A definir",
          };
        })
      : [];

    allGroups = [...groups, ...mockGroups];
    currentFilter = 'all';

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

      <div class="community-filters">
        <button class="filter-btn ${currentFilter === 'all' ? 'active' : ''}" onclick="CommunityController.filterByLevel(event, 'all')">Todos</button>
        <button class="filter-btn ${currentFilter === 'Iniciante' ? 'active' : ''}" onclick="CommunityController.filterByLevel(event, 'Iniciante')">🌱 Iniciante</button>
        <button class="filter-btn ${currentFilter === 'Intermediário' ? 'active' : ''}" onclick="CommunityController.filterByLevel(event, 'Intermediário')">🔥 Intermediário</button>
        <button class="filter-btn ${currentFilter === 'Avançado' ? 'active' : ''}" onclick="CommunityController.filterByLevel(event, 'Avançado')">⚡ Avançado</button>
      </div>

      <div class="groups-grid" id="groups-grid">
        ${renderGroups(allGroups, userGroups)}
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
          return `
      <div class="group-card" data-level="${g.level}" style="animation-delay: ${i * 0.07}s">
        <div class="group-card-top">
          <span class="group-emoji">${g.emoji}</span>
          <div class="group-info">
            <strong class="group-name">${g.name}</strong>
            <span class="group-desc">${g.desc || g.level}${g.location ? ` • ${g.location}` : ''}</span>
          </div>
        </div>
        <div class="group-card-bottom">
          <span class="group-members">👥 ${g.members} membros</span>
          <span class="group-activity">${g.activity}</span>
          <span class="group-level-badge level-${g.level.toLowerCase().replace(' ', '-')}">${g.level}</span>
        </div>
        <button class="group-join-btn ${isJoined ? 'joined' : ''}" ${isJoined ? 'disabled' : ''} onclick="CommunityController.joinGroup(this, '${g.name}')">${isJoined ? '✓ Participando!' : 'Entrar no grupo'}</button>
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

  async function filterByLevel(event, level) {
    currentFilter = level;
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    const userGroups = await loadUserGroups();
    let filtered = allGroups;
    if (level !== 'all') {
      filtered = allGroups.filter(g => g.level === level || g.level === 'Todos os níveis');
    }
    
    const grid = document.getElementById('groups-grid');
    if (grid) {
      grid.innerHTML = renderGroups(filtered, userGroups);
    }
  }

  async function joinGroup(btn, name) {
    const card = btn.closest('.group-card');
    const loc = card?.querySelector('.group-desc')?.textContent?.split('•')?.[1]?.trim() || 'A definir';
    
    btn.textContent = "✓ Participando!";
    btn.classList.add("joined");
    btn.disabled = true;
    ToastController.show(`Você entrou no grupo "${name}"! 🎉`);
    
    await saveJoinedGroup(name, loc);
  }

  async function saveJoinedGroup(name, location) {
    const session = await supabaseApp.auth.getSession();
    if (session?.data?.session?.user) {
      await supabaseApp.from('group_members').insert({
        user_id: session.data.session.user.id,
        group_name: name,
        location: location || "A definir",
        joined_at: new Date().toISOString()
      });
    }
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

  function createGroup() {
    const name = document.getElementById("new-group-name")?.value?.trim();
    const sport = document.getElementById("new-group-sport")?.value?.trim();
    const level = document.getElementById("new-group-level")?.value?.trim();
    const location = document.getElementById("new-group-location")?.value?.trim();
    
    if (!name) {
      ToastController.show('Digite um nome para o grupo.');
      return;
    }
    
    const state = AppController.getState();
    const sportEmoji = state.selectedSport ? state.selectedSport.emoji : '🏆';
    
    const newGroup = {
      name: name,
      members: 1,
      level: level,
      location: location || "A definir",
      activity: "Agora mesmo",
      emoji: sportEmoji,
      desc: sport || state.selectedSport?.name || "Grupo novo",
    };
    
    allGroups.unshift(newGroup);
    
    const grid = document.getElementById('groups-grid');
    if (grid) {
      let filtered = allGroups;
      if (currentFilter !== 'all') {
        filtered = allGroups.filter(g => g.level === currentFilter || g.level === 'Todos os níveis');
      }
      grid.innerHTML = renderGroups(filtered);
    }
    
    hideCreateForm();
    ToastController.show(`Grupo "${name}" criado com sucesso! 🚀`);
  }

  return { render, filter, filterByLevel, joinGroup, showCreateForm, hideCreateForm, createGroup, loadUserGroups };
})();