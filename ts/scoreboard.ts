export type GameId = "memory" | "snake" | "tictactoe" | "reaction" | "breakout" | "aimtrainer";

export interface GameScore {
  bestScore: number | null;
  lastScore: number | null;
  gamesPlayed: number;
}

export type ScoreStore = Record<GameId, GameScore>;

export interface ScoreConfig {
  lowerIsBetter: boolean;
}

const SCORE_CONFIG: Record<GameId, ScoreConfig> = {
  memory: { lowerIsBetter: false },
  snake: { lowerIsBetter: false },
  tictactoe: { lowerIsBetter: false },
  reaction: { lowerIsBetter: true },
  breakout: { lowerIsBetter: false },
  aimtrainer: { lowerIsBetter: false }
};

export class ScoreboardService {
  constructor(private readonly storageKey: string = "wgp_scores_v1") {}

  public load(): ScoreStore {
    const defaults = this.getDefaults();
    const raw = localStorage.getItem(this.storageKey);
    if (!raw) return defaults;

    try {
      const parsed = JSON.parse(raw) as Partial<ScoreStore>;
      return { ...defaults, ...parsed };
    } catch {
      return defaults;
    }
  }

  public save(store: ScoreStore): void {
    localStorage.setItem(this.storageKey, JSON.stringify(store));
  }

  public track(gameId: GameId, score: number): ScoreStore {
    const store = this.load();
    const current = store[gameId];
    const config = SCORE_CONFIG[gameId];

    current.gamesPlayed += 1;
    current.lastScore = score;

    if (current.bestScore === null) {
      current.bestScore = score;
    } else if (config.lowerIsBetter) {
      current.bestScore = Math.min(current.bestScore, score);
    } else {
      current.bestScore = Math.max(current.bestScore, score);
    }

    store[gameId] = current;
    this.save(store);
    return store;
  }

  public reset(): void {
    this.save(this.getDefaults());
  }

  private getDefaults(): ScoreStore {
    return {
      memory: { bestScore: null, lastScore: null, gamesPlayed: 0 },
      snake: { bestScore: null, lastScore: null, gamesPlayed: 0 },
      tictactoe: { bestScore: null, lastScore: null, gamesPlayed: 0 },
      reaction: { bestScore: null, lastScore: null, gamesPlayed: 0 },
      breakout: { bestScore: null, lastScore: null, gamesPlayed: 0 },
      aimtrainer: { bestScore: null, lastScore: null, gamesPlayed: 0 }
    };
  }
}
