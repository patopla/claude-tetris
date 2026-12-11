'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

// ---- Skins ----
// Cada skin define: colors (null en 0 + 7 colores, paralelo a PIECES), background, grid
// y drawBlock(context, x, y, color, size, alpha).
function rrectPath(context, px, py, w, h, r) {
  context.beginPath();
  context.moveTo(px + r, py);
  context.arcTo(px + w, py, px + w, py + h, r);
  context.arcTo(px + w, py + h, px, py + h, r);
  context.arcTo(px, py + h, px, py, r);
  context.arcTo(px, py, px + w, py, r);
  context.closePath();
}

const SKINS = {
  retro: {
    name: 'Retro',
    colors: [null, '#4dd0e1', '#ffd54f', '#ba68c8', '#81c784', '#e57373', '#7986cb', '#ffb74d'],
    background: '#1a1a25',
    grid: '#22222e',
    drawBlock(context, x, y, color, size, alpha) {
      context.globalAlpha = alpha;
      context.fillStyle = color;
      context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
      context.fillStyle = 'rgba(255,255,255,0.12)';
      context.fillRect(x * size + 1, y * size + 1, size - 2, 4);
      context.globalAlpha = 1;
    },
  },
  neon: {
    name: 'Neon',
    colors: [null, '#00f0ff', '#fff700', '#d400ff', '#39ff14', '#ff073a', '#4d6bff', '#ff9100'],
    background: '#000000',
    grid: '#14141f',
    drawBlock(context, x, y, color, size, alpha) {
      const px = x * size + 3, py = y * size + 3, w = size - 6;
      context.globalAlpha = alpha;
      context.shadowColor = color;
      context.shadowBlur = 12;
      context.strokeStyle = color;
      context.lineWidth = 2;
      context.strokeRect(px, py, w, w);
      context.fillStyle = color;
      context.globalAlpha = alpha * 0.35;
      context.fillRect(px, py, w, w);
      context.shadowBlur = 0;
      context.shadowColor = 'transparent';
      context.globalAlpha = 1;
    },
  },
  pastel: {
    name: 'Pastel',
    colors: [null, '#a8e6ef', '#fff1a8', '#d9b8f0', '#b5ead7', '#ffb3ba', '#b5c4f5', '#ffd6a5'],
    background: '#fdf6f0',
    grid: '#efe3da',
    drawBlock(context, x, y, color, size, alpha) {
      context.globalAlpha = alpha;
      context.fillStyle = color;
      rrectPath(context, x * size + 2, y * size + 2, size - 4, size - 4, 8);
      context.fill();
      context.fillStyle = 'rgba(255,255,255,0.45)';
      rrectPath(context, x * size + 6, y * size + 5, size - 14, 5, 2.5);
      context.fill();
      context.globalAlpha = 1;
    },
  },
  pixel: {
    name: 'Pixel art',
    colors: [null, '#29c5d6', '#f2c230', '#9b4dca', '#4caf50', '#d63a3a', '#3f51b5', '#f57c00'],
    background: '#101820',
    grid: '#1b2631',
    drawBlock(context, x, y, color, size, alpha) {
      const px = x * size, py = y * size;
      const u = size / 6; // cuadrícula de 6x6 "píxeles"
      context.globalAlpha = alpha;
      context.fillStyle = color;
      context.fillRect(px, py, size, size);
      // luces (arriba/izquierda) y sombras (abajo/derecha)
      context.fillStyle = 'rgba(255,255,255,0.45)';
      context.fillRect(px, py, size, u);
      context.fillRect(px, py, u, size);
      context.fillStyle = 'rgba(0,0,0,0.4)';
      context.fillRect(px, py + size - u, size, u);
      context.fillRect(px + size - u, py, u, size);
      // patrón de textura tipo tablero de ajedrez en el interior
      context.fillStyle = 'rgba(0,0,0,0.15)';
      for (let i = 1; i < 5; i++)
        for (let j = 1; j < 5; j++)
          if ((i + j) % 2 === 0) context.fillRect(px + i * u, py + j * u, u, u);
      context.globalAlpha = 1;
    },
  },
};

const SKIN_KEY = 'tetris-skin';
let skinName = 'retro';
let skin = SKINS.retro;
let COLORS = skin.colors;

function loadSkinPref() {
  try {
    const saved = localStorage.getItem(SKIN_KEY);
    if (saved && SKINS[saved]) return saved;
  } catch (e) { /* localStorage no disponible */ }
  return 'retro';
}

function applySkin(name) {
  if (!SKINS[name]) name = 'retro';
  skinName = name;
  skin = SKINS[name];
  COLORS = skin.colors;
  document.body.dataset.skin = name;
  if (skinSelect) skinSelect.value = name;
  // redibuja aunque el juego esté en pausa o terminado
  if (current) draw();
  else if (board) { ctx.fillStyle = skin.background; ctx.fillRect(0, 0, canvas.width, canvas.height); drawGrid(); }
  if (next) drawNext();
}

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                               // O
  [[0,3,0],[3,3,3],[0,0,0]],                  // T
  [[0,4,4],[4,4,0],[0,0,0]],                  // S
  [[5,5,0],[0,5,5],[0,0,0]],                  // Z
  [[6,0,0],[6,6,6],[0,0,0]],                  // J
  [[0,0,7],[7,7,7],[0,0,0]],                  // L
];

const LINE_SCORES = [0, 100, 300, 500, 800];

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');
const skinSelect = document.getElementById('skin-select');
const recordsEl = document.getElementById('records');
const recordsList = document.getElementById('records-list');
const bestComboEl = document.getElementById('best-combo');
const maxLinesEl = document.getElementById('max-lines');
const nameForm = document.getElementById('name-form');
const nameMsg = document.getElementById('name-msg');
const nameInput = document.getElementById('name-input');
const resetRecordsBtn = document.getElementById('reset-records-btn');

const RECORDS_KEY = 'tetris-records';
const MAX_RECORDS = 5;

const pauseMenu = document.getElementById('pause-menu');
const resumeBtn = document.getElementById('resume-btn');
const menuRestartBtn = document.getElementById('menu-restart-btn');
const controlsBtn = document.getElementById('controls-btn');
const menuControls = document.getElementById('menu-controls');
const startLevelSelect = document.getElementById('start-level');

// Nivel inicial elegido en el menú de pausa (persiste entre partidas)
let startLevel = 1, activeStartLevel = 1; // activeStartLevel: el de la partida en curso
let board, current, next, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId, combo, maxCombo, records;

function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

function randomPiece() {
  const type = Math.floor(Math.random() * 7) + 1;
  const shape = PIECES[type].map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

function collide(shape, ox, oy) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function rotateCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[c][rows - 1 - r] = shape[r][c];
  return result;
}

function tryRotate() {
  const rotated = rotateCW(current.shape);
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      return;
    }
  }
}

function merge() {
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        board[current.y + r][current.x + c] = current.shape[r][c];
}

function clearLines() {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every(v => v !== 0)) {
      board.splice(r, 1);
      board.unshift(new Array(COLS).fill(0));
      cleared++;
      r++;
    }
  }
  if (cleared) {
    lines += cleared;
    score += (LINE_SCORES[cleared] || 0) * level;
    level = Math.max(activeStartLevel, Math.floor(lines / 10) + 1);
    dropInterval = Math.max(100, 1000 - (level - 1) * 90);
    updateHUD();
  }
  return cleared;
}

function ghostY() {
  let gy = current.y;
  while (!collide(current.shape, current.x, gy + 1)) gy++;
  return gy;
}

function hardDrop() {
  const gy = ghostY();
  score += (gy - current.y) * 2;
  current.y = gy;
  lockPiece();
}

function softDrop() {
  if (!collide(current.shape, current.x, current.y + 1)) {
    current.y++;
    score += 1;
    updateHUD();
  } else {
    lockPiece();
  }
}

function lockPiece() {
  merge();
  if (clearLines() > 0) {
    combo++;
    if (combo > maxCombo) maxCombo = combo;
  } else {
    combo = 0;
  }
  spawn();
}

function spawn() {
  current = next;
  next = randomPiece();
  if (collide(current.shape, current.x, current.y)) {
    endGame();
  }
  drawNext();
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  levelEl.textContent = level;
}

function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  skin.drawBlock(context, x, y, COLORS[colorIndex], size, alpha ?? 1);
}

function drawGrid() {
  ctx.strokeStyle = skin.grid;
  ctx.lineWidth = 0.5;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK, 0);
    ctx.lineTo(c * BLOCK, ROWS * BLOCK);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK);
    ctx.lineTo(COLS * BLOCK, r * BLOCK);
    ctx.stroke();
  }
}

function draw() {
  ctx.fillStyle = skin.background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  // board
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      drawBlock(ctx, c, r, board[r][c], BLOCK);

  // ghost
  const gy = ghostY();
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        drawBlock(ctx, current.x + c, gy + r, current.shape[r][c], BLOCK, 0.2);

  // current piece
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      drawBlock(ctx, current.x + c, current.y + r, current.shape[r][c], BLOCK);
}

function drawNext() {
  const NB = 30;
  nextCtx.fillStyle = skin.background;
  nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
  const shape = next.shape;
  const offX = Math.floor((4 - shape[0].length) / 2);
  const offY = Math.floor((4 - shape.length) / 2);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawBlock(nextCtx, offX + c, offY + r, shape[r][c], NB);
}

// ---- Records (localStorage) ----
function emptyRecords() {
  return { top: [], bestCombo: 0, maxLines: 0 };
}

function loadRecords() {
  try {
    const data = JSON.parse(localStorage.getItem(RECORDS_KEY));
    if (!data || !Array.isArray(data.top)) return emptyRecords();
    const top = data.top
      .filter(r => r && Number.isFinite(r.score) && r.score >= 0)
      .map(r => ({
        name: String(r.name ?? '').slice(0, 12),
        score: r.score,
        lines: Number(r.lines) || 0,
        level: Number(r.level) || 1,
        date: String(r.date ?? ''),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_RECORDS);
    return { top, bestCombo: Math.max(0, Number(data.bestCombo) || 0), maxLines: Math.max(0, Number(data.maxLines) || 0) };
  } catch (e) {
    return emptyRecords();
  }
}

function saveRecords() {
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
  } catch (e) { /* almacenamiento no disponible: se ignora */ }
}

// Posición (0-based) que ocuparía una puntuación en el top, o -1 si no entra
function recordRank(sc) {
  if (sc <= 0) return -1;
  const idx = records.top.findIndex(r => sc > r.score);
  if (idx !== -1) return idx;
  return records.top.length < MAX_RECORDS ? records.top.length : -1;
}

function renderRecords(highlight) {
  recordsList.textContent = '';
  for (let i = 0; i < MAX_RECORDS; i++) {
    const r = records.top[i];
    const li = document.createElement('li');
    if (r) {
      const name = document.createElement('span');
      name.className = 'rec-name';
      name.textContent = r.name;
      const sc = document.createElement('span');
      sc.className = 'rec-score';
      sc.textContent = r.score.toLocaleString();
      li.append(name, sc);
      li.title = `${r.lines} líneas · nivel ${r.level}` + (r.date && !isNaN(new Date(r.date)) ? ` · ${new Date(r.date).toLocaleDateString()}` : '');
      if (i === highlight) li.classList.add('highlight');
    } else {
      li.classList.add('empty');
      li.textContent = '---';
    }
    recordsList.appendChild(li);
  }
  bestComboEl.textContent = records.bestCombo;
  maxLinesEl.textContent = records.maxLines;
}

function showRecords(highlight) {
  renderRecords(highlight);
  recordsEl.classList.remove('hidden');
}

function submitName() {
  const rank = recordRank(score);
  nameForm.classList.add('hidden');
  if (rank === -1) { showRecords(-1); return; }
  records.top.splice(rank, 0, {
    name: nameInput.value.trim().slice(0, 12) || 'Anónimo',
    score, lines, level, date: new Date().toISOString(),
  });
  records.top.length = Math.min(records.top.length, MAX_RECORDS);
  saveRecords();
  showRecords(rank);
}

function showStartScreen() {
  board = createBoard();
  gameOver = true; // bloquea el teclado hasta pulsar Jugar
  paused = false;
  records = loadRecords();
  ctx.fillStyle = skin.background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawGrid();
  overlayTitle.textContent = 'TETRIS';
  overlayScore.textContent = '';
  nameForm.classList.add('hidden');
  restartBtn.textContent = 'Jugar';
  showRecords(-1);
  overlay.classList.remove('hidden');
}

function endGame() {
  gameOver = true;
  cancelAnimationFrame(animId);
  overlayTitle.textContent = 'GAME OVER';
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;
  records = loadRecords();
  records.bestCombo = Math.max(records.bestCombo, maxCombo);
  records.maxLines = Math.max(records.maxLines, lines);
  saveRecords();
  const rank = recordRank(score);
  showRecords(-1);
  if (rank !== -1) {
    nameMsg.textContent = `¡Nuevo récord! Puesto #${rank + 1}`;
    nameForm.classList.remove('hidden');
    nameInput.value = '';
  } else {
    nameForm.classList.add('hidden');
  }
  overlay.classList.remove('hidden');
  if (rank !== -1) nameInput.focus(); // el overlay debe estar visible para enfocar
}

function togglePause() {
  if (gameOver) return;
  paused = !paused;
  if (!paused) {
    closePauseMenu();
    lastTime = performance.now();
    dropAccum = 0;
    loop(lastTime);
  } else {
    cancelAnimationFrame(animId);
    startLevelSelect.value = String(startLevel);
    pauseMenu.classList.remove('hidden');
    resumeBtn.focus();
  }
}

// Oculta el menú y quita el foco para que Enter/Space no activen botones ni el juego
function closePauseMenu() {
  pauseMenu.classList.add('hidden');
  menuControls.classList.add('hidden');
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
}

function loop(ts) {
  const dt = ts - lastTime;
  lastTime = ts;
  dropAccum += dt;
  if (dropAccum >= dropInterval) {
    dropAccum = 0;
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
    } else {
      lockPiece();
    }
  }
  draw();
  animId = requestAnimationFrame(loop);
}

function init() {
  board = createBoard();
  score = 0;
  lines = 0;
  activeStartLevel = startLevel;
  level = activeStartLevel;
  paused = false;
  gameOver = false;
  combo = 0;
  maxCombo = 0;
  recordsEl.classList.add('hidden');
  nameForm.classList.add('hidden');
  restartBtn.textContent = 'Reiniciar';
  dropInterval = Math.max(100, 1000 - (level - 1) * 90);
  dropAccum = 0;
  lastTime = performance.now();
  next = randomPiece();
  spawn();
  updateHUD();
  overlay.classList.add('hidden');
  closePauseMenu();
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

document.addEventListener('keydown', e => {
  if (document.activeElement === skinSelect) {
    // Escape/Enter cierran el desplegable: devolver el foco al juego
    if (e.code === 'Escape' || e.code === 'Enter') skinSelect.blur();
    return;
  }
  // Con un campo de texto enfocado, las teclas no son controles del juego
  if (e.target instanceof HTMLInputElement) return;
  if (e.code === 'KeyP' || e.code === 'Escape') { if (!e.repeat) togglePause(); return; }
  if (paused || gameOver) return;
  switch (e.code) {
    case 'ArrowLeft':
      if (!collide(current.shape, current.x - 1, current.y)) current.x--;
      break;
    case 'ArrowRight':
      if (!collide(current.shape, current.x + 1, current.y)) current.x++;
      break;
    case 'ArrowDown':
      softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      tryRotate();
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
  }
  updateHUD();
});

restartBtn.addEventListener('click', () => {
  restartBtn.blur(); // evita que Space/Enter vuelvan a pulsar el botón
  // si había un récord pendiente de nombre, se guarda en vez de perderlo
  if (gameOver && !nameForm.classList.contains('hidden')) submitName();
  init();
});
resumeBtn.addEventListener('click', togglePause);
menuRestartBtn.addEventListener('click', init);
controlsBtn.addEventListener('click', () => menuControls.classList.toggle('hidden'));
startLevelSelect.addEventListener('change', () => {
  startLevel = parseInt(startLevelSelect.value, 10) || 1;
});

skinSelect.addEventListener('change', () => {
  applySkin(skinSelect.value);
  try { localStorage.setItem(SKIN_KEY, skinName); } catch (e) { /* ignorar */ }
  skinSelect.blur();
});

nameForm.addEventListener('submit', e => {
  e.preventDefault();
  submitName();
});

resetRecordsBtn.addEventListener('click', () => {
  if (!confirm('¿Seguro que quieres borrar todos los records?')) return;
  records = emptyRecords();
  saveRecords();
  nameForm.classList.add('hidden');
  showRecords(-1);
});

applySkin(loadSkinPref());
showStartScreen();
