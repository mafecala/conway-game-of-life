/* ═══════════════════════════════════════════
   Conway's Game of Life
   ═══════════════════════════════════════════ */

const CELL = 14;

const canvas  = document.getElementById('c');
const ctx     = canvas.getContext('2d');
const wrap    = document.getElementById('canvas-wrap');
const btnPlay = document.getElementById('btn-play');
const genEl   = document.getElementById('gen');
const aliveEl = document.getElementById('alive');
const speedEl = document.getElementById('speed');
const fpsOut  = document.getElementById('fps-out');

let COLS, ROWS, grid, next;
let running   = false;
let animId    = null;
let lastT     = 0;
let fps       = 10;
let generation = 0;
let painting  = false;
let paintValue = 1;

/* ── Grid helpers ── */
function idx(r, c) {
  return r * COLS + c;
}

function initGrid() {
  grid = new Uint8Array(COLS * ROWS);
  next = new Uint8Array(COLS * ROWS);
}

/* ── Resize canvas to container ── */
function resize() {
  const W = wrap.clientWidth;
  COLS = Math.floor(W / CELL);
  ROWS = Math.floor(460 / CELL);
  canvas.width  = COLS * CELL;
  canvas.height = ROWS * CELL;
  initGrid();
  generation = 0;
  updateStats();
  render();
}

/* ── Simulation step ── */
function step() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      let n = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = (r + dr + ROWS) % ROWS;
          const nc = (c + dc + COLS) % COLS;
          n += grid[idx(nr, nc)];
        }
      }
      const alive = grid[idx(r, c)];
      next[idx(r, c)] = alive
        ? (n === 2 || n === 3 ? 1 : 0)
        : (n === 3 ? 1 : 0);
    }
  }
  [grid, next] = [next, grid];
  generation++;
}

/* ── Render ── */
function isDark() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function render() {
  const dark      = isDark();
  const bg        = dark ? '#1a1a18' : '#ffffff';
  const cellColor = dark ? '#e8e6d8' : '#1a1a18';
  const gridColor = dark ? '#2c2c2a' : '#ebebea';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  /* grid lines */
  ctx.fillStyle = gridColor;
  for (let r = 0; r <= ROWS; r++) {
    ctx.fillRect(0, r * CELL, canvas.width, 0.5);
  }
  for (let c = 0; c <= COLS; c++) {
    ctx.fillRect(c * CELL, 0, 0.5, canvas.height);
  }

  /* live cells */
  ctx.fillStyle = cellColor;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (grid[idx(r, c)]) {
        ctx.fillRect(c * CELL + 1, r * CELL + 1, CELL - 1, CELL - 1);
      }
    }
  }
}

/* ── Stats ── */
function updateStats() {
  genEl.textContent = generation;
  let alive = 0;
  for (let i = 0; i < grid.length; i++) if (grid[i]) alive++;
  aliveEl.textContent = alive;
}

/* ── Animation loop ── */
function loop(ts) {
  if (!running) return;
  animId = requestAnimationFrame(loop);
  const interval = 1000 / fps;
  if (ts - lastT < interval) return;
  lastT = ts;
  step();
  render();
  updateStats();
}

/* ── Play / Pause ── */
function togglePlay() {
  running = !running;
  if (running) {
    btnPlay.textContent = '⏸ Pausa';
    btnPlay.classList.add('active');
    animId = requestAnimationFrame(loop);
  } else {
    btnPlay.textContent = '▶ Play';
    btnPlay.classList.remove('active');
    if (animId) cancelAnimationFrame(animId);
  }
}

/* ── Drawing on canvas ── */
function cellAt(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const c = Math.floor((clientX - rect.left) / CELL);
  const r = Math.floor((clientY - rect.top)  / CELL);
  return [r, c];
}

function drawCell(clientX, clientY) {
  const [r, c] = cellAt(clientX, clientY);
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
  grid[idx(r, c)] = paintValue;
  render();
  updateStats();
}

canvas.addEventListener('mousedown', e => {
  const [r, c] = cellAt(e.clientX, e.clientY);
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
  paintValue = grid[idx(r, c)] ? 0 : 1;
  painting = true;
  drawCell(e.clientX, e.clientY);
});
canvas.addEventListener('mousemove', e => {
  if (painting) drawCell(e.clientX, e.clientY);
});
canvas.addEventListener('mouseup',    () => { painting = false; });
canvas.addEventListener('mouseleave', () => { painting = false; });

canvas.addEventListener('touchstart', e => {
  e.preventDefault();
  const t = e.touches[0];
  const [r, c] = cellAt(t.clientX, t.clientY);
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
  paintValue = grid[idx(r, c)] ? 0 : 1;
  painting = true;
  drawCell(t.clientX, t.clientY);
}, { passive: false });
canvas.addEventListener('touchmove', e => {
  e.preventDefault();
  if (painting) {
    const t = e.touches[0];
    drawCell(t.clientX, t.clientY);
  }
}, { passive: false });
canvas.addEventListener('touchend', () => { painting = false; });

/* ── Toolbar buttons ── */
btnPlay.addEventListener('click', togglePlay);

document.getElementById('btn-step').addEventListener('click', () => {
  if (running) return;
  step();
  render();
  updateStats();
});

document.getElementById('btn-clear').addEventListener('click', () => {
  if (running) togglePlay();
  grid.fill(0);
  generation = 0;
  render();
  updateStats();
});

document.getElementById('btn-random').addEventListener('click', () => {
  for (let i = 0; i < grid.length; i++) {
    grid[i] = Math.random() < 0.3 ? 1 : 0;
  }
  generation = 0;
  render();
  updateStats();
});

document.getElementById('btn-glider').addEventListener('click', () => {
  const r = 2, c = 2;
  const pattern = [[0,1],[1,2],[2,0],[2,1],[2,2]];
  pattern.forEach(([dr, dc]) => { grid[idx(r + dr, c + dc)] = 1; });
  render();
  updateStats();
});

document.getElementById('btn-pulsar').addEventListener('click', () => {
  const or = Math.floor(ROWS / 2) - 6;
  const oc = Math.floor(COLS / 2) - 6;
  const p = [
    [0,2],[0,3],[0,4],[0,8],[0,9],[0,10],
    [2,0],[2,5],[2,7],[2,12],
    [3,0],[3,5],[3,7],[3,12],
    [4,0],[4,5],[4,7],[4,12],
    [5,2],[5,3],[5,4],[5,8],[5,9],[5,10],
    [7,2],[7,3],[7,4],[7,8],[7,9],[7,10],
    [8,0],[8,5],[8,7],[8,12],
    [9,0],[9,5],[9,7],[9,12],
    [10,0],[10,5],[10,7],[10,12],
    [12,2],[12,3],[12,4],[12,8],[12,9],[12,10],
  ];
  p.forEach(([dr, dc]) => {
    const r = or + dr;
    const c = oc + dc;
    if (r >= 0 && r < ROWS && c >= 0 && c < COLS) grid[idx(r, c)] = 1;
  });
  render();
  updateStats();
});

/* ── Speed slider ── */
speedEl.addEventListener('input', () => {
  fps = parseInt(speedEl.value);
  fpsOut.textContent = fps + ' fps';
});

/* ── Init ── */
window.addEventListener('resize', resize);
resize();

/* Random seed on load */
for (let i = 0; i < grid.length; i++) {
  grid[i] = Math.random() < 0.25 ? 1 : 0;
}
render();
updateStats();
