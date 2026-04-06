interface TypingElements {
  startBtn: HTMLButtonElement;
  restartBtn: HTMLButtonElement;
  playAgainBtn: HTMLButtonElement;
  input: HTMLTextAreaElement;
  text: HTMLElement;
  hint: HTMLElement;
  progressBar: HTMLElement;
  resultOverlay: HTMLElement;
  statWpm: HTMLElement;
  statAccuracy: HTMLElement;
  statTimeLeft: HTMLElement;
  statErrors: HTMLElement;
  resultWpm: HTMLElement;
  resultAccuracy: HTMLElement;
  resultChars: HTMLElement;
  resultErrors: HTMLElement;
}

interface TypingState {
  text: string;
  totalDurationMs: number;
  startTs: number;
  rafId: number | null;
  running: boolean;
  typed: string;
  correctChars: number;
  errors: number;
  wpm: number;
  accuracy: number;
  timeLeftSec: number;
  charsTyped: number;
}

interface GamePlatformApi {
  updateScore: (gameId: string, scoreValue: number) => void;
}

(function typingTestGame(documentScope: Document, windowScope: Window & typeof globalThis) {
  const requiredIds = {
    startBtn: "typingStartBtn",
    restartBtn: "typingRestartBtn",
    playAgainBtn: "typingPlayAgainBtn",
    input: "typingInput",
    text: "typingText",
    hint: "typingHint",
    progressBar: "typingProgressBar",
    resultOverlay: "typingResultOverlay",
    statWpm: "typingWpm",
    statAccuracy: "typingAccuracy",
    statTimeLeft: "typingTimeLeft",
    statErrors: "typingErrors",
    resultWpm: "typingResultWpm",
    resultAccuracy: "typingResultAccuracy",
    resultChars: "typingResultChars",
    resultErrors: "typingResultErrors"
  } as const;

  const elements = buildElements();
  if (!elements) {
    return;
  }

  const ui: TypingElements = elements;
  const windowWithPlatform = windowScope as Window & typeof globalThis & { GamePlatform?: GamePlatformApi };

  const texts = [
    "The quick brown fox jumps over the lazy dog while curious minds practice speed and precision.",
    "Programming is the art of telling another human what one wants the computer to do through clear instructions.",
    "TypeScript makes JavaScript development safer and more predictable when projects grow in complexity.",
    "Small consistent improvements every day are more powerful than occasional bursts of motivation.",
    "Focus on accuracy first, then increase speed, because good habits create reliable performance.",
    "A great user interface feels simple, fast, and helpful even when the logic underneath is highly complex.",
    "Practice is not about repeating the same thing forever, but about making each repetition a little better."
  ];

  const state: TypingState = {
    text: "",
    totalDurationMs: 60000,
    startTs: 0,
    rafId: null,
    running: false,
    typed: "",
    correctChars: 0,
    errors: 0,
    wpm: 0,
    accuracy: 100,
    timeLeftSec: 60,
    charsTyped: 0
  };

  init();

  function buildElements(): TypingElements | null {
    const startBtn = documentScope.getElementById(requiredIds.startBtn) as HTMLButtonElement | null;
    const restartBtn = documentScope.getElementById(requiredIds.restartBtn) as HTMLButtonElement | null;
    const playAgainBtn = documentScope.getElementById(requiredIds.playAgainBtn) as HTMLButtonElement | null;
    const input = documentScope.getElementById(requiredIds.input) as HTMLTextAreaElement | null;
    const text = documentScope.getElementById(requiredIds.text);
    const hint = documentScope.getElementById(requiredIds.hint);
    const progressBar = documentScope.getElementById(requiredIds.progressBar);
    const resultOverlay = documentScope.getElementById(requiredIds.resultOverlay);
    const statWpm = documentScope.getElementById(requiredIds.statWpm);
    const statAccuracy = documentScope.getElementById(requiredIds.statAccuracy);
    const statTimeLeft = documentScope.getElementById(requiredIds.statTimeLeft);
    const statErrors = documentScope.getElementById(requiredIds.statErrors);
    const resultWpm = documentScope.getElementById(requiredIds.resultWpm);
    const resultAccuracy = documentScope.getElementById(requiredIds.resultAccuracy);
    const resultChars = documentScope.getElementById(requiredIds.resultChars);
    const resultErrors = documentScope.getElementById(requiredIds.resultErrors);

    if (
      !startBtn ||
      !restartBtn ||
      !playAgainBtn ||
      !input ||
      !text ||
      !hint ||
      !progressBar ||
      !resultOverlay ||
      !statWpm ||
      !statAccuracy ||
      !statTimeLeft ||
      !statErrors ||
      !resultWpm ||
      !resultAccuracy ||
      !resultChars ||
      !resultErrors
    ) {
      return null;
    }

    return {
      startBtn,
      restartBtn,
      playAgainBtn,
      input,
      text,
      hint,
      progressBar,
      resultOverlay,
      statWpm,
      statAccuracy,
      statTimeLeft,
      statErrors,
      resultWpm,
      resultAccuracy,
      resultChars,
      resultErrors
    };
  }

  function init(): void {
    ui.startBtn.addEventListener("click", startTest);
    ui.restartBtn.addEventListener("click", restartTest);
    ui.playAgainBtn.addEventListener("click", function onPlayAgain() {
      hideResults();
      startTest();
    });

    ui.input.addEventListener("input", onTypingInput);
    ui.input.addEventListener("focus", function onInputFocus() {
      if (!state.running || state.timeLeftSec <= 0) {
        return;
      }
      renderText();
    });

    updateStats();
    renderText();
  }

  function getRandomText(): string {
    const index = Math.floor(Math.random() * texts.length);
    return texts[index];
  }

  function startTest(): void {
    stopTimer();
    hideResults();

    state.text = getRandomText();
    state.startTs = performance.now();
    state.running = true;
    state.typed = "";
    state.correctChars = 0;
    state.errors = 0;
    state.wpm = 0;
    state.accuracy = 100;
    state.timeLeftSec = 60;
    state.charsTyped = 0;

    ui.input.disabled = false;
    ui.input.value = "";
    ui.input.focus();
    ui.hint.textContent = "Type the paragraph below as fast and accurately as you can.";

    renderText();
    updateStats();
    tick();
  }

  function restartTest(): void {
    stopTimer();
    state.running = false;
    state.text = "";
    state.typed = "";
    state.correctChars = 0;
    state.errors = 0;
    state.wpm = 0;
    state.accuracy = 100;
    state.timeLeftSec = 60;
    state.charsTyped = 0;

    ui.input.disabled = true;
    ui.input.value = "";
    ui.hint.textContent = "Press Start Test to load a paragraph and begin.";
    ui.progressBar.style.width = "100%";

    hideResults();
    renderText();
    updateStats();
  }

  function stopTimer(): void {
    if (state.rafId !== null) {
      windowScope.cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
  }

  function tick(): void {
    if (!state.running) {
      return;
    }

    const elapsedMs = performance.now() - state.startTs;
    const remainingMs = Math.max(0, state.totalDurationMs - elapsedMs);
    state.timeLeftSec = Math.ceil(remainingMs / 1000);

    const progress = (remainingMs / state.totalDurationMs) * 100;
    ui.progressBar.style.width = progress.toFixed(2) + "%";
    updateStats();

    if (remainingMs <= 0) {
      endTest();
      return;
    }

    state.rafId = windowScope.requestAnimationFrame(tick);
  }

  function onTypingInput(): void {
    if (!state.running || !state.text) {
      ui.input.value = "";
      return;
    }

    const previousTyped = state.typed;
    let typed = ui.input.value;
    if (typed.length > state.text.length) {
      typed = typed.slice(0, state.text.length);
      ui.input.value = typed;
    }

    state.typed = typed;
    state.charsTyped = typed.length;

    let correctCount = 0;
    let errorCount = 0;

    for (let index = 0; index < typed.length; index += 1) {
      if (typed[index] === state.text[index]) {
        correctCount += 1;
      } else {
        errorCount += 1;
      }
    }

    state.correctChars = correctCount;
    state.errors = errorCount;

    const elapsedMinutes = Math.max((performance.now() - state.startTs) / 60000, 1 / 60);
    state.wpm = Math.round((state.charsTyped / 5) / elapsedMinutes);
    state.accuracy = typed.length > 0
      ? Math.max(0, Math.round((state.correctChars / typed.length) * 100))
      : 100;

    if (typed.length > previousTyped.length) {
      const latestIndex = typed.length - 1;
      if (typed[latestIndex] !== state.text[latestIndex]) {
        triggerErrorShake();
      }
    }

    renderText();
    updateStats();

    if (typed.length === state.text.length) {
      endTest();
    }
  }

  function renderText(): void {
    if (!state.text) {
      ui.text.innerHTML = "";
      return;
    }

    const fragment = documentScope.createDocumentFragment();
    const currentIndex = state.typed.length;

    for (let index = 0; index < state.text.length; index += 1) {
      const charNode = documentScope.createElement("span");
      charNode.className = "typing-char";

      const sourceChar = state.text[index];
      charNode.textContent = sourceChar;

      if (index < state.typed.length) {
        if (state.typed[index] === sourceChar) {
          charNode.classList.add("correct");
        } else {
          charNode.classList.add("incorrect");
        }
      } else if (index === currentIndex && state.running) {
        charNode.classList.add("current");
      }

      fragment.appendChild(charNode);
    }

    ui.text.innerHTML = "";
    ui.text.appendChild(fragment);
  }

  function updateStats(): void {
    setStatValue(ui.statWpm, String(state.wpm));
    setStatValue(ui.statAccuracy, state.accuracy + "%");
    setStatValue(ui.statTimeLeft, Math.max(0, state.timeLeftSec) + "s");
    setStatValue(ui.statErrors, String(state.errors));
  }

  function setStatValue(node: HTMLElement, nextValue: string): void {
    if (node.textContent === nextValue) {
      return;
    }

    node.textContent = nextValue;
    node.classList.remove("stat-pop");
    void node.offsetWidth;
    node.classList.add("stat-pop");
  }

  function triggerErrorShake(): void {
    ui.text.parentElement?.classList.remove("error-shake");
    void ui.text.offsetWidth;
    ui.text.parentElement?.classList.add("error-shake");
  }

  function endTest(): void {
    if (!state.running) {
      return;
    }

    stopTimer();
    state.running = false;
    ui.input.disabled = true;
    ui.hint.textContent = "Session complete. Review your results and play again.";

    ui.resultWpm.textContent = String(state.wpm);
    ui.resultAccuracy.textContent = state.accuracy + "%";
    ui.resultChars.textContent = String(state.charsTyped);
    ui.resultErrors.textContent = String(state.errors);

    ui.resultOverlay.removeAttribute("hidden");

    if (windowWithPlatform.GamePlatform) {
      windowWithPlatform.GamePlatform.updateScore("typingtest", state.wpm);
    }
  }

  function hideResults(): void {
    ui.resultOverlay.setAttribute("hidden", "true");
  }
})(document, window);
