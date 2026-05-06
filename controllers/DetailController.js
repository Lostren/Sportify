// ============================================================
//  DETAIL CONTROLLER
// ============================================================

const DetailController = (() => {
  function render() {
    const state = AppController.getState();
    const sport = state.selectedSport;
    
    if (!sport) {
      window.location.href = "../views/index.html";
      return;
    }

    const container = document.getElementById("detail-container");
    if (!container) return;

    container.innerHTML = `
      <div class="detail-hero" style="--sport-color: ${sport.color}">
        <button class="btn-back" onclick="window.history.back()">← Voltar</button>
        <button class="btn-profile-nav" onclick="AppController.goTo('profile')">👤 Perfil</button>
        <div class="detail-hero-emoji">${sport.emoji}</div>
        <h1 class="detail-title">${sport.name}</h1>
        <p class="detail-subtitle">${sport.tag}</p>
      </div>

      <div class="detail-content">

        <div class="detail-section">
          <h3>Por que você vai amar</h3>
          <ul class="benefits-list">
            ${sport.benefits.map((b) => `<li><span class="benefit-dot"></span>${b}</li>`).join("")}
          </ul>
        </div>

        <div class="detail-fact">
          <span class="fact-icon">💡</span>
          <p>${sport.fact}</p>
        </div>

        <div class="detail-section">
          <h3>Como começar</h3>
          <p class="detail-how">${sport.howToStart}</p>
        </div>

        <div class="detail-section">
          <h3>Onde praticar</h3>
          <div class="where-list">
            ${sport.where.map((w) => `<div class="where-item"><span>📍</span><span>${w}</span></div>`).join("")}
          </div>
        </div>

        <div class="detail-cta-group">
          <button class="btn-primary" onclick="AppController.openCommunity('${sport.id}')">
            Ver grupos e comunidade 🤝
          </button>
          <button class="btn-secondary" onclick="window.history.back()">
            Ver meus outros matches
          </button>
        </div>

      </div>
    `;
  }

  return { render };
})();