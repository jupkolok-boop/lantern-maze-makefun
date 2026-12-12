import { CELL, COLS, FOV, ROWS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let showMap = false;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function drawWorld(state, overlay) {
    const W = canvas.clientWidth, H = canvas.clientHeight;
    const viewW = COLS * CELL, viewH = ROWS * CELL;
    const scale = Math.min(W / viewW, H / viewH) * 0.92;
    const ox = (W - viewW * scale) / 2;
    const oy = (H - viewH * scale) / 2 + 10;

    // Night sky
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0a1228');
    g.addColorStop(1, '#1a0f2e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    // Soft lantern FOV using destination-in later; first draw walls in dim light.
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        const known = state.visited[y][x];
        if (!known && overlay !== SCREEN_TITLE) continue;
        const wall = state.grid[y][x] === 1;
        const px = x * CELL, py = y * CELL;
        if (wall) {
          ctx.fillStyle = known ? '#2a3558' : '#1a2238';
          ctx.fillRect(px, py, CELL + 0.5, CELL + 0.5);
          ctx.fillStyle = known ? '#3d4d7a' : '#24304a';
          ctx.fillRect(px + 3, py + 3, CELL - 6, CELL - 6);
        } else {
          ctx.fillStyle = known ? '#121a30' : '#0c1220';
          ctx.fillRect(px, py, CELL + 0.5, CELL + 0.5);
          // subtle floor tile
          ctx.strokeStyle = 'rgba(120,150,220,0.06)';
          ctx.strokeRect(px + 4, py + 4, CELL - 8, CELL - 8);
        }
      }
    }

    // Exit beacon
    const ex = state.exit.x * CELL, ey = state.exit.y * CELL;
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 280);
    ctx.beginPath();
    ctx.arc(ex, ey, CELL * (0.55 + 0.1 * pulse), 0, Math.PI * 2);
    ctx.fillStyle = `rgba(80, 255, 180, ${0.25 + 0.2 * pulse})`;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex, ey, CELL * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = '#7dffc4';
    ctx.fill();
    ctx.fillStyle = '#062418';
    ctx.font = 'bold 11px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('OUT', ex, ey + 4);

    // Player lantern
    const px = state.x * CELL, py = state.y * CELL;
    const glow = ctx.createRadialGradient(px, py, 2, px, py, FOV * CELL);
    glow.addColorStop(0, 'rgba(255, 220, 140, 0.55)');
    glow.addColorStop(0.35, 'rgba(255, 180, 80, 0.18)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(px, py, FOV * CELL, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(px, py, CELL * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe6a3';
    ctx.fill();
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Mini-map (fills as you go)
    if (showMap || overlay === SCREEN_TITLE || overlay === SCREEN_WIN) {
      const mw = COLS * 4, mh = ROWS * 4;
      const mx = viewW - mw - 8, my = 8;
      ctx.fillStyle = 'rgba(6,10,22,0.85)';
      ctx.fillRect(mx - 6, my - 6, mw + 12, mh + 12);
      ctx.strokeStyle = 'rgba(140,170,255,0.35)';
      ctx.strokeRect(mx - 6, my - 6, mw + 12, mh + 12);
      for (let y = 0; y < ROWS; y += 1) {
        for (let x = 0; x < COLS; x += 1) {
          if (!state.visited[y][x] && overlay !== SCREEN_WIN) continue;
          ctx.fillStyle = state.grid[y][x] ? '#4a5a88' : '#9eb6ff';
          ctx.fillRect(mx + x * 4, my + y * 4, 4, 4);
        }
      }
      ctx.fillStyle = '#7dffc4';
      ctx.fillRect(mx + Math.floor(state.exit.x) * 4, my + Math.floor(state.exit.y) * 4, 4, 4);
      ctx.fillStyle = '#ffe6a3';
      ctx.fillRect(mx + Math.floor(state.x) * 4, my + Math.floor(state.y) * 4, 4, 4);
    }

    ctx.restore();

    // HUD
    ctx.fillStyle = 'rgba(8,12,24,0.55)';
    ctx.fillRect(0, 0, W, 54);
    ctx.fillStyle = '#e8eefc';
    ctx.font = '600 16px system-ui';
    ctx.textAlign = 'left';
    ctx.fillText('Lantern Maze', 18, 24);
    ctx.font = '13px system-ui';
    ctx.fillStyle = '#a9b7d9';
    const cells = COLS * ROWS;
    const pct = Math.round((state.visitedCount / cells) * 100);
    ctx.fillText(`Map ${pct}% · Steps ${state.steps} · Time ${state.timeLeft.toFixed(1)}s`, 18, 44);

    if (overlay === SCREEN_TITLE) paintBanner(ctx, W, H, 'Lantern Maze', 'Light the dark. Fill the map. Reach the green OUT.', 'Press Space / click to start');
    if (overlay === SCREEN_PAUSED) paintBanner(ctx, W, H, 'Paused', 'Esc to resume · M toggles the map', '');
    if (overlay === SCREEN_OVER) paintBanner(ctx, W, H, 'Time ran out', `Mapped ${pct}% · ${state.steps} steps`, 'Space to try again');
    if (overlay === SCREEN_WIN) paintBanner(ctx, W, H, 'You found the way out', `${state.elapsed.toFixed(1)}s · ${state.steps} steps · map ${pct}%`, 'Space for a new maze');
  }

  function paintBanner(ctx, W, H, title, sub, foot) {
    ctx.fillStyle = 'rgba(6,10,22,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe6a3';
    ctx.font = '700 42px system-ui';
    ctx.fillText(title, W / 2, H / 2 - 24);
    ctx.fillStyle = '#c7d4f5';
    ctx.font = '16px system-ui';
    ctx.fillText(sub, W / 2, H / 2 + 12);
    if (foot) {
      ctx.fillStyle = '#8fa3d1';
      ctx.font = '14px system-ui';
      ctx.fillText(foot, W / 2, H / 2 + 44);
    }
  }

  return {
    toggleMap() { showMap = !showMap; },
    setMap(v) { showMap = !!v; },
    draw(state, screen) { drawWorld(state, screen); },
  };
}
