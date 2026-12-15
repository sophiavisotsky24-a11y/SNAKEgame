// Snake game: state, rules and rendering. No Firebase or DOM-outside-canvas here.

export const GRID = 20;
const BASE_STEP_MS = 130;
const MIN_STEP_MS = 65;
const SPEEDUP_EVERY = 5;   // points
const SPEEDUP_MS = 7;
const MAX_QUEUED_TURNS = 2;

const DIRS = {
  up:    { x: 0,  y: -1 },
  down:  { x: 0,  y: 1 },
  left:  { x: -1, y: 0 },
  right: { x: 1,  y: 0 },
};
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };

const COLORS = {
  bgA: '#0b1222',
  bgB: '#0e172b',
  head: '#4ade80',
  body: '#22c55e',
  food: '#f87171',
};

export class SnakeGame {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{onScore?: (n:number)=>void, onGameOver?: (n:number)=>void}} callbacks
   */
  constructor(canvas, { onScore = () => {}, onGameOver = () => {} } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onScore = onScore;
    this.onGameOver = onGameOver;
    this.running = false;
    this.paused = false;
    this.over = false;
    this._raf = null;
    this._loop = this._loop.bind(this);
    this.resize();
    this.reset();
  }

  /** Match canvas backing store to its CSS size for crisp pixels. */
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const size = Math.max(200, Math.floor(rect.width || 400));
    this.canvas.width = size * dpr;
    this.canvas.height = size * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.cell = size / GRID;
    this.draw();
  }

  reset() {
    const mid = Math.floor(GRID / 2);
    this.snake = [
      { x: mid, y: mid },
      { x: mid - 1, y: mid },
      { x: mid - 2, y: mid },
    ];
    this.dir = 'right';
    this.queue = [];
    this.score = 0;
    this.stepMs = BASE_STEP_MS;
    this.acc = 0;
    this.last = 0;
    this.over = false;
    this.paused = false;
    this.food = this._randomFreeCell();
    this.onScore(this.score);
    this.draw();
  }

  start() {
    this.reset();
    this.running = true;
    this.last = performance.now();
    cancelAnimationFrame(this._raf);
    this._raf = requestAnimationFrame(this._loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this._raf);
  }

  setPaused(p) {
    if (this.over || !this.running) return;
    this.paused = p;
    if (!p) this.last = performance.now();
  }

  togglePause() {
    this.setPaused(!this.paused);
    return this.paused;
  }

  /** Queue a direction change; ignores reversals and repeats. */
  turn(name) {
    if (!DIRS[name] || this.over || this.paused) return;
    const ref = this.queue.length ? this.queue[this.queue.length - 1] : this.dir;
    if (name === ref || name === OPPOSITE[ref]) return;
    if (this.queue.length < MAX_QUEUED_TURNS) this.queue.push(name);
  }

  _loop(now) {
    if (!this.running) return;
    if (!this.paused && !this.over) {
      this.acc += now - this.last;
      // Cap catch-up so a long frame gap doesn't teleport the snake.
      if (this.acc > this.stepMs * 3) this.acc = this.stepMs;
      while (this.acc >= this.stepMs && !this.over) {
        this.acc -= this.stepMs;
        this.step();
      }
      this.draw();
    }
    this.last = now;
    if (this.running) this._raf = requestAnimationFrame(this._loop);
  }

  step() {
    if (this.queue.length) this.dir = this.queue.shift();
    const d = DIRS[this.dir];
    const head = { x: this.snake[0].x + d.x, y: this.snake[0].y + d.y };

    const hitsWall = head.x < 0 || head.y < 0 || head.x >= GRID || head.y >= GRID;
    const eating = head.x === this.food.x && head.y === this.food.y;
    // The tail moves away this step unless we're eating, so it's not a collision.
    const body = eating ? this.snake : this.snake.slice(0, -1);
    const hitsSelf = body.some((s) => s.x === head.x && s.y === head.y);

    if (hitsWall || hitsSelf) {
      this.over = true;
      this.running = false;
      this.draw();
      this.onGameOver(this.score);
      return;
    }

    this.snake.unshift(head);
    if (eating) {
      this.score += 1;
      this.onScore(this.score);
      if (this.score % SPEEDUP_EVERY === 0) {
        this.stepMs = Math.max(MIN_STEP_MS, this.stepMs - SPEEDUP_MS);
      }
      if (this.snake.length >= GRID * GRID) {
        // Board filled: treat as a (winning) end.
        this.over = true;
        this.running = false;
        this.draw();
        this.onGameOver(this.score);
        return;
      }
      this.food = this._randomFreeCell();
    } else {
      this.snake.pop();
    }
  }

  _randomFreeCell() {
    const taken = new Set(this.snake.map((s) => s.y * GRID + s.x));
    const free = [];
    for (let i = 0; i < GRID * GRID; i++) if (!taken.has(i)) free.push(i);
    const pick = free[Math.floor(Math.random() * free.length)] ?? 0;
    return { x: pick % GRID, y: Math.floor(pick / GRID) };
  }

  draw() {
    const { ctx, cell } = this;
    if (!ctx || !cell) return;
    const size = cell * GRID;

    // Checkerboard background
    ctx.fillStyle = COLORS.bgA;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = COLORS.bgB;
    for (let y = 0; y < GRID; y++) {
      for (let x = (y % 2); x < GRID; x += 2) ctx.fillRect(x * cell, y * cell, cell, cell);
    }

    if (!this.snake) return;

    // Food
    ctx.fillStyle = COLORS.food;
    ctx.beginPath();
    ctx.arc((this.food.x + 0.5) * cell, (this.food.y + 0.5) * cell, cell * 0.38, 0, Math.PI * 2);
    ctx.fill();

    // Snake
    const pad = Math.max(1, cell * 0.08);
    this.snake.forEach((s, i) => {
      ctx.fillStyle = i === 0 ? COLORS.head : COLORS.body;
      roundRect(ctx, s.x * cell + pad, s.y * cell + pad, cell - pad * 2, cell - pad * 2, cell * 0.25);
    });

    // Eyes on the head
    const h = this.snake[0];
    const d = DIRS[this.dir];
    const cx = (h.x + 0.5) * cell;
    const cy = (h.y + 0.5) * cell;
    const off = cell * 0.18;
    ctx.fillStyle = '#052e16';
    for (const sgn of [-1, 1]) {
      const ex = cx + d.x * off + (d.y !== 0 ? sgn * off : 0);
      const ey = cy + d.y * off + (d.x !== 0 ? sgn * off : 0);
      ctx.beginPath();
      ctx.arc(ex, ey, cell * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}
