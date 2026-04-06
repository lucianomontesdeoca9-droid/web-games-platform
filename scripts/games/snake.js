(function snakeGame(documentScope, windowScope) {
  const canvas = documentScope.getElementById("snakeCanvas");
  const scoreEl = documentScope.getElementById("snakeScore");
  const scoreNumberEl = documentScope.querySelector(".snake-score-number");
  const scoreDeltaEl = documentScope.getElementById("snakeScoreDelta");
  const highScoreEl = documentScope.getElementById("snakeHighScore");
  const speedEl = documentScope.getElementById("snakeSpeed");
  const statusEl = documentScope.getElementById("snakeStatus");
  const startOverlay = documentScope.getElementById("snakeStartOverlay");
  const startTitleEl = documentScope.querySelector(".snake-start-title");
  const startHintEl = documentScope.querySelector(".snake-arrow-row");
  const gameOverOverlay = documentScope.getElementById("snakeGameOverOverlay");
  const finalScoreEl = documentScope.getElementById("snakeFinalScore");
  const bestScoreEl = documentScope.getElementById("snakeBestScore");
  const finalSpeedEl = documentScope.getElementById("snakeFinalSpeed");
  const restartBtn = documentScope.getElementById("snakeRestartBtn");
  const playAgainBtn = documentScope.getElementById("snakePlayAgainBtn");

  if (
    !canvas ||
    !scoreEl ||
    !scoreNumberEl ||
    !scoreDeltaEl ||
    !highScoreEl ||
    !speedEl ||
    !statusEl ||
    !startOverlay ||
    !startTitleEl ||
    !startHintEl ||
    !gameOverOverlay ||
    !finalScoreEl ||
    !bestScoreEl ||
    !finalSpeedEl ||
    !restartBtn ||
    !playAgainBtn
  ) {
    return;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return;
  }

  const gridSize = 20;
  const tileSize = canvas.width / gridSize;
  const baseTickDelay = 165;
  const minTickDelay = 72;
  const highScoreKey = "wgp_snake_high_score_v1";

  const COLOR_SCHEMES = {
    light: {
      board: "#ffffff",
      grid: "rgba(203, 213, 225, 0.85)",
      head: "#1d4ed8",
      body: "#60a5fa",
      food: "#f97316"
    },
    dark: {
      board: "#0f172a",
      grid: "rgba(148, 163, 184, 0.14)",
      head: "#1d4ed8",
      body: "#60a5fa",
      food: "#f97316"
    }
  };

  let colors = COLOR_SCHEMES.light;

  let snake;
  let direction;
  let nextDirection;
  let food;
  let score;
  let speedLevel;
  let timerId;
  let started;
  let finished;
  let paused;
  let foodFlashTicks;
  let highScore;
  let countdownId;
  let countdownTimeoutId;
  let countingDown;

  function loadHighScore() {
    const raw = windowScope.localStorage.getItem(highScoreKey);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
  }

  function saveHighScore(value) {
    windowScope.localStorage.setItem(highScoreKey, String(value));
  }

  function updateHighScoreDisplay() {
    highScoreEl.textContent = String(highScore);
    bestScoreEl.textContent = String(highScore);
  }

  function resolveTheme() {
    return documentScope.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function syncThemeColors() {
    colors = COLOR_SCHEMES[resolveTheme()];
  }

  function setStatus(value) {
    statusEl.textContent = value;
  }

  function showStartOverlay() {
    startOverlay.removeAttribute("hidden");
  }

  function hideStartOverlay() {
    startOverlay.setAttribute("hidden", "true");
  }

  function setStartOverlayText(title, hint) {
    startTitleEl.textContent = title;
    startHintEl.textContent = hint;
  }

  function resetStartOverlayText() {
    setStartOverlayText("Press Arrow Keys to Start", "↑ ↓ ← →");
  }

  function clearCountdownTimers() {
    if (countdownId) {
      windowScope.clearInterval(countdownId);
      countdownId = null;
    }

    if (countdownTimeoutId) {
      windowScope.clearTimeout(countdownTimeoutId);
      countdownTimeoutId = null;
    }

    countingDown = false;
  }

  function beginStartCountdown() {
    if (started || finished || countingDown) {
      return;
    }

    let countdown = 3;
    countingDown = true;
    showStartOverlay();
    setStatus("Starting");
    setStartOverlayText(String(countdown), "Get ready");

    countdownId = windowScope.setInterval(function onCountdownTick() {
      countdown -= 1;

      if (countdown > 0) {
        setStartOverlayText(String(countdown), "Get ready");
        return;
      }

      windowScope.clearInterval(countdownId);
      countdownId = null;
      setStartOverlayText("GO!", "");

      countdownTimeoutId = windowScope.setTimeout(function onCountdownEnd() {
        countdownTimeoutId = null;
        countingDown = false;
        started = true;
        setStatus("Playing");
        hideStartOverlay();
        resetStartOverlayText();
        updateTickInterval();
      }, 260);
    }, 420);
  }

  function showGameOverOverlay() {
    finalScoreEl.textContent = String(score);
    finalSpeedEl.textContent = speedLevel.toFixed(1) + "x";
    gameOverOverlay.removeAttribute("hidden");
    documentScope.body.classList.add("modal-open");
  }

  function hideGameOverOverlay() {
    gameOverOverlay.setAttribute("hidden", "true");
    documentScope.body.classList.remove("modal-open");
  }

  function randomPoint() {
    return {
      x: Math.floor(Math.random() * gridSize),
      y: Math.floor(Math.random() * gridSize)
    };
  }

  function placeFood() {
    let point = randomPoint();

    while (snake.some(function overlaps(segment) {
      return segment.x === point.x && segment.y === point.y;
    })) {
      point = randomPoint();
    }

    return point;
  }

  function drawRoundedSquare(x, y, color, radiusFactor) {
    const px = x * tileSize;
    const py = y * tileSize;
    const size = tileSize - 2;
    const radius = Math.max(2, size * radiusFactor);

    ctx.beginPath();
    ctx.moveTo(px + radius, py);
    ctx.lineTo(px + size - radius, py);
    ctx.quadraticCurveTo(px + size, py, px + size, py + radius);
    ctx.lineTo(px + size, py + size - radius);
    ctx.quadraticCurveTo(px + size, py + size, px + size - radius, py + size);
    ctx.lineTo(px + radius, py + size);
    ctx.quadraticCurveTo(px, py + size, px, py + size - radius);
    ctx.lineTo(px, py + radius);
    ctx.quadraticCurveTo(px, py, px + radius, py);
    ctx.closePath();

    ctx.fillStyle = color;
    ctx.fill();
  }

  function drawBoardGrid() {
    ctx.fillStyle = colors.board;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;

    for (let i = 0; i <= gridSize; i += 1) {
      const linePos = i * tileSize;
      ctx.beginPath();
      ctx.moveTo(linePos, 0);
      ctx.lineTo(linePos, canvas.height);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, linePos);
      ctx.lineTo(canvas.width, linePos);
      ctx.stroke();
    }
  }

  function drawFood() {
    const centerX = food.x * tileSize + tileSize / 2;
    const centerY = food.y * tileSize + tileSize / 2;
    const pulse = 1 + Math.sin(Date.now() / 180) * 0.08;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = foodFlashTicks > 0 ? "#fb923c" : colors.food;
    ctx.fillRect(-tileSize * 0.33, -tileSize * 0.33, tileSize * 0.66, tileSize * 0.66);
    ctx.restore();

    if (foodFlashTicks > 0) {
      foodFlashTicks -= 1;
    }
  }

  function drawSnake() {
    snake.forEach(function renderSegment(segment, index) {
      drawRoundedSquare(segment.x, segment.y, index === 0 ? colors.head : colors.body, 0.18);
    });
  }

  function draw() {
    drawBoardGrid();
    drawSnake();
    drawFood();
  }

  function pulseScore() {
    scoreEl.classList.add("score-pop");
    scoreDeltaEl.classList.add("visible");
    windowScope.setTimeout(function removeScorePulse() {
      scoreEl.classList.remove("score-pop");
      scoreDeltaEl.classList.remove("visible");
    }, 260);
  }

  function pauseGame() {
    if (!started || finished || paused) {
      return;
    }

    paused = true;
    setStatus("Paused");

    if (timerId) {
      windowScope.clearInterval(timerId);
      timerId = null;
    }
  }

  function resumeGame() {
    if (!started || finished || !paused) {
      return;
    }

    paused = false;
    setStatus("Playing");
    updateTickInterval();
  }

  function getTickDelay() {
    return Math.max(minTickDelay, Math.round(baseTickDelay / speedLevel));
  }

  function updateTickInterval() {
    if (!started || finished) {
      return;
    }

    if (timerId) {
      windowScope.clearInterval(timerId);
    }

    timerId = windowScope.setInterval(tick, getTickDelay());
  }

  function updateHud() {
    scoreNumberEl.textContent = String(score);
    speedEl.textContent = speedLevel.toFixed(1) + "x";
  }

  function endGame() {
    finished = true;
    setStatus("Game Over");
    hideStartOverlay();

    if (score > highScore) {
      highScore = score;
      saveHighScore(highScore);
      updateHighScoreDisplay();
    }

    if (timerId) {
      windowScope.clearInterval(timerId);
      timerId = null;
    }

    showGameOverOverlay();

    if (windowScope.GamePlatform) {
      windowScope.GamePlatform.updateScore("snake", score);
    }
  }

  function isCollision(point) {
    return (
      point.x < 0 ||
      point.y < 0 ||
      point.x >= gridSize ||
      point.y >= gridSize ||
      snake.some(function hitSelf(segment) {
        return segment.x === point.x && segment.y === point.y;
      })
    );
  }

  function tick() {
    if (finished || paused) {
      return;
    }

    direction = nextDirection;
    const head = snake[0];
    const newHead = {
      x: head.x + direction.x,
      y: head.y + direction.y
    };

    if (isCollision(newHead)) {
      endGame();
      return;
    }

    snake.unshift(newHead);

    if (newHead.x === food.x && newHead.y === food.y) {
      score += 10;
      speedLevel = Math.min(3.2, speedLevel + 0.1);
      foodFlashTicks = 6;
      pulseScore();
      food = placeFood();
      updateHud();
      setStatus("Playing");
      updateTickInterval();
      draw();
      return;
    }

    snake.pop();
    draw();
  }

  function drawPreStartState() {
    draw();
    showStartOverlay();
  }

  function restart() {
    hideGameOverOverlay();
    clearCountdownTimers();

    snake = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 }
    ];
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    food = placeFood();
    score = 0;
    speedLevel = 1;
    started = false;
    finished = false;
    paused = false;
    countingDown = false;
    foodFlashTicks = 0;
    setStatus("Ready");
    updateHud();
    updateHighScoreDisplay();
    resetStartOverlayText();
    drawPreStartState();

    if (timerId) {
      windowScope.clearInterval(timerId);
      timerId = null;
    }
  }

  function startIfNeeded() {
    if (started || finished || countingDown) {
      return;
    }

    beginStartCountdown();
  }

  documentScope.addEventListener("keydown", function onKeyDown(event) {
    const key = event.key;

    if (key === " " || key === "Spacebar") {
      event.preventDefault();

      if (!started || finished) {
        return;
      }

      if (paused) {
        resumeGame();
      } else {
        pauseGame();
      }
      return;
    }

    if (paused) {
      return;
    }

    if (key === "ArrowUp" && direction.y === 0) nextDirection = { x: 0, y: -1 };
    if (key === "ArrowDown" && direction.y === 0) nextDirection = { x: 0, y: 1 };
    if (key === "ArrowLeft" && direction.x === 0) nextDirection = { x: -1, y: 0 };
    if (key === "ArrowRight" && direction.x === 0) nextDirection = { x: 1, y: 0 };

    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(key)) {
      event.preventDefault();
      startIfNeeded();
    }
  });

  restartBtn.addEventListener("click", restart);
  playAgainBtn.addEventListener("click", restart);

  gameOverOverlay.addEventListener("click", function onOverlayClick(event) {
    if (event.target === gameOverOverlay) {
      restart();
    }
  });

  syncThemeColors();
  highScore = loadHighScore();
  updateHighScoreDisplay();
  new MutationObserver(function onThemeAttributeChange() {
    syncThemeColors();
    draw();
  }).observe(documentScope.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  restart();
})(document, window);
