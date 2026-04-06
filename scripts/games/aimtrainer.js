(function aimTrainerGame(documentScope, windowScope) {
  const area = documentScope.getElementById("aimArea");
  const hint = documentScope.getElementById("aimHint");
  const scoreEl = documentScope.getElementById("aimScore");
  const accuracyEl = documentScope.getElementById("aimAccuracy");
  const timeLeftEl = documentScope.getElementById("aimTimeLeft");
  const avgReactionEl = documentScope.getElementById("aimAvgReaction");
  const startBtn = documentScope.getElementById("aimStartBtn");
  const restartBtn = documentScope.getElementById("aimRestartBtn");
  const playAgainBtn = documentScope.getElementById("aimPlayAgainBtn");
  const overOverlay = documentScope.getElementById("aimOverOverlay");
  const finalScoreEl = documentScope.getElementById("aimFinalScore");
  const finalAccuracyEl = documentScope.getElementById("aimFinalAccuracy");
  const finalHitsEl = documentScope.getElementById("aimFinalHits");

  if (
    !area ||
    !hint ||
    !scoreEl ||
    !accuracyEl ||
    !timeLeftEl ||
    !avgReactionEl ||
    !startBtn ||
    !restartBtn ||
    !playAgainBtn ||
    !overOverlay ||
    !finalScoreEl ||
    !finalAccuracyEl ||
    !finalHitsEl
  ) {
    return;
  }

  const GAME_DURATION_MS = 30000;
  const TARGET_TYPES = {
    normal: { size: 56, lifetimeMs: 0, points: 1 },
    small: { size: 42, lifetimeMs: 0, points: 1 },
    fast: { size: 50, lifetimeMs: 900, points: 1 },
    bonus: { size: 52, lifetimeMs: 0, points: 2 },
    timebonus: { size: 50, lifetimeMs: 0, points: 1, timeBonusMs: 3000, moving: true, speed: 160 }
  };

  let state = createInitialState();
  let countdownIntervalId = null;
  let fastTargetTimeoutId = null;
  let movingTargetAnimationId = null;
  let activeTarget = null;

  function setRunningUiState(isRunning) {
    startBtn.disabled = isRunning;
  }

  function createInitialState() {
    return {
      score: 0,
      hits: 0,
      clicks: 0,
      reactionSumMs: 0,
      timeLeftMs: GAME_DURATION_MS,
      running: false,
      endAt: 0
    };
  }

  function calculateAccuracy(hits, clicks) {
    if (clicks === 0) {
      return 0;
    }

    return Math.round((hits / clicks) * 100);
  }

  function updateHud() {
    const accuracy = calculateAccuracy(state.hits, state.clicks);
    const avgReaction = state.hits > 0 ? Math.round(state.reactionSumMs / state.hits) : 0;
    scoreEl.textContent = String(state.score);
    accuracyEl.textContent = accuracy + "%";
    timeLeftEl.textContent = Math.max(0, Math.ceil(state.timeLeftMs / 1000)) + "s";
    avgReactionEl.textContent = avgReaction + " ms";
  }

  function clearTarget() {
    if (fastTargetTimeoutId) {
      windowScope.clearTimeout(fastTargetTimeoutId);
      fastTargetTimeoutId = null;
    }

    if (movingTargetAnimationId) {
      windowScope.cancelAnimationFrame(movingTargetAnimationId);
      movingTargetAnimationId = null;
    }

    if (!activeTarget) {
      return;
    }

    activeTarget.remove();
    activeTarget = null;
  }

  function randomPosition(targetSize) {
    const width = area.clientWidth;
    const height = area.clientHeight;
    const maxX = Math.max(0, width - targetSize);
    const maxY = Math.max(0, height - targetSize);

    return {
      x: Math.floor(Math.random() * (maxX + 1)),
      y: Math.floor(Math.random() * (maxY + 1))
    };
  }

  function getRandomTargetType() {
    const roll = Math.random();

    if (roll < 0.08) {
      return "timebonus";
    }

    // Bonus targets appear occasionally and grant double score.
    if (roll < 0.2) {
      return "bonus";
    }

    if (roll < 0.38) {
      return "fast";
    }

    if (roll < 0.68) {
      return "small";
    }

    return "normal";
  }

  function startMovingTarget(target, targetConfig, initialPos) {
    const motion = {
      x: initialPos.x,
      y: initialPos.y,
      vx: (Math.random() < 0.5 ? -1 : 1) * targetConfig.speed,
      vy: (Math.random() < 0.5 ? -1 : 1) * (targetConfig.speed * 0.75)
    };

    let lastTs = 0;

    function tick(ts) {
      if (!state.running || activeTarget !== target) {
        movingTargetAnimationId = null;
        return;
      }

      if (!lastTs) {
        lastTs = ts;
      }

      const dt = Math.min(0.033, (ts - lastTs) / 1000);
      lastTs = ts;

      const maxX = Math.max(0, area.clientWidth - targetConfig.size);
      const maxY = Math.max(0, area.clientHeight - targetConfig.size);

      motion.x += motion.vx * dt;
      motion.y += motion.vy * dt;

      if (motion.x <= 0) {
        motion.x = 0;
        motion.vx = Math.abs(motion.vx);
      } else if (motion.x >= maxX) {
        motion.x = maxX;
        motion.vx = -Math.abs(motion.vx);
      }

      if (motion.y <= 0) {
        motion.y = 0;
        motion.vy = Math.abs(motion.vy);
      } else if (motion.y >= maxY) {
        motion.y = maxY;
        motion.vy = -Math.abs(motion.vy);
      }

      target.style.left = motion.x + "px";
      target.style.top = motion.y + "px";

      movingTargetAnimationId = windowScope.requestAnimationFrame(tick);
    }

    movingTargetAnimationId = windowScope.requestAnimationFrame(tick);
  }

  function spawnTarget() {
    clearTarget();

    const target = documentScope.createElement("button");
    const targetType = getRandomTargetType();
    const targetConfig = TARGET_TYPES[targetType];
    const pos = randomPosition(targetConfig.size);

    target.type = "button";
    target.className = "aim-target aim-target-" + targetType;
    target.style.width = targetConfig.size + "px";
    target.style.height = targetConfig.size + "px";
    target.style.left = pos.x + "px";
    target.style.top = pos.y + "px";
    target.setAttribute("aria-label", "Aim target");
    target.dataset.spawnAt = String(performance.now());
    target.dataset.targetType = targetType;

    target.innerHTML = "" +
      "<span class=\"aim-target-outer\"></span>" +
      "<span class=\"aim-target-middle\"></span>" +
      "<span class=\"aim-target-inner\"></span>" +
      "<span class=\"aim-target-center\"></span>";

    target.addEventListener("click", function onHit(event) {
      event.stopPropagation();

      if (!state.running) {
        return;
      }

      state.clicks += 1;
      state.hits += 1;
      state.score += targetConfig.points;
      if (targetConfig.timeBonusMs) {
        state.endAt += targetConfig.timeBonusMs;
        state.timeLeftMs += targetConfig.timeBonusMs;
      }
      const spawnedAt = Number(target.dataset.spawnAt) || performance.now();
      state.reactionSumMs += Math.max(0, performance.now() - spawnedAt);
      updateHud();

      target.classList.add("hit");
      windowScope.setTimeout(function onDisappear() {
        if (!state.running) {
          clearTarget();
          return;
        }

        spawnTarget();
      }, 120);
    });

    area.appendChild(target);
    activeTarget = target;

    if (targetConfig.moving) {
      startMovingTarget(target, targetConfig, pos);
    }

    if (targetConfig.lifetimeMs > 0) {
      fastTargetTimeoutId = windowScope.setTimeout(function expireFastTarget() {
        if (!state.running || activeTarget !== target) {
          return;
        }

        target.classList.add("expired");
        windowScope.setTimeout(function spawnAfterExpire() {
          if (!state.running || activeTarget !== target) {
            return;
          }

          spawnTarget();
        }, 100);
      }, targetConfig.lifetimeMs);
    }
  }

  function stopTimer() {
    if (!countdownIntervalId) {
      return;
    }

    windowScope.clearInterval(countdownIntervalId);
    countdownIntervalId = null;
  }

  function showOverlay() {
    const accuracy = calculateAccuracy(state.hits, state.clicks);

    finalScoreEl.textContent = String(state.score);
    finalAccuracyEl.textContent = accuracy + "%";
    finalHitsEl.textContent = String(state.hits);
    overOverlay.removeAttribute("hidden");
    documentScope.body.classList.add("modal-open");
  }

  function hideOverlay() {
    overOverlay.setAttribute("hidden", "true");
    documentScope.body.classList.remove("modal-open");
  }

  function finishGame() {
    state.running = false;
    state.timeLeftMs = 0;
    setRunningUiState(false);
    updateHud();
    stopTimer();
    clearTarget();
    hint.hidden = false;
    hint.textContent = "Time over. Press Start Game to play again.";
    showOverlay();

    if (windowScope.GamePlatform) {
      windowScope.GamePlatform.updateScore("aimtrainer", state.score);
    }
  }

  function startTimer() {
    stopTimer();

    countdownIntervalId = windowScope.setInterval(function onTick() {
      if (!state.running) {
        stopTimer();
        return;
      }

      state.timeLeftMs = state.endAt - Date.now();
      if (state.timeLeftMs <= 0) {
        finishGame();
        return;
      }

      updateHud();
    }, 100);
  }

  function startGame() {
    if (state.running) {
      return;
    }

    state = createInitialState();
    state.running = true;
    state.endAt = Date.now() + GAME_DURATION_MS;
    state.timeLeftMs = GAME_DURATION_MS;

    hideOverlay();
    setRunningUiState(true);
    hint.textContent = "";
    hint.hidden = true;
    updateHud();
    spawnTarget();
    startTimer();
  }

  function restartGame() {
    startGame();
  }

  area.addEventListener("click", function onAreaClick() {
    if (!state.running) {
      return;
    }

    state.clicks += 1;
    area.classList.remove("miss-flash");
    void area.offsetWidth;
    area.classList.add("miss-flash");
    updateHud();
  });

  overOverlay.addEventListener("click", function onOverlayClick(event) {
    if (event.target === overOverlay) {
      hideOverlay();
    }
  });

  startBtn.addEventListener("click", startGame);
  restartBtn.addEventListener("click", restartGame);
  playAgainBtn.addEventListener("click", startGame);

  setRunningUiState(false);
  updateHud();
})(document, window);
