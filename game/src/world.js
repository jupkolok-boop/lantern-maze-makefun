import { COLS, ROWS, TIME_LIMIT } from './config.js';

export const EVENT_WIN = 1;
export const EVENT_LOSE = 2;

/** Recursive-backtracker maze; walls are 1, passages 0. Start top-left, exit bottom-right. */
export function buildMaze(rand) {
  const w = COLS;
  const h = ROWS;
  const grid = Array.from({ length: h }, () => Array(w).fill(1));
  const stack = [[1, 1]];
  grid[1][1] = 0;
  const dirs = [[0, -2], [0, 2], [-2, 0], [2, 0]];
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const opts = [];
    for (const [dx, dy] of dirs) {
      const nx = x + dx, ny = y + dy;
      if (nx > 0 && ny > 0 && nx < w - 1 && ny < h - 1 && grid[ny][nx] === 1) opts.push([nx, ny, dx, dy]);
    }
    if (!opts.length) { stack.pop(); continue; }
    const [nx, ny, dx, dy] = opts[Math.floor(rand() * opts.length)];
    grid[y + dy / 2][x + dx / 2] = 0;
    grid[ny][nx] = 0;
    stack.push([nx, ny]);
  }
  // Carve a few loops so there is more than one path (still a maze, not a corridor).
  for (let n = 0; n < 18; n += 1) {
    const x = 1 + 2 * Math.floor(rand() * ((w - 1) / 2));
    const y = 1 + 2 * Math.floor(rand() * ((h - 1) / 2));
    const axis = rand() < 0.5;
    const ox = axis ? (rand() < 0.5 ? -1 : 1) : 0;
    const oy = axis ? 0 : (rand() < 0.5 ? -1 : 1);
    const wx = x + ox, wy = y + oy;
    if (wx > 0 && wy > 0 && wx < w - 1 && wy < h - 1) grid[wy][wx] = 0;
  }
  grid[1][1] = 0;
  grid[h - 2][w - 2] = 0;
  return { grid, start: { x: 1.5, y: 1.5 }, exit: { x: w - 1.5, y: h - 1.5 } };
}

export function createWorld(rand) {
  const maze = buildMaze(rand);
  const visited = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
  const state = {
    grid: maze.grid,
    x: maze.start.x,
    y: maze.start.y,
    exit: maze.exit,
    visited,
    visitedCount: 0,
    timeLeft: TIME_LIMIT,
    elapsed: 0,
    won: false,
    lost: false,
    steps: 0,
    seedShown: 0,
  };
  markVisit(state);

  function markVisit(s) {
    const cx = Math.floor(s.x), cy = Math.floor(s.y);
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        const x = cx + dx, y = cy + dy;
        if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
        if (!s.visited[y][x]) {
          s.visited[y][x] = true;
          s.visitedCount += 1;
        }
      }
    }
  }

  function walkable(x, y) {
    const cx = Math.floor(x), cy = Math.floor(y);
    if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return false;
    return state.grid[cy][cx] === 0;
  }

  function tryMove(nx, ny) {
    // Axis-separated collision so sliding along walls feels good.
    if (walkable(nx, state.y)) state.x = nx;
    if (walkable(state.x, ny)) state.y = ny;
  }

  return {
    state,
    reset() {
      const m = buildMaze(rand);
      state.grid = m.grid;
      state.x = m.start.x;
      state.y = m.start.y;
      state.exit = m.exit;
      for (let y = 0; y < ROWS; y += 1) state.visited[y].fill(false);
      state.visitedCount = 0;
      state.timeLeft = TIME_LIMIT;
      state.elapsed = 0;
      state.won = false;
      state.lost = false;
      state.steps = 0;
      markVisit(state);
    },
    /** dx,dy in -1..1; dt seconds. Returns event bitmask. */
    step(dt, dx, dy) {
      if (state.won || state.lost) return 0;
      const len = Math.hypot(dx, dy) || 1;
      const speed = 3.4;
      const nx = state.x + (dx / len) * speed * dt;
      const ny = state.y + (dy / len) * speed * dt;
      const ox = state.x, oy = state.y;
      tryMove(nx, ny);
      if (state.x !== ox || state.y !== oy) state.steps += 1;
      markVisit(state);
      state.elapsed += dt;
      state.timeLeft = Math.max(0, TIME_LIMIT - state.elapsed);
      const ex = state.exit.x, ey = state.exit.y;
      if (Math.hypot(state.x - ex, state.y - ey) < 0.55) {
        state.won = true;
        return EVENT_WIN;
      }
      if (state.timeLeft <= 0) {
        state.lost = true;
        return EVENT_LOSE;
      }
      return 0;
    },
  };
}
