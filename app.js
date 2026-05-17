// ============================================================
//  SPORTFY — Entry Point (loads all controllers)
// ============================================================

// ============================================================
//  INIT - Detecta qual página estamos
// ============================================================

document.addEventListener("DOMContentLoaded", async () => {
  const path = window.location.pathname;
  const page = path.split("/").pop().replace(".html", "");
  
  // Animação landing page
  document.querySelectorAll(".fade-in-hero").forEach((el, i) => {
    el.style.animationDelay = `${i * 0.15}s`;
  });
  
  // Inicializa controller correto
  switch (page) {
    case "index": {
      // Preenche o nome com o da sessão, se disponível
      const session = await AuthController.getSession();
      if (session?.user) {
        const name = session.user.user_metadata?.name || '';
        const nameInput = document.getElementById("user-name-input");
        if (nameInput && !nameInput.value) {
          nameInput.value = name;
        }
      }
      break;
    }

    case "quiz": {
      if (!await AuthController.requireAuth()) return;
      const state = AppController.getState();
      if (!state.userName) {
        window.location.href = "../views/index.html";
        return;
      }
      QuizController.init(state.userName);
      break;
    }
      
    case "loading":
      if (!await AuthController.requireAuth()) return;
      LoadingController.animate();
      break;
      
    case "result":
      if (!await AuthController.requireAuth()) return;
      ResultController.render();
      break;
      
    case "detail":
      if (!await AuthController.requireAuth()) return;
      DetailController.render();
      break;
      
    case "community":
      if (!await AuthController.requireAuth()) return;
      CommunityController.render();
      break;
      
    case "profile":
      if (!await AuthController.requireAuth()) return;
      ProfileController.loadProfile();
      break;
      
    case "group-chat":
      // Chat is initialized inline in group-chat.html
      break;
      
    case "nearby":
      if (!await AuthController.requireAuth()) return;
      NearbyController.render();
      break;
  }
});