export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MAP = 4;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let pointerAim = null;

  function onKey(e, down) {
    const k = e.key.toLowerCase();
    if (['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d',' ','escape','m','enter'].includes(k)) e.preventDefault();
    if (down) {
      keys.add(k);
      if (k === ' ' || k === 'enter') actions |= ACTION_CONFIRM;
      if (k === 'escape') actions |= ACTION_PAUSE;
      if (k === 'm') actions |= ACTION_MAP;
    } else keys.delete(k);
  }
  window.addEventListener('keydown', (e) => onKey(e, true));
  window.addEventListener('keyup', (e) => onKey(e, false));
  canvas.addEventListener('pointerdown', (e) => {
    actions |= ACTION_CONFIRM;
    const r = canvas.getBoundingClientRect();
    pointerAim = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  });
  canvas.addEventListener('pointerup', () => { pointerAim = null; });
  canvas.addEventListener('pointerleave', () => { pointerAim = null; });
  canvas.addEventListener('pointermove', (e) => {
    if (!pointerAim) return;
    const r = canvas.getBoundingClientRect();
    pointerAim = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  });

  return {
    poll() {
      let dx = 0, dy = 0;
      if (keys.has('arrowleft') || keys.has('a')) dx -= 1;
      if (keys.has('arrowright') || keys.has('d')) dx += 1;
      if (keys.has('arrowup') || keys.has('w')) dy -= 1;
      if (keys.has('arrowdown') || keys.has('s')) dy += 1;
      if (pointerAim) {
        // Steer toward click relative to screen center.
        dx += (pointerAim.x - 0.5) * 2;
        dy += (pointerAim.y - 0.5) * 2;
      }
      const a = actions;
      actions = 0;
      return { dx, dy, actions: a };
    },
  };
}
