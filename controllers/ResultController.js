// ============================================================
//  RESULT CONTROLLER
// ============================================================

const ResultController = (() => {
  function render() {
    const state = AppController.getState();
    const ranked = state.matchResults;
    
    if (!ranked || ranked.length === 0) {
      window.location.href = "../views/index.html";
      return;
    }

    const top = ranked[0];
    const second = ranked[1];
    const third = ranked[2];
    const sport = top.sport;

    const container = document.getElementById("result-container");
    if (!container) return;

    container.innerHTML = `
      <div class="result-hero" style="--sport-color: ${sport.color}">
        <div class="result-glow"></div>
        <div class="result-header">
          <button class="btn-profile-nav" onclick="AppController.goTo('profile')">👤 Perfil</button>
          <span class="result-label">SEU MATCH PERFEITO</span>
          <h1 class="result-sport-name">${sport.emoji} ${sport.name}</h1>
          <p class="result-sport-tag">"${sport.tag}"</p>
        </div>

        <div class="result-match-badge">
          <svg viewBox="0 0 36 36" class="match-circle">
            <path class="match-circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
            <path class="match-circle-fill" stroke-dasharray="${Math.round((top.score / 30) * 100)}, 100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
          </svg>
          <div class="match-pct-text">
            <span class="match-pct-num">${Math.min(99, Math.round((top.score / 30) * 100))}</span>
            <span class="match-pct-sign">%</span>
            <span class="match-pct-label">match</span>
          </div>
        </div>
      </div>

      <div class="result-desc">
        <p>${sport.description}</p>
      </div>

      <div class="result-stats">
        <div class="stat-card">
          <div class="stat-bars">
            ${Array(5).fill(0).map((_, i) => `<div class="stat-bar ${i < sport.intensity ? "filled" : ""}"></div>`).join("")}
          </div>
          <span class="stat-label">Intensidade</span>
        </div>
        <div class="stat-card">
          <div class="stat-bars">
            ${Array(5).fill(0).map((_, i) => `<div class="stat-bar ${i < sport.social ? "filled" : ""}"></div>`).join("")}
          </div>
          <span class="stat-label">Social</span>
        </div>
        <div class="stat-card">
          <div class="stat-bars">
            ${Array(5).fill(0).map((_, i) => `<div class="stat-bar ${i < sport.difficulty ? "filled" : ""}"></div>`).join("")}
          </div>
          <span class="stat-label">Dificuldade</span>
        </div>
      </div>

      <div class="result-cta-group">
        <button class="btn-primary" onclick="AppController.openDetail('${sport.id}')">
          Conhecer mais sobre ${sport.name} →
        </button>
        <button class="btn-secondary" onclick="AppController.openCommunity('${sport.id}')">
          Ver grupos e comunidade
        </button>
      </div>

      <div class="result-others">
        <h3>Também combinam com você</h3>
        <div class="result-others-grid">
          ${[second, third]
            .map(
              (r) => `
            <button class="other-sport-card" onclick="AppController.openDetail('${r.sport.id}')" style="--sc: ${r.sport.color}">
              <span class="other-sport-emoji">${r.sport.emoji}</span>
              <span class="other-sport-name">${r.sport.name}</span>
              <span class="other-sport-pct">${Math.min(96, Math.round((r.score / 30) * 100))}% match</span>
            </button>
          `
            )
            .join("")}
        </div>
      </div>

      <button class="btn-refazer" onclick="AppController.restart()">↺ Refazer o quiz</button>
    `;
  }

  return { render };
})();