// ============================================================
//  APP CONTROLLER (Main Router)
// ============================================================

const STORAGE_KEY = 'sportify_state';

function getState() {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored ? JSON.parse(stored) : {
    currentScreen: null,
    quizAnswers: [],
    matchResults: [],
    selectedSport: null,
    userName: "",
  };
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function clearState() {
  localStorage.removeItem(STORAGE_KEY);
}

const AppController = (() => {
  function startQuiz() {
    const nameInput = document.getElementById("user-name-input");
    const name = nameInput ? nameInput.value.trim() : "";
    if (name.length < 2) {
      nameInput.classList.add("shake");
      nameInput.placeholder = "Coloca seu nome aqui primeiro!";
      setTimeout(() => nameInput.classList.remove("shake"), 500);
      return;
    }
    
    const state = getState();
    state.userName = name;
    state.quizAnswers = [];
    saveState(state);
    
    window.location.href = "../views/quiz.html";
  }

  function finishQuiz(answers) {
    const state = getState();
    state.quizAnswers = answers;
    saveState(state);
    
    window.location.href = "../views/loading.html";
  }

  async function finishLoading() {
    const state = getState();
    state.matchResults = calculateMatch(state.quizAnswers);
    state.selectedSport = state.matchResults[0].sport;
    
    const topSports = state.matchResults.slice(0, 3).map(r => ({
      id: r.sport.id, name: r.sport.name, emoji: r.sport.emoji
    }));
    
    const session = await supabaseApp.auth.getSession();
    if (session?.data?.session?.user) {
      await supabaseApp.from('profiles').update({
        matched_sports: topSports, quiz_done: true
      }).eq('id', session.data.session.user.id);
    }
    
    saveState(state);
    window.location.href = "../views/result.html";
  }

  function openDetail(sportId) {
    const sport = SPORTS[sportId];
    if (!sport) return;
    
    const state = getState();
    state.selectedSport = sport;
    saveState(state);
    
    window.location.href = "../views/detail.html";
  }

  function openCommunity(sportId) {
    const sport = sportId ? SPORTS[sportId] : getState().selectedSport;
    if (!sport) return;
    
    const state = getState();
    state.selectedSport = sport;
    saveState(state);
    
    window.location.href = "../views/community.html";
  }

  function goTo(screenId) {
    window.location.href = "../views/" + screenId + ".html";
  }

  function restart() {
    clearState();
    window.location.href = "../views/index.html";
  }

  return { 
    startQuiz, 
    finishQuiz, 
    finishLoading, 
    openDetail, 
    openCommunity, 
    goTo, 
    restart, 
    getState, 
    saveState, 
    clearState 
  };
})();