// Keyboard + pointer input. Drag anywhere on the screen to move (touch joystick);
// a short tap without dragging counts as a "tap" for menus.

const STICK_RANGE = 60; // pixels of drag for full speed
const DRAG_THRESHOLD = 12;

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const taps = [];
  const stick = { active: false, id: null, ox: 0, oy: 0, dx: 0, dy: 0, moved: false };

  window.addEventListener('keydown', (e) => {
    if (!keys.has(e.code)) pressed.add(e.code);
    keys.add(e.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (e) => {
    if (stick.active) return;
    canvas.setPointerCapture?.(e.pointerId);
    Object.assign(stick, { active: true, id: e.pointerId, ox: e.clientX, oy: e.clientY, dx: 0, dy: 0, moved: false });
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!stick.active || e.pointerId !== stick.id) return;
    stick.dx = e.clientX - stick.ox;
    stick.dy = e.clientY - stick.oy;
    if (Math.hypot(stick.dx, stick.dy) > DRAG_THRESHOLD) stick.moved = true;
  });
  const release = (e) => {
    if (!stick.active || e.pointerId !== stick.id) return;
    if (!stick.moved && e.type === 'pointerup') taps.push({ x: e.clientX, y: e.clientY });
    Object.assign(stick, { active: false, id: null, dx: 0, dy: 0, moved: false });
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  const down = (...codes) => codes.some((c) => keys.has(c));

  return {
    keys,
    pressed,
    taps,
    stick,
    /** Movement direction, length 0..1. */
    axis() {
      let x = (down('KeyD', 'ArrowRight') ? 1 : 0) - (down('KeyA', 'ArrowLeft') ? 1 : 0);
      let y = (down('KeyS', 'ArrowDown') ? 1 : 0) - (down('KeyW', 'ArrowUp') ? 1 : 0);
      if (stick.active && stick.moved) {
        x += stick.dx / STICK_RANGE;
        y += stick.dy / STICK_RANGE;
      }
      const len = Math.hypot(x, y);
      return len > 1 ? [x / len, y / len] : [x, y];
    },
    endFrame() {
      pressed.clear();
      taps.length = 0;
    },
  };
}
