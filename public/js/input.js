// Keyboard, on-screen D-pad and swipe input. Calls the given handlers only.

const KEY_DIRS = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
};

const SWIPE_MIN_PX = 30;

/**
 * @param {{
 *   isActive: () => boolean,
 *   onTurn: (dir: string) => void,
 *   onPause: () => void,
 *   swipeTarget: HTMLElement,
 *   dpad: HTMLElement,
 * }} opts
 */
export function setupInput({ isActive, onTurn, onPause, swipeTarget, dpad }) {
  // Keyboard
  window.addEventListener('keydown', (e) => {
    if (!isActive()) return;
    // Don't hijack typing in form fields.
    if (e.target instanceof HTMLInputElement) return;
    const dir = KEY_DIRS[e.code];
    if (dir) {
      e.preventDefault();
      onTurn(dir);
    } else if (e.code === 'Space' || e.code === 'KeyP') {
      e.preventDefault();
      onPause();
    }
  });

  // On-screen D-pad
  dpad.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('[data-dir]');
    if (!btn || !isActive()) return;
    e.preventDefault();
    onTurn(btn.dataset.dir);
  });

  // Swipe on the board (also continuous: a long drag can turn more than once)
  let start = null;
  swipeTarget.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    start = { x: t.clientX, y: t.clientY };
  }, { passive: true });

  swipeTarget.addEventListener('touchmove', (e) => {
    if (!start || !isActive()) return;
    e.preventDefault();
    const t = e.touches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_MIN_PX) return;
    onTurn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    start = { x: t.clientX, y: t.clientY };
  }, { passive: false });

  swipeTarget.addEventListener('touchend', () => { start = null; });
  swipeTarget.addEventListener('touchcancel', () => { start = null; });
}
