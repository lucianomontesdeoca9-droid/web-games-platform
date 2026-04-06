export type SudokuDifficulty = 'easy' | 'medium' | 'hard';

export type SudokuBoard = number[][];

export interface SudokuState {
  board: SudokuBoard;
  solution: SudokuBoard;
  difficulty: SudokuDifficulty;
  elapsedSeconds: number;
  errors: number;
  completed: boolean;
}

export const SUDOKU_SIZE = 9;
export const SUDOKU_SUBGRID_SIZE = 3;

export function createEmptyBoard(): SudokuBoard {
  return Array(SUDOKU_SIZE).fill(null).map(() => Array(SUDOKU_SIZE).fill(0));
}

export function isValidPlacement(board: SudokuBoard, row: number, col: number, num: number): boolean {
  // Check row
  for (let x = 0; x < SUDOKU_SIZE; x++) {
    if (board[row][x] === num) return false;
  }
  // Check column
  for (let x = 0; x < SUDOKU_SIZE; x++) {
    if (board[x][col] === num) return false;
  }
  // Check 3x3 subgrid
  const startRow = Math.floor(row / SUDOKU_SUBGRID_SIZE) * SUDOKU_SUBGRID_SIZE;
  const startCol = Math.floor(col / SUDOKU_SUBGRID_SIZE) * SUDOKU_SUBGRID_SIZE;
  for (let i = 0; i < SUDOKU_SUBGRID_SIZE; i++) {
    for (let j = 0; j < SUDOKU_SUBGRID_SIZE; j++) {
      if (board[i + startRow][j + startCol] === num) return false;
    }
  }
  return true;
}

export function solveSudoku(board: SudokuBoard): boolean {
  for (let row = 0; row < SUDOKU_SIZE; row++) {
    for (let col = 0; col < SUDOKU_SIZE; col++) {
      if (board[row][col] === 0) {
        for (let num = 1; num <= SUDOKU_SIZE; num++) {
          if (isValidPlacement(board, row, col, num)) {
            board[row][col] = num;
            if (solveSudoku(board)) return true;
            board[row][col] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
}

export function generateFullBoard(): SudokuBoard {
  const board = createEmptyBoard();
  solveSudoku(board);
  return board;
}

export function createPuzzle(board: SudokuBoard, difficulty: SudokuDifficulty): SudokuBoard {
  const cellsToRemove = difficulty === 'easy' ? 40 : difficulty === 'medium' ? 50 : 60;
  const positions: number[] = [];
  for (let i = 0; i < SUDOKU_SIZE * SUDOKU_SIZE; i++) positions.push(i);
  // Shuffle positions
  for (let i = positions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  const puzzle = board.map(row => [...row]);
  for (let i = 0; i < cellsToRemove; i++) {
    const pos = positions[i];
    const row = Math.floor(pos / SUDOKU_SIZE);
    const col = pos % SUDOKU_SIZE;
    puzzle[row][col] = 0;
  }
  return puzzle;
}

export function isBoardComplete(board: SudokuBoard): boolean {
  for (let row = 0; row < SUDOKU_SIZE; row++) {
    for (let col = 0; col < SUDOKU_SIZE; col++) {
      if (board[row][col] === 0) return false;
    }
  }
  return true;
}

export function countErrors(board: SudokuBoard, solution: SudokuBoard): number {
  let errors = 0;
  for (let row = 0; row < SUDOKU_SIZE; row++) {
    for (let col = 0; col < SUDOKU_SIZE; col++) {
      if (board[row][col] !== 0 && board[row][col] !== solution[row][col]) {
        errors++;
      }
    }
  }
  return errors;
}

export function createInitialSudokuState(difficulty: SudokuDifficulty = 'easy'): SudokuState {
  const solution = generateFullBoard();
  const board = createPuzzle(solution, difficulty);
  return {
    board,
    solution,
    difficulty,
    elapsedSeconds: 0,
    errors: 0,
    completed: false
  };
}