(function ticTacToe(documentScope, windowScope) {
  const elements = {
    grid: documentScope.getElementById("tttGrid"),
    modePicker: documentScope.getElementById("tttModePicker"),
    difficultyControl: documentScope.getElementById("tttDifficultyControl"),
    difficultyPicker: documentScope.getElementById("tttDifficultyPicker"),
    turn: documentScope.getElementById("tttTurn"),
    status: documentScope.getElementById("tttStatus"),
    xInfo: documentScope.getElementById("tttXInfo"),
    oInfo: documentScope.getElementById("tttOInfo"),
    oLabel: documentScope.getElementById("tttOLabel"),
    xScore: documentScope.getElementById("tttXScore"),
    oScore: documentScope.getElementById("tttOScore"),
    restart: documentScope.getElementById("tttRestartBtn"),
    modal: documentScope.getElementById("tttResultModal"),
    modalTitle: documentScope.getElementById("tttResultTitle"),
    modalText: documentScope.getElementById("tttResultText"),
    playAgain: documentScope.getElementById("tttPlayAgainBtn")
  };

  if (
    !elements.grid ||
    !elements.modePicker ||
    !elements.difficultyControl ||
    !elements.difficultyPicker ||
    !elements.turn ||
    !elements.status ||
    !elements.xInfo ||
    !elements.oInfo ||
    !elements.oLabel ||
    !elements.xScore ||
    !elements.oScore ||
    !elements.restart ||
    !elements.modal ||
    !elements.modalTitle ||
    !elements.modalText ||
    !elements.playAgain
  ) {
    return;
  }

  const winLines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
  ];

  const MODE_STORAGE_KEY = "wgp_ttt_mode_v1";
  const DIFFICULTY_STORAGE_KEY = "wgp_ttt_ai_difficulty_v1";
  const AI_PLAYER = "O";
  const HUMAN_PLAYER = "X";
  const AI_DIFFICULTIES = ["easy", "medium", "hard"];

  function createInitialState() {
    const savedMode = windowScope.localStorage.getItem(MODE_STORAGE_KEY);
    const savedDifficulty = windowScope.localStorage.getItem(DIFFICULTY_STORAGE_KEY);
    const gameMode = savedMode === "ai" ? "ai" : "pvp";
    const difficulty = AI_DIFFICULTIES.includes(savedDifficulty) ? savedDifficulty : "hard";

    return {
      board: Array(9).fill(""),
      currentPlayer: "X",
      gameMode: gameMode,
      aiDifficulty: difficulty,
      isRoundOver: false,
      winner: null,
      winningLine: null,
      lastMoveIndex: null,
      scores: { X: 0, O: 0 }
    };
  }

  const state = createInitialState();
  let aiMoveTimeoutId = null;
  const modeButtons = Array.from(elements.modePicker.querySelectorAll(".ttt-mode-button"));
  const difficultyButtons = Array.from(elements.difficultyPicker.querySelectorAll(".ttt-mode-button"));

  if (modeButtons.length === 0 || difficultyButtons.length === 0) {
    return;
  }

  function getWinnerLine(board) {
    return winLines.find(function byLine(line) {
      const [a, b, c] = line;
      return board[a] && board[a] === board[b] && board[a] === board[c];
    }) || null;
  }

  function isBoardFull(board) {
    return board.every(function hasValue(cell) {
      return Boolean(cell);
    });
  }

  function isAiMode() {
    return state.gameMode === "ai";
  }

  function isAiTurn() {
    return isAiMode() && !state.isRoundOver && state.currentPlayer === AI_PLAYER;
  }

  function getWinner(board) {
    const winningLine = getWinnerLine(board);
    if (!winningLine) {
      return null;
    }

    return board[winningLine[0]];
  }

  function getAvailableMoves(board) {
    const moves = [];
    board.forEach(function collectMove(value, index) {
      if (!value) {
        moves.push(index);
      }
    });
    return moves;
  }

  function evaluateBoard(board, depth) {
    const winner = getWinner(board);
    if (winner === AI_PLAYER) {
      return 10 - depth;
    }
    if (winner === HUMAN_PLAYER) {
      return depth - 10;
    }
    if (isBoardFull(board)) {
      return 0;
    }
    return null;
  }

  function minimax(board, depth, isMaximizing) {
    const evaluation = evaluateBoard(board, depth);
    if (evaluation !== null) {
      return evaluation;
    }

    const moves = getAvailableMoves(board);
    if (isMaximizing) {
      let bestScore = -Infinity;
      moves.forEach(function tryMove(index) {
        board[index] = AI_PLAYER;
        const score = minimax(board, depth + 1, false);
        board[index] = "";
        bestScore = Math.max(bestScore, score);
      });
      return bestScore;
    }

    let bestScore = Infinity;
    moves.forEach(function tryMove(index) {
      board[index] = HUMAN_PLAYER;
      const score = minimax(board, depth + 1, true);
      board[index] = "";
      bestScore = Math.min(bestScore, score);
    });
    return bestScore;
  }

  function getBestAiMove() {
    let bestScore = -Infinity;
    let bestMove = null;

    getAvailableMoves(state.board).forEach(function evaluateMove(index) {
      state.board[index] = AI_PLAYER;
      const score = minimax(state.board, 0, false);
      state.board[index] = "";

      if (score > bestScore) {
        bestScore = score;
        bestMove = index;
      }
    });

    return bestMove;
  }

  function getRankedAiMoves() {
    const scoredMoves = [];

    getAvailableMoves(state.board).forEach(function evaluateMove(index) {
      state.board[index] = AI_PLAYER;
      const score = minimax(state.board, 0, false);
      state.board[index] = "";
      scoredMoves.push({ index: index, score: score });
    });

    scoredMoves.sort(function byScoreDesc(a, b) {
      return b.score - a.score;
    });

    return scoredMoves;
  }

  function getRandomMove() {
    const moves = getAvailableMoves(state.board);
    if (moves.length === 0) {
      return null;
    }

    return moves[Math.floor(Math.random() * moves.length)];
  }

  function getAiMoveByDifficulty() {
    if (state.aiDifficulty === "easy") {
      return getRandomMove();
    }

    if (state.aiDifficulty === "medium") {
      const shouldUseBest = Math.random() < 0.6;
      return shouldUseBest ? getBestAiMove() : getRandomMove();
    }

    const rankedMoves = getRankedAiMoves();
    if (rankedMoves.length === 0) {
      return null;
    }

    const shouldMakeMistake = Math.random() < 0.2;
    if (!shouldMakeMistake || rankedMoves.length === 1) {
      return rankedMoves[0].index;
    }

    const nearBestMoves = rankedMoves.filter(function byNearBest(move, position) {
      return position > 0 && move.score >= rankedMoves[0].score - 2;
    });

    if (nearBestMoves.length > 0) {
      return nearBestMoves[Math.floor(Math.random() * nearBestMoves.length)].index;
    }

    return rankedMoves[1].index;
  }

  function getPlayerLabel(player) {
    if (!isAiMode()) {
      return "Player " + player;
    }

    return player === HUMAN_PLAYER ? "You" : "AI";
  }

  function clearAiMoveTimer() {
    if (aiMoveTimeoutId !== null) {
      windowScope.clearTimeout(aiMoveTimeoutId);
      aiMoveTimeoutId = null;
    }
  }

  function resetRoundState() {
    clearAiMoveTimer();
    state.board = Array(9).fill("");
    state.currentPlayer = "X";
    state.isRoundOver = false;
    state.winner = null;
    state.winningLine = null;
    state.lastMoveIndex = null;
  }

  function switchTurn() {
    state.currentPlayer = state.currentPlayer === "X" ? "O" : "X";
  }

  function openResultModal(title, text) {
    elements.modalTitle.textContent = title;
    elements.modalText.textContent = text;
    elements.modal.removeAttribute("hidden");
    documentScope.body.classList.add("modal-open");
  }

  function closeResultModal() {
    elements.modal.setAttribute("hidden", "true");
    documentScope.body.classList.remove("modal-open");
  }

  function renderInfo() {
    elements.turn.textContent = isAiMode() && state.currentPlayer === AI_PLAYER ? "AI" : state.currentPlayer;
    elements.xScore.textContent = String(state.scores.X);
    elements.oScore.textContent = String(state.scores.O);
    elements.oLabel.textContent = isAiMode() ? "AI Wins" : "O Wins";

    elements.xInfo.classList.toggle("active", !state.isRoundOver && state.currentPlayer === "X");
    elements.oInfo.classList.toggle("active", !state.isRoundOver && state.currentPlayer === "O");
  }

  function renderModePicker() {
    modeButtons.forEach(function setButtonState(button) {
      const isActive = button.dataset.mode === state.gameMode;
      button.classList.toggle("active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
  }

  function renderDifficultyPicker() {
    difficultyButtons.forEach(function setButtonState(button) {
      const isActive = button.dataset.difficulty === state.aiDifficulty;
      button.classList.toggle("active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });

    const isDisabled = !isAiMode();
    elements.difficultyControl.classList.toggle("is-disabled", isDisabled);
    elements.difficultyControl.setAttribute("aria-disabled", String(isDisabled));
  }

  function renderBoard() {
    elements.grid.innerHTML = "";

    state.board.forEach(function renderCell(value, index) {
      const button = documentScope.createElement("button");
      button.className = "ttt-cell";
      button.type = "button";
      button.dataset.index = String(index);
      button.textContent = value;
      button.setAttribute("role", "gridcell");
      button.setAttribute("aria-label", "Cell " + (index + 1) + (value ? ", " + value : ", empty"));

      if (state.winningLine && state.winningLine.includes(index)) {
        button.classList.add("winning");
      }

      if (state.lastMoveIndex === index) {
        button.classList.add("symbol-pop");
      }

      if (state.isRoundOver || Boolean(value) || isAiTurn()) {
        button.disabled = true;
      }

      button.addEventListener("click", onCellClick);
      elements.grid.appendChild(button);
    });
  }

  function render() {
    renderModePicker();
    renderDifficultyPicker();
    renderInfo();
    renderBoard();
  }

  function startNewRound() {
    closeResultModal();
    resetRoundState();
    elements.status.textContent = isAiMode() ? "You start (X)." : "Player X starts.";
    render();
  }

  function finishWinnerRound(winningLine) {
    state.isRoundOver = true;
    state.winner = state.currentPlayer;
    state.winningLine = winningLine.slice();
    state.scores[state.currentPlayer] += 1;
    elements.status.textContent = getPlayerLabel(state.currentPlayer) + " wins!";
    render();

    if (windowScope.GamePlatform) {
      windowScope.GamePlatform.updateScore("tictactoe", state.scores[state.currentPlayer]);
    }

    openResultModal(getPlayerLabel(state.currentPlayer) + " Wins!", "Great round. Play again?");
  }

  function finishDrawRound() {
    state.isRoundOver = true;
    state.winner = null;
    state.winningLine = null;
    elements.status.textContent = "Draw!";
    render();
    openResultModal("Draw!", "No winner this round. Try again.");
  }

  function playMove(index) {
    if (state.isRoundOver || state.board[index]) {
      return;
    }

    state.board[index] = state.currentPlayer;
    state.lastMoveIndex = index;

    const winningLine = getWinnerLine(state.board);
    if (winningLine) {
      finishWinnerRound(winningLine);
      return;
    }

    if (isBoardFull(state.board)) {
      finishDrawRound();
      return;
    }

    switchTurn();
    elements.status.textContent = getPlayerLabel(state.currentPlayer) + " turn.";
    render();
    maybeQueueAiMove();
  }

  function maybeQueueAiMove() {
    if (!isAiTurn()) {
      return;
    }

    clearAiMoveTimer();
    aiMoveTimeoutId = windowScope.setTimeout(function runAiMove() {
      aiMoveTimeoutId = null;
      if (!isAiTurn()) {
        return;
      }

      const move = getAiMoveByDifficulty();
      if (move === null) {
        return;
      }

      playMove(move);
    }, 350);
  }

  function onCellClick(event) {
    const index = Number(event.currentTarget.dataset.index);

    if (state.isRoundOver || state.board[index] || isAiTurn()) {
      return;
    }

    playMove(index);
  }

  function onModePick(event) {
    const target = event.target.closest(".ttt-mode-button");
    if (!target) {
      return;
    }

    const nextMode = target.dataset.mode === "ai" ? "ai" : "pvp";
    if (nextMode === state.gameMode) {
      return;
    }

    state.gameMode = nextMode;
    windowScope.localStorage.setItem(MODE_STORAGE_KEY, nextMode);
    startNewRound();
  }

  function onDifficultyPick(event) {
    const target = event.target.closest(".ttt-mode-button");
    if (!target) {
      return;
    }

    const nextDifficulty = target.dataset.difficulty;
    if (!AI_DIFFICULTIES.includes(nextDifficulty) || nextDifficulty === state.aiDifficulty) {
      return;
    }

    state.aiDifficulty = nextDifficulty;
    windowScope.localStorage.setItem(DIFFICULTY_STORAGE_KEY, nextDifficulty);
    renderDifficultyPicker();

    if (isAiTurn()) {
      maybeQueueAiMove();
    }
  }

  elements.restart.addEventListener("click", startNewRound);
  elements.playAgain.addEventListener("click", startNewRound);
  elements.modePicker.addEventListener("click", onModePick);
  elements.difficultyPicker.addEventListener("click", onDifficultyPick);
  elements.modal.addEventListener("click", function closeOnOverlay(event) {
    if (event.target === elements.modal) {
      closeResultModal();
    }
  });

  elements.status.textContent = isAiMode() ? "You start (X)." : "Player X starts.";
  render();
})(document, window);
