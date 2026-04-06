export interface GameResult {
  gameId: string;
  score: number;
  timestamp: number;
}

export interface EngineState {
  isRunning: boolean;
  startedAt: number | null;
}

export interface EngineEvents {
  onStart?: () => void;
  onStop?: () => void;
  onReset?: () => void;
}

export abstract class GameEngine {
  protected state: EngineState = {
    isRunning: false,
    startedAt: null
  };

  private events: EngineEvents = {};

  constructor(events?: EngineEvents) {
    if (events) {
      this.events = events;
    }
  }

  public start(): void {
    if (this.state.isRunning) return;

    this.state.isRunning = true;
    this.state.startedAt = Date.now();
    this.events.onStart?.();
  }

  public stop(): void {
    if (!this.state.isRunning) return;

    this.state.isRunning = false;
    this.events.onStop?.();
  }

  public reset(): void {
    this.state = { isRunning: false, startedAt: null };
    this.events.onReset?.();
  }

  public getState(): EngineState {
    return { ...this.state };
  }

  public abstract getResult(): GameResult | null;
}
