export interface AimTrainerState {
  score: number;
  hits: number;
  clicks: number;
  reactionSumMs: number;
  running: boolean;
  endAt: number;
  timeLeftMs: number;
}

export type AimTargetType = "normal" | "small" | "fast" | "bonus" | "timebonus";

export interface AimTargetConfig {
  size: number;
  lifetimeMs: number;
  points?: number;
  timeBonusMs?: number;
  moving?: boolean;
  speed?: number;
}

export interface AimTargetPosition {
  x: number;
  y: number;
}

export const AIM_GAME_DURATION_MS = 30000;
export const AIM_TARGET_SIZE = 56;
export const AIM_TARGET_CONFIG: Record<AimTargetType, AimTargetConfig> = {
  normal: { size: 56, lifetimeMs: 0, points: 1 },
  small: { size: 42, lifetimeMs: 0, points: 1 },
  fast: { size: 50, lifetimeMs: 900, points: 1 },
  bonus: { size: 52, lifetimeMs: 0, points: 2 },
  timebonus: { size: 50, lifetimeMs: 0, points: 1, timeBonusMs: 3000, moving: true, speed: 160 }
};

export function createInitialAimState(): AimTrainerState {
  return {
    score: 0,
    hits: 0,
    clicks: 0,
    reactionSumMs: 0,
    running: false,
    endAt: 0,
    timeLeftMs: AIM_GAME_DURATION_MS
  };
}

export function calculateAimAccuracy(hits: number, clicks: number): number {
  if (clicks <= 0) {
    return 0;
  }

  return Math.round((hits / clicks) * 100);
}

export function calculateAvgReactionMs(reactionSumMs: number, hits: number): number {
  if (hits <= 0) {
    return 0;
  }

  return Math.round(reactionSumMs / hits);
}

export function randomTargetPosition(areaWidth: number, areaHeight: number, targetSize: number = AIM_TARGET_SIZE): AimTargetPosition {
  const maxX = Math.max(0, areaWidth - targetSize);
  const maxY = Math.max(0, areaHeight - targetSize);

  return {
    x: Math.floor(Math.random() * (maxX + 1)),
    y: Math.floor(Math.random() * (maxY + 1))
  };
}
