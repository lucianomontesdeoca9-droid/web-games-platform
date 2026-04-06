export type Player = "X" | "O";
export type CellValue = Player | "";
export type TicTacToeMode = "pvp" | "ai";

export interface TicTacToeScores {
  X: number;
  O: number;
}

export interface TicTacToeState {
  board: CellValue[];
  currentPlayer: Player;
  isRoundOver: boolean;
  winner: Player | null;
  winningLine: number[] | null;
  lastMoveIndex: number | null;
  scores: TicTacToeScores;
}

export const WIN_LINES: number[][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

export function createTicTacToeState(): TicTacToeState {
  return {
    board: Array(9).fill(""),
    currentPlayer: "X",
    isRoundOver: false,
    winner: null,
    winningLine: null,
    lastMoveIndex: null,
    scores: { X: 0, O: 0 }
  };
}

export function getWinnerLine(board: CellValue[]): number[] | null {
  return (
    WIN_LINES.find((line) => {
      const [a, b, c] = line;
      return board[a] && board[a] === board[b] && board[a] === board[c];
    }) ?? null
  );
}

export function isBoardFull(board: CellValue[]): boolean {
  return board.every((cell) => Boolean(cell));
}

export function togglePlayer(player: Player): Player {
  return player === "X" ? "O" : "X";
}

function getWinner(board: CellValue[]): Player | null {
  const line = getWinnerLine(board);
  if (!line) {
    return null;
  }

  const winner = board[line[0]];
  return winner === "X" || winner === "O" ? winner : null;
}

function evaluateBoard(board: CellValue[], depth: number): number | null {
  const winner = getWinner(board);
  if (winner === "O") {
    return 10 - depth;
  }
  if (winner === "X") {
    return depth - 10;
  }
  if (isBoardFull(board)) {
    return 0;
  }
  return null;
}

function minimax(board: CellValue[], depth: number, isMaximizing: boolean): number {
  const result = evaluateBoard(board, depth);
  if (result !== null) {
    return result;
  }

  const available = board
    .map((cell, index) => ({ cell, index }))
    .filter((entry) => !entry.cell)
    .map((entry) => entry.index);

  if (isMaximizing) {
    let bestScore = -Infinity;
    available.forEach((index) => {
      board[index] = "O";
      const score = minimax(board, depth + 1, false);
      board[index] = "";
      bestScore = Math.max(bestScore, score);
    });
    return bestScore;
  }

  let bestScore = Infinity;
  available.forEach((index) => {
    board[index] = "X";
    const score = minimax(board, depth + 1, true);
    board[index] = "";
    bestScore = Math.min(bestScore, score);
  });
  return bestScore;
}

export function getBestAiMove(board: CellValue[]): number | null {
  let bestScore = -Infinity;
  let bestMove: number | null = null;

  board.forEach((cell, index) => {
    if (cell) {
      return;
    }

    board[index] = "O";
    const score = minimax(board, 0, false);
    board[index] = "";

    if (score > bestScore) {
      bestScore = score;
      bestMove = index;
    }
  });

  return bestMove;
}
