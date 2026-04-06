(function reactionGame(documentScope, windowScope) {
  const reactionBox = documentScope.getElementById("reactionBox");
  const startBtn = documentScope.getElementById("reactionStartBtn");
  const restartBtn = documentScope.getElementById("reactionRestartBtn");
  const lastEl = documentScope.getElementById("reactionLast");
  const bestEl = documentScope.getElementById("reactionBest");

  if (!reactionBox || !startBtn || !restartBtn || !lastEl || !bestEl) {
    return;
  }

  let timeoutId = null;
  let startTime = null;
  let waitingForGreen = false;
  let waitingForClick = false;
  let bestScore = null;

  function updateStats(result) {
    lastEl.textContent = result + " ms";

    if (bestScore === null || result < bestScore) {
      bestScore = result;
    }

    bestEl.textContent = bestScore + " ms";
  }

  function resetBoard() {
    if (timeoutId) {
      windowScope.clearTimeout(timeoutId);
      timeoutId = null;
    }

    waitingForGreen = false;
    waitingForClick = false;
    startTime = null;

    reactionBox.classList.remove("waiting", "ready");
    reactionBox.textContent = "Click Start and wait for green.";
  }

  function startRound() {
    resetBoard();

    waitingForGreen = true;
    reactionBox.classList.add("waiting");
    reactionBox.textContent = "Wait for green...";

    const delay = 1400 + Math.floor(Math.random() * 2600);

    timeoutId = windowScope.setTimeout(function goGreen() {
      waitingForGreen = false;
      waitingForClick = true;
      startTime = performance.now();
      reactionBox.classList.remove("waiting");
      reactionBox.classList.add("ready");
      reactionBox.textContent = "Click now!";
    }, delay);
  }

  reactionBox.addEventListener("click", function onBoxClick() {
    if (waitingForGreen) {
      resetBoard();
      reactionBox.classList.add("waiting");
      reactionBox.textContent = "Too early. Click Start to try again.";
      return;
    }

    if (!waitingForClick || startTime === null) {
      return;
    }

    const result = Math.round(performance.now() - startTime);
    waitingForClick = false;
    reactionBox.classList.remove("ready");
    reactionBox.textContent = "Your reaction time: " + result + " ms";

    updateStats(result);

    if (windowScope.GamePlatform) {
      windowScope.GamePlatform.updateScore("reaction", result);
    }
  });

  startBtn.addEventListener("click", startRound);
  restartBtn.addEventListener("click", resetBoard);
  resetBoard();
})(document, window);
