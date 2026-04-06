(function sudokuGame(documentScope, windowScope) {
  const grid = documentScope.getElementById("sudokuGrid");
  const newGameBtn = documentScope.getElementById("sudokuNewGameBtn");
  const solveBtn = documentScope.getElementById("sudokuSolveBtn");
  const checkBtn = documentScope.getElementById("sudokuCheckBtn");
  const difficultyEl = documentScope.getElementById("sudokuDifficulty");
  const timerEl = documentScope.getElementById("sudokuTimer");
  const errorsEl = documentScope.getElementById("sudokuErrors");

  if (!grid || !newGameBtn || !solveBtn || !checkBtn || !difficultyEl || !timerEl || !errorsEl) {
    return;
  }

  let board = Array(9).fill().map(() => Array(9).fill(0));
  let solution = Array(9).fill().map(() => Array(9).fill(0));
  let elapsedSeconds = 0;
  let timerId = null;
  let errors = 0;
  let solved = false;

  function isValid(board, row, col, num) {
    for (let x = 0; x < 9; x++) {
      if (board[row][x] === num || board[x][col] === num) return false;
    }
    const startRow = row - row % 3;
    const startCol = col - col % 3;
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        if (board[i + startRow][j + startCol] === num) return false;
      }
    }
    return true;
  }

  function solve(board) {
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        if (board[row][col] === 0) {
          for (let num = 1; num <= 9; num++) {
            if (isValid(board, row, col, num)) {
              board[row][col] = num;
              if (solve(board)) return true;
              board[row][col] = 0;
            }
          }
          return false;
        }
      }
    }
    return true;
  }

  function generateFullBoard() {
    const board = Array(9).fill().map(() => Array(9).fill(0));
    solve(board);
    return board;
  }

  function removeNumbers(board, difficulty) {
    const cellsToRemove = difficulty === 'easy' ? 40 : difficulty === 'medium' ? 50 : 60;
    const positions = [];
    for (let i = 0; i < 81; i++) positions.push(i);
    positions.sort(() => Math.random() - 0.5);
    for (let i = 0; i < cellsToRemove; i++) {
      const pos = positions[i];
      const row = Math.floor(pos / 9);
      const col = pos % 9;
      board[row][col] = 0;
    }
  }

  function createGrid() {
    grid.innerHTML = '';
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        const cell = documentScope.createElement('input');
        cell.type = 'text';
        cell.maxLength = 1;
        cell.className = 'sudoku-cell';
        if (board[row][col] !== 0) {
          cell.value = board[row][col];
          cell.disabled = true;
          cell.classList.add('given');
        }
        cell.addEventListener('input', (e) => {
          const value = parseInt(e.target.value);
          if (value >= 1 && value <= 9) {
            e.target.value = value;
          } else {
            e.target.value = '';
          }
        });
        grid.appendChild(cell);
      }
    }
  }

  function startTimer() {
    if (timerId) return;
    timerId = setInterval(() => {
      elapsedSeconds++;
      timerEl.textContent = elapsedSeconds + 's';
    }, 1000);
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function newGame(difficulty = 'easy') {
    stopTimer();
    elapsedSeconds = 0;
    errors = 0;
    solved = false;
    timerEl.textContent = '0s';
    errorsEl.textContent = '0';
    difficultyEl.textContent = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
    solution = generateFullBoard();
    board = solution.map(row => [...row]);
    removeNumbers(board, difficulty);
    createGrid();
    startTimer();
  }

  function solveGame() {
    stopTimer();
    board = solution.map(row => [...row]);
    createGrid();
  }

  function checkGame() {
    const cells = grid.querySelectorAll('.sudoku-cell');
    let currentErrors = 0;
    cells.forEach((cell, index) => {
      const row = Math.floor(index / 9);
      const col = index % 9;
      const value = parseInt(cell.value) || 0;
      cell.classList.remove('error', 'correct');
      if (value !== 0) {
        if (value === solution[row][col]) {
          cell.classList.add('correct');
        } else {
          cell.classList.add('error');
          currentErrors++;
        }
      }
    });
    errors = currentErrors;
    errorsEl.textContent = errors;
    if (!solved && currentErrors === 0 && cells.every(cell => cell.value !== '')) {
      solved = true;
      stopTimer();

      if (windowScope.GamePlatform && typeof windowScope.GamePlatform.updateScore === 'function') {
        const score = Math.max(0, 1200 - (elapsedSeconds * 2) - (errors * 40));
        windowScope.GamePlatform.updateScore('sudoku', score);
      }

      alert('Congratulations! You solved the Sudoku!');
    }
  }

  newGameBtn.addEventListener('click', () => newGame('easy'));
  solveBtn.addEventListener('click', solveGame);
  checkBtn.addEventListener('click', checkGame);

  newGame();
})(document, window);