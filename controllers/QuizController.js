// ============================================================
//  QUIZ CONTROLLER
// ============================================================

const QuizController = (() => {
  let currentQ = 0;
  let answers = [];
  let userName = "";

  function init(name) {
    userName = name;
    currentQ = 0;
    answers = [];
    render();
  }

  async function render() {
    const container = document.getElementById("quiz-container");
    if (!container) return;

    const { data: { user } } = await supabaseApp.auth.getUser();
    if (user) {
      const { data: profile } = await supabaseApp
        .from('profiles')
        .select('name')
        .eq('id', user.id)
        .single();
      if (profile?.name) {
        userName = profile.name;
      }
    } else {
      const state = AppController.getState();
      userName = state.userName;
    }

    const q = QUIZ_QUESTIONS[currentQ];
    const progress = ((currentQ / QUIZ_QUESTIONS.length) * 100).toFixed(0);

    container.innerHTML = `
      <div class="quiz-header">
        <div class="quiz-progress-bar">
          <div class="quiz-progress-fill" style="width: ${progress}%"></div>
        </div>
        <div class="quiz-meta">
          <span class="quiz-counter">${currentQ + 1} <span class="quiz-counter-total">/ ${QUIZ_QUESTIONS.length}</span></span>
          <span class="quiz-name">Olá, ${userName}! 👋</span>
        </div>
      </div>

      <div class="quiz-body">
        <div class="quiz-intro" id="quiz-intro">
          <div class="quiz-emoji">${q.emoji}</div>
          <p class="quiz-microcopy">${q.microcopy}</p>
        </div>
        <div class="quiz-main" id="quiz-main" style="opacity: 0; transform: translateY(8px);">
          <h2 class="quiz-question">${q.question}</h2>
          <div class="quiz-options">
            ${q.options
              .map(
                (opt, i) => `
              <button class="quiz-option" data-index="${i}" onclick="QuizController.selectAnswer(${i})">
                <span class="quiz-option-letter">${String.fromCharCode(65 + i)}</span>
                <span class="quiz-option-text">${opt.text}</span>
                <span class="quiz-option-arrow">→</span>
              </button>
            `
              )
              .join("")}
          </div>
        </div>
      </div>

      <div class="quiz-footer">
        ${
          currentQ > 0
            ? `<button class="btn-back-quiz" onclick="QuizController.goBack()">← Voltar</button>`
            : `<span></span>`
        }
        <span class="quiz-dots">
          ${QUIZ_QUESTIONS.map((_, i) => `<span class="quiz-dot ${i < currentQ ? "done" : i === currentQ ? "active" : ""}"></span>`).join("")}
        </span>
      </div>
    `;

    const delay = 350 + Math.random() * 200;
    
    setTimeout(() => {
      requestAnimationFrame(() => {
        const mainEl = document.getElementById("quiz-main");
        if (mainEl) {
          mainEl.style.transition = "opacity 400ms ease, transform 400ms ease";
          mainEl.style.opacity = "1";
          mainEl.style.transform = "translateY(0)";
        }
        container.querySelectorAll(".quiz-option").forEach((el, i) => {
          el.style.animationDelay = `${i * 0.08}s`;
          el.classList.add("fade-up");
        });
      });
    }, delay);
  }

  function selectAnswer(index) {
    const options = document.querySelectorAll(".quiz-option");
    options.forEach((el) => el.classList.remove("selected"));
    if (options[index]) options[index].classList.add("selected");

    setTimeout(() => {
      answers[currentQ] = index;
      if (currentQ < QUIZ_QUESTIONS.length - 1) {
        currentQ++;
        render();
      } else {
        AppController.finishQuiz(answers);
      }
    }, 350);
  }

  function goBack() {
    if (currentQ > 0) {
      currentQ--;
      render();
    }
  }

  return { init, render, selectAnswer, goBack };
})();