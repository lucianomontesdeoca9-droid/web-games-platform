export interface Vector2 {
  x: number;
  y: number;
}

export interface Paddle {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
}

export interface Ball {
  x: number;
  y: number;
  radius: number;
  vx: number;
  vy: number;
}

export interface Brick {
  x: number;
  y: number;
  width: number;
  height: number;
  row: number;
  alive: boolean;
}

export interface BreakoutState {
  score: number;
  lives: number;
  level: number;
  paddle: Paddle;
  ball: Ball;
  bricks: Brick[];
  gameOver: boolean;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function isCircleRectCollision(ball: Ball, rect: Brick | Paddle): boolean {
  const nearestX = clamp(ball.x, rect.x, rect.x + rect.width);
  const nearestY = clamp(ball.y, rect.y, rect.y + rect.height);

  const dx = ball.x - nearestX;
  const dy = ball.y - nearestY;

  return (dx * dx + dy * dy) <= ball.radius * ball.radius;
}

export function nextPlayerLives(lives: number): number {
  return Math.max(0, lives - 1);
}
