// ============================================================
//  LOADING CONTROLLER
// ============================================================

const LoadingController = (() => {
  function animate() {
    const messages = [
      "Analisando seu perfil...",
      "Cruzando com nosso banco de esportes...",
      "Calculando compatibilidade...",
      "Encontrando seu match perfeito...",
    ];
    let idx = 0;
    const el = document.getElementById("loading-message");
    if (!el) return;
    el.textContent = messages[0];
    
    const interval = setInterval(() => {
      idx++;
      if (idx >= messages.length) {
        clearInterval(interval);
        AppController.finishLoading();
        return;
      }
      el.style.opacity = 0;
      setTimeout(() => {
        el.textContent = messages[idx];
        el.style.opacity = 1;
      }, 300);
    }, 750);
  }

  return { animate };
})();