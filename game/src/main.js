import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_LOSE, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_MAP, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const input = createInput(canvas);

function readBest() {
  try { return Number.parseFloat(window.localStorage.getItem(BEST_KEY) ?? '0') || 0; }
  catch { return 0; }
}
function saveBest(v) {
  try { window.localStorage.setItem(BEST_KEY, String(v)); } catch { /* private mode */ }
}

function runShot(name) {
  const scene = stageShot(name, world);
  renderer.setMap(name !== 'start');
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

if (shot) {
  runShot(shot);
} else {
  let screen = SCREEN_TITLE;
  let acc = 0;
  let last = performance.now() / 1000;
  let best = readBest();

  function setStatus(text) { status.textContent = text; }

  function loop(nowMs) {
    const now = nowMs / 1000;
    let dt = Math.min(MAX_FRAME, now - last);
    last = now;
    const { dx, dy, actions } = input.poll();

    if (actions & ACTION_MAP) renderer.toggleMap();
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN) {
        world.reset();
        screen = SCREEN_PLAY;
        setStatus('Find the green OUT. Fill the map as you go.');
      }
    }

    if (screen === SCREEN_PLAY) {
      acc += dt;
      while (acc >= STEP) {
        const ev = world.step(STEP, dx, dy);
        acc -= STEP;
        if (ev & EVENT_WIN) {
          screen = SCREEN_WIN;
          const score = Math.max(0, 1000 - world.state.elapsed * 8 - world.state.steps * 0.4);
          if (score > best) { best = score; saveBest(best); }
          setStatus(`Escaped in ${world.state.elapsed.toFixed(1)}s`);
        } else if (ev & EVENT_LOSE) {
          screen = SCREEN_OVER;
          setStatus('Time ran out');
        }
      }
    }

    renderer.draw(world.state, screen);
    requestAnimationFrame(loop);
  }
  setStatus('Lantern Maze ready');
  requestAnimationFrame(loop);
}
