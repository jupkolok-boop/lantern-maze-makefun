import { STEP } from './config.js';
import { EVENT_LOSE, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

/** Drive the real game for a fixed time so screenshots are authentic frames. */
export function stageShot(name, world) {
  world.reset();
  if (name === 'start' || !name) {
    // Peek a short walk so the maze and lantern are visible behind the title.
    for (let i = 0; i < 1.2 / STEP; i += 1) world.step(STEP, 1, 0);
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    // Walk a deterministic route: right, down, right, filling map as we go.
    const route = [[1,0],[1,0],[0,1],[1,0],[0,1],[1,0],[0,1],[1,0],[1,0],[0,1]];
    let t = 0;
    while (t < 18) {
      const dir = route[Math.floor(t) % route.length];
      world.step(STEP, dir[0], dir[1]);
      t += STEP;
    }
    return { screen: SCREEN_PLAY };
  }
  // end: keep walking until win or time-out (prefer a win if reachable quickly)
  let t = 0;
  let dx = 1, dy = 0;
  while (t < 80) {
    // Naive hill-climb toward exit with wall sliding from world.step
    const s = world.state;
    dx = Math.sign(s.exit.x - s.x) || dx;
    dy = Math.sign(s.exit.y - s.y) || dy;
    // occasionally wiggle to escape dead ends
    if (Math.floor(t * 10) % 17 === 0) { dx = -dy || 1; dy = dx; }
    const ev = world.step(STEP, dx, dy);
    t += STEP;
    if (ev & EVENT_WIN) return { screen: SCREEN_WIN };
    if (ev & EVENT_LOSE) return { screen: SCREEN_OVER };
  }
  return { screen: world.state.won ? SCREEN_WIN : SCREEN_OVER };
}
