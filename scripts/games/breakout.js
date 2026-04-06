(function breakoutGame(documentScope, windowScope) {
  const canvas = documentScope.getElementById("breakoutCanvas");
  const scoreEl = documentScope.getElementById("breakoutScore");
  const highScoreEl = documentScope.getElementById("breakoutHighScore");
  const livesEl = documentScope.getElementById("breakoutLives");
  const levelEl = documentScope.getElementById("breakoutLevel");
  const startBtn = documentScope.getElementById("breakoutStartBtn");
  const restartBtn = documentScope.getElementById("breakoutRestartBtn");
  const levelOverlay = documentScope.getElementById("breakoutLevelOverlay");
  const levelTitleEl = documentScope.getElementById("breakoutLevelTitle");
  const levelTextEl = documentScope.getElementById("breakoutLevelText");
  const nextLevelBtn = documentScope.getElementById("breakoutNextLevelBtn");
  const gameOverOverlay = documentScope.getElementById("breakoutGameOverOverlay");
  const finalScoreEl = documentScope.getElementById("breakoutFinalScore");
  const finalLevelEl = documentScope.getElementById("breakoutFinalLevel");
  const playAgainBtn = documentScope.getElementById("breakoutPlayAgainBtn");

  if (
    !canvas ||
    !scoreEl ||
    !highScoreEl ||
    !livesEl ||
    !levelEl ||
    !startBtn ||
    !restartBtn ||
    !levelOverlay ||
    !levelTitleEl ||
    !levelTextEl ||
    !nextLevelBtn ||
    !gameOverOverlay ||
    !finalScoreEl ||
    !finalLevelEl ||
    !playAgainBtn
  ) {
    return;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return;
  }

  const WORLD_WIDTH = 600;
  const WORLD_HEIGHT = 400;

  const BRICK_ROWS = 5;
  const BRICK_COLS = 8;
  const BRICK_GAP = 8;
  const BRICK_HEIGHT = 20;
  const BRICK_TOP_OFFSET = 56;
  const BRICK_BREAK_DURATION = 0.12;

  const BRICK_STYLE = {
    normal: { color: "#93c5fd", score: 10, hits: 1 },
    strong: { color: "#2563eb", score: 18, hits: 2 },
    bonus: { color: "#60a5fa", score: 26, hits: 1 }
  };

  const LEVEL_SPEED_MULTIPLIERS = [1, 1.2, 1.35, 1.5];
  const HIGH_SCORE_STORAGE_KEY = "wgp_breakout_highscore_v1";

  const input = { left: false, right: false };

  let state;
  let highScore = 0;
  let animationId = 0;
  let lastFrame = 0;

  function loadHighScore() {
    const raw = localStorage.getItem(HIGH_SCORE_STORAGE_KEY);
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : 0;
  }

  function saveHighScore(value) {
    localStorage.setItem(HIGH_SCORE_STORAGE_KEY, String(value));
  }

  function syncHighScore() {
    if (state.score <= highScore) {
      return;
    }

    highScore = state.score;
    saveHighScore(highScore);
  }

  function createBricks(level) {
        function getLayoutPatternIndex() {
          return (level - 1) % 4;
        }

        function shouldSpawnBrick(row, col) {
          const pattern = getLayoutPatternIndex();
          const center = (BRICK_COLS - 1) / 2;

          if (pattern === 0) {
            return true;
          }

          if (pattern === 1) {
            return row === 0 || (row + col) % 2 === 0;
          }

          if (pattern === 2) {
            const distanceToCenter = Math.abs(col - center);
            return distanceToCenter <= row + 0.5;
          }

          return row === 0 || col === 0 || col === BRICK_COLS - 1 || (row >= 2 && col % 2 === 0);
        }

    const horizontalPadding = 26;
    const availableWidth = WORLD_WIDTH - horizontalPadding * 2;
    const brickWidth = (availableWidth - BRICK_GAP * (BRICK_COLS - 1)) / BRICK_COLS;

    function getBrickType(row, col) {
      if ((row + col + level) % 7 === 0) {
        return "bonus";
      }

      if (row >= 2 && (row + col + level) % 3 === 0) {
        return "strong";
      }

      return "normal";
    }

    const bricks = [];
    for (let row = 0; row < BRICK_ROWS; row += 1) {
      for (let col = 0; col < BRICK_COLS; col += 1) {
        if (!shouldSpawnBrick(row, col)) {
          continue;
        }

        const type = getBrickType(row, col);
        const style = BRICK_STYLE[type];

        bricks.push({
          x: horizontalPadding + col * (brickWidth + BRICK_GAP),
          y: BRICK_TOP_OFFSET + row * (BRICK_HEIGHT + BRICK_GAP),
          width: brickWidth,
          height: BRICK_HEIGHT,
          type: type,
          hitsLeft: style.hits,
          maxHits: style.hits,
          row: row,
          state: "alive",
          breakTimer: 0
        });
      }
    }

    return bricks;
  }

  function createInitialState() {
    return {
      score: 0,
      lives: 3,
      level: 1,
      paddle: {
        width: 110,
        height: 14,
        x: WORLD_WIDTH / 2 - 55,
        y: WORLD_HEIGHT - 34,
        speed: 460,
        velocityX: 0
      },
      ball: {
        x: WORLD_WIDTH / 2,
        y: WORLD_HEIGHT - 52,
        radius: 8,
        vx: 220,
        vy: -220
      },
      bricks: createBricks(1),
      brickParticles: [],
      impactEffects: [],
      gameOver: false,
      phase: "ready",
      pendingLevel: null
    };
  }

  function updateStartButton() {
    startBtn.disabled = state.phase === "playing";
    startBtn.textContent = state.phase === "playing" ? "Playing" : "Start Game";
  }

  function updateHud() {
    syncHighScore();
    scoreEl.textContent = String(state.score);
    highScoreEl.textContent = String(highScore);
    livesEl.textContent = String(state.lives);
    levelEl.textContent = String(state.level);
  }

  function showGameOverOverlay() {
    finalScoreEl.textContent = String(state.score);
    finalLevelEl.textContent = String(state.level);
    gameOverOverlay.removeAttribute("hidden");
    documentScope.body.classList.add("modal-open");
  }

  function showLevelOverlay(nextLevel) {
    levelTitleEl.textContent = "Level " + state.level + " Complete";
    levelTextEl.textContent = "Take a breath. Level " + nextLevel + " is ready when you are.";
    levelOverlay.removeAttribute("hidden");
    documentScope.body.classList.add("modal-open");
  }

  function hideLevelOverlay() {
    levelOverlay.setAttribute("hidden", "true");
    documentScope.body.classList.remove("modal-open");
  }

  function hideGameOverOverlay() {
    gameOverOverlay.setAttribute("hidden", "true");
    documentScope.body.classList.remove("modal-open");
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function hexToRgb(hexColor) {
    const hex = hexColor.replace("#", "");
    const value = parseInt(hex, 16);
    return {
      r: (value >> 16) & 255,
      g: (value >> 8) & 255,
      b: value & 255
    };
  }

  function blendColor(fromHex, toHex, t) {
    const from = hexToRgb(fromHex);
    const to = hexToRgb(toHex);
    const ratio = clamp(t, 0, 1);

    const r = Math.round(from.r + (to.r - from.r) * ratio);
    const g = Math.round(from.g + (to.g - from.g) * ratio);
    const b = Math.round(from.b + (to.b - from.b) * ratio);

    return "rgb(" + r + ", " + g + ", " + b + ")";
  }

  function getBrickRenderColor(brick) {
    const normalColor = BRICK_STYLE.normal.color;
    const baseColor = (BRICK_STYLE[brick.type] || BRICK_STYLE.normal).color;

    if (brick.maxHits <= 1) {
      return baseColor;
    }

    const remainingRange = brick.maxHits - 1;
    const durabilityRatio = (brick.hitsLeft - 1) / remainingRange;

    // When a brick is close to breaking, it visually approaches the one-hit color.
    return blendColor(normalColor, baseColor, durabilityRatio);
  }

  function getLevelSpeedMultiplier(level) {
    if (level <= LEVEL_SPEED_MULTIPLIERS.length) {
      return LEVEL_SPEED_MULTIPLIERS[level - 1];
    }

    return 1.5 + Math.min(0.5, (level - 4) * 0.1);
  }

  function spawnImpactEffect(x, y, color, radius) {
    state.impactEffects.push({
      x: x,
      y: y,
      radius: radius,
      maxRadius: radius * 2.4,
      color: color,
      alpha: 0.38,
      life: 0.12,
      maxLife: 0.12
    });
  }

  function resetBallAndPaddle() {
    state.paddle.x = WORLD_WIDTH / 2 - state.paddle.width / 2;
    state.paddle.velocityX = 0;
    state.ball.x = WORLD_WIDTH / 2;
    state.ball.y = WORLD_HEIGHT - 52;

    const direction = Math.random() < 0.5 ? -1 : 1;
    const speed = 220 * getLevelSpeedMultiplier(state.level);
    state.ball.vx = speed * direction;
    state.ball.vy = -speed;
  }

  function rectCircleCollision(circle, rect) {
    const nearestX = clamp(circle.x, rect.x, rect.x + rect.width);
    const nearestY = clamp(circle.y, rect.y, rect.y + rect.height);

    const dx = circle.x - nearestX;
    const dy = circle.y - nearestY;

    return (dx * dx + dy * dy) <= circle.radius * circle.radius;
  }

  function pushBrickParticle(brick) {
    state.brickParticles.push({
      x: brick.x,
      y: brick.y,
      width: brick.width,
      height: brick.height,
      type: brick.type,
      alpha: 0.5
    });
  }

  function updateParticles(deltaTime) {
    state.brickParticles = state.brickParticles
      .map(function fadeParticle(particle) {
        return {
          x: particle.x,
          y: particle.y,
          width: particle.width,
          height: particle.height,
          type: particle.type,
          alpha: particle.alpha - deltaTime * 2.4
        };
      })
      .filter(function keepVisible(particle) {
        return particle.alpha > 0;
      });

    state.impactEffects = state.impactEffects
      .map(function updateImpact(effect) {
        return {
          x: effect.x,
          y: effect.y,
          radius: effect.radius + deltaTime * 120,
          maxRadius: effect.maxRadius,
          color: effect.color,
          alpha: effect.alpha,
          life: effect.life - deltaTime,
          maxLife: effect.maxLife
        };
      })
      .filter(function keepImpact(effect) {
        return effect.life > 0;
      });

    state.bricks.forEach(function updateBreakingBrick(brick) {
      if (brick.state !== "breaking") {
        return;
      }

      brick.breakTimer -= deltaTime;
      if (brick.breakTimer <= 0) {
        brick.state = "gone";
        brick.breakTimer = 0;
      }
    });
  }

  function handlePaddleCollision() {
    const paddleRect = state.paddle;
    const ball = state.ball;

    if (!rectCircleCollision(ball, paddleRect) || ball.vy <= 0) {
      return;
    }

    const hitPosition = (ball.x - paddleRect.x) / paddleRect.width;
    const clampedHit = clamp(hitPosition, 0, 1);
    const angleFactor = (clampedHit - 0.5) * 2;

    const currentSpeed = Math.hypot(ball.vx, ball.vy);
    ball.vx = currentSpeed * 0.85 * angleFactor;
    ball.vy = -Math.max(200, currentSpeed * 0.75);
    ball.y = paddleRect.y - ball.radius - 0.5;
    spawnImpactEffect(ball.x, paddleRect.y, "rgba(37, 99, 235, 0.4)", 12);
  }

  function handleBrickCollisions() {
    const ball = state.ball;

    for (let i = 0; i < state.bricks.length; i += 1) {
      const brick = state.bricks[i];
      if (brick.state !== "alive") {
        continue;
      }

      if (!rectCircleCollision(ball, brick)) {
        continue;
      }

      const brickStyle = BRICK_STYLE[brick.type] || BRICK_STYLE.normal;
      brick.hitsLeft -= 1;
      spawnImpactEffect(ball.x, ball.y, "rgba(37, 99, 235, 0.42)", 10);

      if (brick.hitsLeft <= 0) {
        brick.state = "breaking";
        brick.breakTimer = BRICK_BREAK_DURATION;
        state.score += brickStyle.score * state.level;
        pushBrickParticle(brick);
      } else {
        state.score += Math.round(brickStyle.score * 0.35) * state.level;
      }

      const overlapLeft = ball.x + ball.radius - brick.x;
      const overlapRight = brick.x + brick.width - (ball.x - ball.radius);
      const overlapTop = ball.y + ball.radius - brick.y;
      const overlapBottom = brick.y + brick.height - (ball.y - ball.radius);

      const minOverlapX = Math.min(overlapLeft, overlapRight);
      const minOverlapY = Math.min(overlapTop, overlapBottom);

      if (minOverlapX < minOverlapY) {
        ball.vx *= -1;
      } else {
        ball.vy *= -1;
      }

      break;
    }
  }

  function handleWallCollision() {
    const ball = state.ball;

    if (ball.x - ball.radius <= 0) {
      ball.x = ball.radius;
      ball.vx *= -1;
      spawnImpactEffect(ball.x, ball.y, "rgba(59, 130, 246, 0.35)", 9);
    }

    if (ball.x + ball.radius >= WORLD_WIDTH) {
      ball.x = WORLD_WIDTH - ball.radius;
      ball.vx *= -1;
      spawnImpactEffect(ball.x, ball.y, "rgba(59, 130, 246, 0.35)", 9);
    }

    if (ball.y - ball.radius <= 0) {
      ball.y = ball.radius;
      ball.vy *= -1;
      spawnImpactEffect(ball.x, ball.y, "rgba(59, 130, 246, 0.35)", 9);
    }

    if (ball.y - ball.radius > WORLD_HEIGHT) {
      state.lives -= 1;

      if (state.lives <= 0) {
        state.gameOver = true;
        state.phase = "game-over";
        showGameOverOverlay();
        if (windowScope.GamePlatform) {
          windowScope.GamePlatform.updateScore("breakout", state.score);
        }
        return;
      }

      resetBallAndPaddle();
    }
  }

  function handleLevelProgression() {
    const bricksLeft = state.bricks.some(function isAlive(brick) {
      return brick.state === "alive" || brick.state === "breaking";
    });

    if (bricksLeft) {
      return;
    }

    state.phase = "level-transition";
    state.pendingLevel = state.level + 1;
    showLevelOverlay(state.pendingLevel);
  }

  function startNextLevel() {
    if (state.pendingLevel === null) {
      return;
    }

    state.level = state.pendingLevel;
    state.pendingLevel = null;
    state.phase = "playing";
    state.bricks = createBricks(state.level);
    hideLevelOverlay();
    resetBallAndPaddle();
    updateHud();
    updateStartButton();
    render();
  }

  function update(deltaTime) {
    if (state.gameOver || state.phase !== "playing") {
      return;
    }

    const paddle = state.paddle;
    const ball = state.ball;

    const direction = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const targetVelocity = direction * paddle.speed;
    const smoothing = 1 - Math.exp(-deltaTime * 20);
    paddle.velocityX += (targetVelocity - paddle.velocityX) * smoothing;
    paddle.x += paddle.velocityX * deltaTime;
    paddle.x = clamp(paddle.x, 0, WORLD_WIDTH - paddle.width);

    ball.x += ball.vx * deltaTime;
    ball.y += ball.vy * deltaTime;

    handleWallCollision();
    handlePaddleCollision();
    handleBrickCollisions();
    handleLevelProgression();
    updateParticles(deltaTime);

    updateHud();
  }

  function drawBackground() {
    const isDarkTheme = documentScope.documentElement.getAttribute("data-theme") === "dark";
    ctx.fillStyle = isDarkTheme ? "#0f172a" : "#f8fbff";
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    ctx.strokeStyle = isDarkTheme ? "rgba(148, 163, 184, 0.16)" : "rgba(37, 99, 235, 0.08)";
    ctx.lineWidth = 1;

    for (let x = 0; x <= WORLD_WIDTH; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, WORLD_HEIGHT);
      ctx.stroke();
    }

    for (let y = 0; y <= WORLD_HEIGHT; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WORLD_WIDTH, y);
      ctx.stroke();
    }
  }

  function drawBricks() {
    state.bricks.forEach(function drawBrick(brick) {
      if (brick.state === "gone") {
        return;
      }

      const brickStyle = BRICK_STYLE[brick.type] || BRICK_STYLE.normal;
      const brickColor = getBrickRenderColor(brick);
      const isBreaking = brick.state === "breaking";
      const breakProgress = isBreaking ? 1 - brick.breakTimer / BRICK_BREAK_DURATION : 0;
      const alpha = isBreaking ? (1 - breakProgress) : 1;
      const scale = isBreaking ? (1 - breakProgress * 0.2) : 1;
      const centerX = brick.x + brick.width / 2;
      const centerY = brick.y + brick.height / 2;

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.scale(scale, scale);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = brickColor;
      ctx.fillRect(-brick.width / 2, -brick.height / 2, brick.width, brick.height);

      if (brick.type === "strong" && brick.hitsLeft > 0) {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
        ctx.lineWidth = 2;
        ctx.strokeRect(-brick.width / 2 + 2, -brick.height / 2 + 2, brick.width - 4, brick.height - 4);
      }

      if (brick.type === "bonus") {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
        ctx.lineWidth = 1;
        ctx.strokeRect(-brick.width / 2 + 1.5, -brick.height / 2 + 1.5, brick.width - 3, brick.height - 3);
      }
      ctx.restore();
    });

    state.brickParticles.forEach(function drawParticle(particle) {
      ctx.save();
      ctx.globalAlpha = particle.alpha;
      ctx.fillStyle = (BRICK_STYLE[particle.type] || BRICK_STYLE.normal).color;
      ctx.fillRect(particle.x, particle.y, particle.width, particle.height);
      ctx.restore();
    });

    state.impactEffects.forEach(function drawImpact(effect) {
      const lifeRatio = effect.life / effect.maxLife;

      ctx.save();
      ctx.globalAlpha = effect.alpha * lifeRatio;
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, Math.min(effect.maxRadius, effect.radius), 0, Math.PI * 2);
      ctx.fillStyle = effect.color;
      ctx.fill();
      ctx.restore();
    });
  }

  function drawPaddle() {
    const paddle = state.paddle;

    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
  }

  function drawBall() {
    const ball = state.ball;
    const isDarkTheme = documentScope.documentElement.getAttribute("data-theme") === "dark";

    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = isDarkTheme ? "#ffffff" : "#0f172a";
    ctx.fill();
  }

  function render() {
    ctx.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    drawBackground();
    drawBricks();
    drawPaddle();
    drawBall();

    if (state.phase === "ready") {
      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.58)";
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 28px Manrope, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Press Start Game", WORLD_WIDTH / 2, WORLD_HEIGHT / 2 - 8);

      ctx.font = "500 16px Manrope, sans-serif";
      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      ctx.fillText("Use arrow keys to move the paddle", WORLD_WIDTH / 2, WORLD_HEIGHT / 2 + 24);
      ctx.restore();
    }
  }

  function loop(timestamp) {
    if (!lastFrame) {
      lastFrame = timestamp;
    }

    const deltaTime = Math.min(0.033, (timestamp - lastFrame) / 1000);
    lastFrame = timestamp;

    update(deltaTime);
    render();

    animationId = windowScope.requestAnimationFrame(loop);
  }

  function resizeCanvas() {
    const shell = canvas.parentElement;
    if (!shell) {
      return;
    }

    const maxWidth = Math.min(600, shell.clientWidth - 24);
    const width = Math.max(300, maxWidth);
    canvas.style.width = width + "px";
    canvas.style.height = Math.round(width * (2 / 3)) + "px";
  }

  function restartGame() {
    hideLevelOverlay();
    hideGameOverOverlay();
    state = createInitialState();
    updateHud();
    updateStartButton();
    render();
  }

  function startGame() {
    if (state.gameOver || state.phase !== "ready") {
      return;
    }

    state.phase = "playing";
    updateStartButton();
    render();
  }

  documentScope.addEventListener("keydown", function onKeyDown(event) {
    if (event.key === "ArrowLeft") {
      input.left = true;
      event.preventDefault();
    }
    if (event.key === "ArrowRight") {
      input.right = true;
      event.preventDefault();
    }
  });

  documentScope.addEventListener("keyup", function onKeyUp(event) {
    if (event.key === "ArrowLeft") {
      input.left = false;
    }
    if (event.key === "ArrowRight") {
      input.right = false;
    }
  });

  startBtn.addEventListener("click", startGame);
  restartBtn.addEventListener("click", restartGame);
  playAgainBtn.addEventListener("click", restartGame);
  nextLevelBtn.addEventListener("click", startNextLevel);

  gameOverOverlay.addEventListener("click", function onOverlayClick(event) {
    if (event.target === gameOverOverlay) {
      hideGameOverOverlay();
    }
  });

  levelOverlay.addEventListener("click", function onLevelOverlayClick(event) {
    if (event.target === levelOverlay) {
      startNextLevel();
    }
  });

  windowScope.addEventListener("resize", resizeCanvas);

  state = createInitialState();
  highScore = loadHighScore();
  updateHud();
  updateStartButton();
  resizeCanvas();
  render();
  animationId = windowScope.requestAnimationFrame(loop);

  windowScope.addEventListener("beforeunload", function onBeforeUnload() {
    if (animationId) {
      windowScope.cancelAnimationFrame(animationId);
    }
  });
})(document, window);
