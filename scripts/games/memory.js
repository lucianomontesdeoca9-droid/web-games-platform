(function memoryGame(documentScope, windowScope) {
  const uniqueSymbols = ["★", "◆", "♣", "♥", "▲", "■"];
  const totalPairs = uniqueSymbols.length;

  const grid = documentScope.getElementById("memoryGrid");
  const attemptsEl = documentScope.getElementById("memoryAttempts");
  const timerEl = documentScope.getElementById("memoryTimer");
  const pairsLeftEl = documentScope.getElementById("memoryPairsLeft");
  const restartBtn = documentScope.getElementById("memoryRestartBtn");
  const winModal = documentScope.getElementById("memoryWinModal");
  const winSummaryEl = documentScope.getElementById("memoryWinSummary");
  const winAttemptsEl = documentScope.getElementById("memoryWinAttempts");
  const winTimeEl = documentScope.getElementById("memoryWinTime");
  const winPairsEl = documentScope.getElementById("memoryWinPairs");
  const winScoreEl = documentScope.getElementById("memoryWinScore");
  const playAgainBtn = documentScope.getElementById("memoryPlayAgainBtn");

  if (!grid || !attemptsEl || !timerEl || !pairsLeftEl || !restartBtn || !winModal || !winSummaryEl || !winAttemptsEl || !winTimeEl || !winPairsEl || !winScoreEl || !playAgainBtn) {
    return;
  }

  let cards = [];
  let selected = [];
  let lock = false;
  let attempts = 0;
  let matchedPairs = 0;
  let elapsedSeconds = 0;
  let timerId = null;

  function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function buildShuffledDeck() {
    const duplicatedSymbols = [];

    uniqueSymbols.forEach(function duplicate(symbol) {
      duplicatedSymbols.push(symbol, symbol);
    });

    return shuffle(duplicatedSymbols);
  }

  function updateMeta() {
    attemptsEl.textContent = String(attempts);
    timerEl.textContent = elapsedSeconds + "s";
    pairsLeftEl.textContent = String(totalPairs - matchedPairs);
  }

  function startTimer() {
    if (timerId) {
      return;
    }

    timerId = windowScope.setInterval(function onTick() {
      elapsedSeconds += 1;
      updateMeta();
    }, 1000);
  }

  function stopTimer() {
    if (!timerId) {
      return;
    }

    windowScope.clearInterval(timerId);
    timerId = null;
  }

  function evaluateWin() {
    if (matchedPairs !== totalPairs) {
      return;
    }

    stopTimer();
    const score = Math.max(20, 1400 - elapsedSeconds * 8 - attempts * 10);
    const summary = attempts <= totalPairs + 3
      ? "Excellent memory. You cleared every pair with very few attempts."
      : attempts <= totalPairs * 2
        ? "Board completed. Solid run with a steady rhythm."
        : "Board completed. Nice recovery and full clear.";

    winSummaryEl.textContent = summary;
    winAttemptsEl.textContent = String(attempts);
    winTimeEl.textContent = elapsedSeconds + "s";
    winPairsEl.textContent = matchedPairs + "/" + totalPairs;
    winScoreEl.textContent = String(score);
    winModal.removeAttribute("hidden");
    documentScope.body.classList.add("modal-open");

    if (windowScope.GamePlatform) {
      windowScope.GamePlatform.updateScore("memory", score);
    }
  }

  function closeWinModal() {
    winModal.setAttribute("hidden", "true");
    documentScope.body.classList.remove("modal-open");
  }

  function revealCard(cardEl, cardData) {
    cardData.revealed = true;
    cardEl.classList.add("revealed");
    cardEl.setAttribute("aria-pressed", "true");
  }

  function hideCard(cardEl, cardData) {
    cardData.revealed = false;
    cardEl.classList.remove("revealed");
    cardEl.setAttribute("aria-pressed", "false");
  }

  function spawnMatchConfetti(cardElements) {
    const palette = ["#f59e0b", "#ef4444", "#22c55e", "#3b82f6", "#ec4899", "#14b8a6"];

    cardElements.forEach(function buildBurst(cardEl, cardIndex) {
      const burst = documentScope.createElement("span");
      burst.className = "memory-confetti-burst";
      burst.setAttribute("aria-hidden", "true");

      for (let i = 0; i < 10; i += 1) {
        const piece = documentScope.createElement("span");
        const horizontal = (Math.random() * 110 - 55).toFixed(0) + "px";
        const vertical = (Math.random() * -80 - 35).toFixed(0) + "px";
        const spin = (Math.random() * 500 - 250).toFixed(0) + "deg";
        const delay = Math.floor(Math.random() * 120 + cardIndex * 30) + "ms";

        piece.className = "memory-confetti-piece";
        piece.style.setProperty("--dx", horizontal);
        piece.style.setProperty("--dy", vertical);
        piece.style.setProperty("--spin", spin);
        piece.style.setProperty("--delay", delay);
        piece.style.setProperty("--confetti-color", palette[Math.floor(Math.random() * palette.length)]);

        burst.appendChild(piece);
      }

      cardEl.appendChild(burst);
      windowScope.setTimeout(function removeBurst() {
        burst.remove();
      }, 900);
    });
  }

  function onCardClick(event) {
    const cardEl = event.currentTarget;
    const index = Number(cardEl.dataset.index);
    const card = cards[index];

    if (lock || card.revealed || card.matched) {
      return;
    }

    if (attempts === 0 && selected.length === 0) {
      startTimer();
    }

    revealCard(cardEl, card);
    selected.push({ index: index, el: cardEl });

    if (selected.length < 2) {
      return;
    }

    attempts += 1;
    updateMeta();
    lock = true;

    const first = cards[selected[0].index];
    const second = cards[selected[1].index];

    if (first.value === second.value) {
      first.matched = true;
      second.matched = true;
      selected[0].el.classList.add("matched");
      selected[1].el.classList.add("matched");
      selected[0].el.classList.add("just-matched");
      selected[1].el.classList.add("just-matched");

      const matchedEls = [selected[0].el, selected[1].el];
      spawnMatchConfetti(matchedEls);
      windowScope.setTimeout(function clearPulse() {
        matchedEls.forEach(function removePulse(el) {
          el.classList.remove("just-matched");
        });
      }, 520);

      selected = [];
      matchedPairs += 1;
      lock = false;
      updateMeta();
      evaluateWin();
      return;
    }

    windowScope.setTimeout(function hidePair() {
      selected.forEach(function hide(entry) {
        const item = cards[entry.index];
        hideCard(entry.el, item);
      });
      selected = [];
      lock = false;
    }, 700);
  }

  function render() {
    const randomized = buildShuffledDeck();
    cards = randomized.map(function map(value) {
      return { value: value, revealed: false, matched: false };
    });

    grid.innerHTML = "";
    cards.forEach(function makeCard(cardInfo, idx) {
      const button = documentScope.createElement("button");
      button.className = "memory-card";
      button.type = "button";
      button.setAttribute("aria-label", "Memory card");
      button.setAttribute("aria-pressed", "false");
      button.dataset.index = String(idx);

      button.innerHTML = "" +
        "<span class=\"memory-card-inner\">" +
        "<span class=\"memory-card-face memory-card-front\">?</span>" +
        "<span class=\"memory-card-face memory-card-back\">" + cardInfo.value + "</span>" +
        "</span>";

      button.addEventListener("click", onCardClick);
      grid.appendChild(button);
    });
  }

  function restart() {
    closeWinModal();
    stopTimer();
    selected = [];
    attempts = 0;
    matchedPairs = 0;
    elapsedSeconds = 0;
    lock = false;
    updateMeta();
    render();
  }

  restartBtn.addEventListener("click", restart);
  playAgainBtn.addEventListener("click", restart);

  winModal.addEventListener("click", function closeOnOverlay(event) {
    if (event.target === winModal) {
      closeWinModal();
    }
  });

  restart();
})(document, window);
