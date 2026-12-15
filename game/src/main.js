// Nine Lives Museum — The Cat Burglar Moved It
// A spot-the-difference game: a masked cat burglar sneaks through the
// museum at midnight and moves the exhibits. Compare the BEFORE photo
// with the AFTER photo, click every change on either panel, and catch
// him before the night guard's timer runs out. Three halls (8, 9 and 10
// differences), hints, a 2x magnifier, streaks, stars — then a faster
// second round. All art and sound are procedural; no network, no assets.

import { PW, PH, SCENES, sceneOverlay, rr } from './scenes.js';

const W = 1280, H = 800;
const PANEL_Y = 128;
const PANEL_X = [24, 24 + PW + 24];
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// offscreen panel renders: the magnifier zooms these, markers sit on top
const panelCanvas = [document.createElement('canvas'), document.createElement('canvas')];
for (const p of panelCanvas) { p.width = PW; p.height = PH; }

const params = new URLSearchParams(location.search);
const shot = params.get('shot');           // ?shot=1..4 deterministic poses
const frozen = shot !== null;

const S = {
  scene: 0, round: 1, found: new Set(), score: 0, streak: 0, bestStreak: 0,
  timeLeft: SCENES[0].time, hintsLeft: 3, hintId: null, hintUntil: 0,
  misses: 0, banner: '', bannerKind: 'info', complete: false, stars: 0,
  bonus: 0, magnifier: false, muted: false, shakeUntil: 0, shakePanel: 0,
  mouse: { x: -99, y: -99 }, reticle: { panel: 0, x: PW / 2, y: PH / 2, on: false },
  particles: [], t: 0, lastFindAt: -9, started: false,
};
let buttons = [];

// ---- sound: tiny procedural WebAudio blips ------------------------------
let audio = null;
function beep(freq, dur, type = 'sine', vol = .16, when = 0, slide = 0) {
  if (S.muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const o = audio.createOscillator(), g = audio.createGain();
    const t0 = audio.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(g).connect(audio.destination);
    o.start(t0); o.stop(t0 + dur + .02);
  } catch { /* sound is a garnish, never a blocker */ }
}
const sfx = {
  found() { beep(660, .12, 'triangle', .2); beep(880, .14, 'triangle', .2, .07); beep(1320, .2, 'sine', .16, .14); },
  miss() { beep(160, .22, 'sawtooth', .12, 0, -70); },
  hint() { beep(1046, .16, 'sine', .14); beep(1568, .22, 'sine', .12, .1); },
  click() { beep(520, .06, 'triangle', .1); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => beep(f, .3, 'triangle', .18, i * .11)); },
  lose() { [392, 330, 262].forEach((f, i) => beep(f, .3, 'triangle', .15, i * .16)); },
};

// ---- game flow -----------------------------------------------------------
function sceneTime(i) {
  return Math.round(SCENES[i].time * (S.round === 1 ? 1 : Math.max(.45, 1 - .22 * (S.round - 1))));
}
function loadScene(i, keepScore = true) {
  S.scene = i;
  S.found = new Set();
  S.hintsLeft = 3; S.hintId = null; S.misses = 0; S.streak = 0;
  S.timeLeft = sceneTime(i);
  S.complete = false; S.stars = 0; S.bonus = 0; S.particles = [];
  if (!keepScore) S.score = 0;
  setBanner(SCENES[i].intro + (S.round > 1 ? `  (Round ${S.round} — faster!)` : ''), 'info');
}
function setBanner(msg, kind = 'info') { S.banner = msg; S.bannerKind = kind; }
function remaining() { return SCENES[S.scene].diffs.length - S.found.size; }

function burst(x, y, n = 16) {
  const cols = ['#ffd23e', '#37d6c2', '#ff5d8f', '#7fe07a', '#cfe0ff'];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * .5;
    S.particles.push({
      x, y, vx: Math.cos(a) * (60 + Math.random() * 130),
      vy: Math.sin(a) * (60 + Math.random() * 130) - 70,
      life: 1, col: cols[i % cols.length], r: 3 + Math.random() * 4,
    });
  }
}
function confettiRain() {
  const cols = ['#ffd23e', '#37d6c2', '#ff5d8f', '#7fe07a', '#ff8c42', '#cfe0ff'];
  for (let i = 0; i < 130; i++)
    S.particles.push({
      x: 60 + (i * 173) % 1160, y: 90 + (i * 97) % 420,
      vx: ((i * 37) % 60) - 30, vy: 40 + (i * 53) % 90,
      life: 1.6, col: cols[i % cols.length], r: 3.5 + (i % 4),
      spin: (i * 29) % 6,
    });
}

function checkAt(panel, x, y) {
  if (S.complete) return;
  const diffs = SCENES[S.scene].diffs;
  let best = null, bestD = 1e9;
  for (const d of diffs) {
    if (S.found.has(d.id)) continue;
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist < d.r + 10 && dist < bestD) { best = d; bestD = dist; }
  }
  if (best) {
    S.found.add(best.id);
    S.streak++; S.bestStreak = Math.max(S.bestStreak, S.streak);
    const gained = 200 + (S.streak - 1) * 25;
    S.score += gained;
    S.lastFindAt = S.t;
    if (S.hintId === best.id) S.hintId = null;
    setBanner(`Found: ${best.label}!  +${gained}`, 'found');
    sfx.found();
    burst(PANEL_X[panel] + best.x, PANEL_Y + best.y, 14);
    if (remaining() === 0) finishScene();
  } else {
    S.misses++; S.streak = 0;
    S.timeLeft = Math.max(0, S.timeLeft - 5);
    S.shakeUntil = S.t + .35; S.shakePanel = panel;
    setBanner('Not there — the guard heard that. −5 seconds!', 'miss');
    sfx.miss();
    if (S.timeLeft <= 0) timeUp();
  }
}
function finishScene() {
  S.complete = true;
  S.bonus = Math.round(S.timeLeft) * 5;
  S.score += S.bonus;
  const frac = S.timeLeft / sceneTime(S.scene);
  S.stars = frac > .45 && S.misses <= 2 ? 3 : frac > .18 ? 2 : 1;
  setBanner(`${SCENES[S.scene].name} clear! Time bonus +${S.bonus}.`, 'found');
  sfx.win();
  confettiRain();
}
function timeUp() {
  S.complete = true; S.stars = 0; S.bonus = 0;
  setBanner('Time up! The burglar slipped away… try the hall again.', 'miss');
  sfx.lose();
}
function useHint() {
  if (S.complete || S.hintsLeft <= 0) { if (!S.complete) setBanner('No hints left in this hall!', 'miss'); return; }
  const left = SCENES[S.scene].diffs.filter(d => !S.found.has(d.id));
  if (!left.length) return;
  const pick = left[Math.floor(Math.random() * left.length)];
  S.hintsLeft--; S.hintId = pick.id; S.hintUntil = S.t + 3.2;
  S.score = Math.max(0, S.score - 150);
  setBanner('Hint ring shows one change. −150', 'info');
  sfx.hint();
}
function nextScene() {
  sfx.click();
  if (S.scene < 2) loadScene(S.scene + 1);
  else { S.round++; loadScene(0); }
}

// ---- deterministic screenshot poses --------------------------------------
function applyShot(n) {
  S.t = 1.35;
  if (n === '1') {
    loadScene(0);
    S.found = new Set(['pterodactyl', 'triceratops', 'amber']);
    S.score = 1450; S.streak = 3; S.timeLeft = 132;
    setBanner("Found: the triceratops frill turned pink!  +250", 'found');
  } else if (n === '2') {
    loadScene(1);
    S.found = new Set(['death-mask', 'scarab-wings', 'chest', 'torch']);
    S.score = 2680; S.streak = 4; S.timeLeft = 141; S.hintsLeft = 2;
    S.hintId = 'anubis-ear'; S.hintUntil = 99;
    setBanner('Hint ring shows one change. −150', 'info');
  } else if (n === '3') {
    loadScene(2);
    S.found = new Set(['rocket-fins', 'earth', 'alien']);
    S.score = 3920; S.streak = 3; S.timeLeft = 168;
    S.magnifier = true;
    S.mouse = { x: PANEL_X[0] + 252, y: PANEL_Y + 258 };
    setBanner('Found: Earth became a red planet!  +250', 'found');
  } else if (n === '4') {
    loadScene(0);
    S.found = new Set(SCENES[0].diffs.map(d => d.id));
    S.score = 2410; S.streak = 8; S.timeLeft = 96;
    S.complete = true; S.stars = 3; S.bonus = 480;
    setBanner('Dinosaur Hall clear! Time bonus +480.', 'found');
    confettiRain();
  }
}
if (frozen) applyShot(shot); else loadScene(0, false);

// ---- drawing -------------------------------------------------------------
function text(s, x, y, size, col, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS","Segoe UI",system-ui,sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = col; ctx.fillText(s, x, y);
}
function pill(x, y, w, h, fill, stroke) {
  ctx.fillStyle = fill; rr(ctx, x, y, w, h, h / 2); ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2.5; rr(ctx, x, y, w, h, h / 2); ctx.stroke(); }
}
function button(id, x, y, w, h, label, active = false, accent = '#f2b63c') {
  buttons.push({ id, x, y, w, h });
  const hover = S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + h;
  ctx.fillStyle = active ? accent : hover ? '#3a2f6e' : '#2a2160';
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = active ? '#ffe9a8' : '#6a5acd'; ctx.lineWidth = 2.5;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, 19, active ? '#2a1a08' : '#e8e4ff');
}

function drawPanel(panel) {
  const off = panelCanvas[panel], octx = off.getContext('2d');
  octx.clearRect(0, 0, PW, PH);
  SCENES[S.scene].draw(octx, panel === 1, S.t);
  sceneOverlay(octx, S.scene, panel === 1);

  let dx = PANEL_X[panel];
  if (S.t < S.shakeUntil && S.shakePanel === panel)
    dx += Math.sin(S.t * 90) * 5;
  ctx.save();
  rr(ctx, dx, PANEL_Y, PW, PH, 14); ctx.clip();
  ctx.drawImage(off, dx, PANEL_Y);
  ctx.restore();
  ctx.strokeStyle = '#c98f3d'; ctx.lineWidth = 4;
  rr(ctx, dx, PANEL_Y, PW, PH, 14); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,233,168,.5)'; ctx.lineWidth = 1.5;
  rr(ctx, dx + 5, PANEL_Y + 5, PW - 10, PH - 10, 10); ctx.stroke();

  // BEFORE / AFTER chip
  const label = panel === 0 ? 'BEFORE' : 'AFTER THE BURGLAR';
  ctx.font = '800 16px "Trebuchet MS",sans-serif';
  const tw = ctx.measureText(label).width + 30;
  pill(dx + 12, PANEL_Y + 12, tw, 30, panel === 0 ? 'rgba(20,32,46,.88)' : 'rgba(142,47,60,.92)', '#f2b63c');
  text(label, dx + 12 + tw / 2, PANEL_Y + 28, 16, '#ffe9a8');

  // found markers: glowing double rings on BOTH panels
  const pulse = 1 + Math.sin(S.t * 5) * .05;
  for (const d of SCENES[S.scene].diffs) {
    if (!S.found.has(d.id)) continue;
    const x = dx + d.x, y = PANEL_Y + d.y, r = Math.min(d.r, 44) * pulse;
    ctx.beginPath(); ctx.arc(x, y, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(20,32,46,.75)'; ctx.lineWidth = 9; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r - 3, 0, Math.PI * 2);
    ctx.strokeStyle = '#37d67a'; ctx.lineWidth = 3.5; ctx.stroke();
    // tick badge
    ctx.beginPath(); ctx.arc(x + r * .72, y - r * .72, 13, 0, Math.PI * 2);
    ctx.fillStyle = '#37d67a'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + r * .72 - 6, y - r * .72);
    ctx.lineTo(x + r * .72 - 1.5, y - r * .72 + 5);
    ctx.lineTo(x + r * .72 + 7, y - r * .72 - 5);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.stroke();
  }
  // hint ring
  if (S.hintId && S.t < S.hintUntil) {
    const d = SCENES[S.scene].diffs.find(v => v.id === S.hintId);
    if (d && !S.found.has(d.id)) {
      const x = dx + d.x, y = PANEL_Y + d.y;
      const r = d.r + 14 + Math.sin(S.t * 6) * 5;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.setLineDash([12, 9]); ctx.lineDashOffset = -S.t * 40;
      ctx.strokeStyle = '#37d6c2'; ctx.lineWidth = 6; ctx.stroke();
      ctx.setLineDash([]);
      text('HINT', x, y - r - 14, 17, '#37d6c2');
    }
  }
  // keyboard reticle
  if (S.reticle.on && S.reticle.panel === panel && !S.complete) {
    const x = dx + S.reticle.x, y = PANEL_Y + S.reticle.y;
    ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.strokeStyle = '#ff5d8f'; ctx.lineWidth = 1.8; ctx.stroke();
    for (const [a, b, e, f] of [[-38, 0, -16, 0], [16, 0, 38, 0], [0, -38, 0, -16], [0, 16, 0, 38]]) {
      ctx.beginPath(); ctx.moveTo(x + a, y + b); ctx.lineTo(x + e, y + f);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.stroke();
    }
  }
}

function drawMagnifier() {
  if (!S.magnifier) return;
  const { x, y } = S.mouse;
  const panel = x < PANEL_X[1] ? 0 : 1;
  const px = x - PANEL_X[panel], py = y - PANEL_Y;
  if (px < 0 || px > PW || py < 0 || py > PH) return;
  const R = 104, zoom = 2;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#120e33'; ctx.fillRect(x - R, y - R, R * 2, R * 2);
  ctx.drawImage(panelCanvas[panel],
    px - R / zoom, py - R / zoom, (R * 2) / zoom, (R * 2) / zoom,
    x - R, y - R, R * 2, R * 2);
  // markers inside the lens, magnified too
  for (const d of SCENES[S.scene].diffs) {
    if (!S.found.has(d.id)) continue;
    const mx = x + (d.x - px) * zoom, my = y + (d.y - py) * zoom;
    ctx.beginPath(); ctx.arc(mx, my, Math.min(d.r, 44) * zoom, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 6; ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.strokeStyle = '#f2b63c'; ctx.lineWidth = 7; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, R - 6, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 2; ctx.stroke();
  const hx = x + R * .72, hy = y + R * .72;
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 44, hy + 44);
  ctx.strokeStyle = '#8a6a33'; ctx.lineWidth = 17; ctx.lineCap = 'round'; ctx.stroke();
  pill(x - 34, y - R - 34, 68, 30, '#f2b63c');
  text('2× LENS', x, y - R - 18, 16, '#2a1a08');
}

function drawHUD() {
  // title block
  text('NINE LIVES MUSEUM', 26, 34, 35, '#ffe9a8', 'left');
  text('The Cat Burglar Moved It — spot every change!', 27, 64, 17, '#b9b3e8', 'left', 700);
  // scene tabs
  SCENES.forEach((sc, i) => {
    const x = 26 + i * 168;
    button('scene' + i, x, 80, 158, 38, `${i + 1} · ${sc.short}`, i === S.scene);
  });
  // giant remaining counter, centre
  const left = remaining();
  pill(left === 0 ? 516 : 540, 12, left === 0 ? 248 : 200, 66, left === 0 ? '#1f7a4d' : '#8e2f3c', '#ffd23e');
  text(left === 0 ? 'ALL FOUND!' : `${left} LEFT`, 640, 46, left === 0 ? 36 : 44, '#ffffff');
  // pips
  const diffs = SCENES[S.scene].diffs;
  const pipW = 26, totalW = diffs.length * pipW;
  diffs.forEach((d, i) => {
    const x = 640 - totalW / 2 + i * pipW + 10, y = 98;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = S.found.has(d.id) ? '#37d67a' : '#3a2f6e'; ctx.fill();
    ctx.strokeStyle = S.found.has(d.id) ? '#b8ffd2' : '#6a5acd'; ctx.lineWidth = 2; ctx.stroke();
    if (S.found.has(d.id)) text('✓', x, y + 1, 12, '#0d2b1a');
  });
  // score / streak / timer, right
  text(`SCORE ${S.score.toLocaleString('en-US')}`, 1254, 30, 27, '#ffffff', 'right');
  text(`STREAK ×${S.streak}${S.round > 1 ? `   ·   ROUND ${S.round}` : ''}`, 1254, 58, 18, '#ffd23e', 'right');
  const frac = Math.max(0, S.timeLeft / sceneTime(S.scene));
  pill(964, 76, 290, 26, '#241a4d', '#6a5acd');
  const tw = 282 * frac;
  if (tw > 8) {
    ctx.fillStyle = frac < .22 ? '#e33e5a' : frac < .45 ? '#ffb340' : '#37d6c2';
    rr(ctx, 968, 80, tw, 18, 9); ctx.fill();
  }
  const secs = Math.ceil(S.timeLeft);
  text(`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, 1109, 90, 19, '#ffffff');
}

function drawBottom() {
  const cols = { info: '#2a2160', found: '#1f7a4d', miss: '#8e2f3c' };
  pill(24, 616, 800, 56, cols[S.bannerKind], S.bannerKind === 'found' ? '#37d67a' : '#6a5acd');
  text(S.banner, 424, 645, S.banner.length > 52 ? 21 : 24, '#ffffff');
  button('hint', 840, 616, 128, 56, `HINT ×${S.hintsLeft}`, false, '#37d6c2');
  button('mag', 978, 616, 128, 56, 'MAGNIFY', S.magnifier, '#37d6c2');
  button('sound', 1116, 616, 140, 56, S.muted ? 'SOUND OFF' : 'SOUND ON', false);
  text('Click either photo · H hint · M magnifier · Arrows + Enter aim · Tab switch photo · 1/2/3 hall · R restart · N next hall',
    640, 700, 17, '#8f88c4', 'center', 700);
  text('Find all the changes before the guard arrives. A wrong click costs 5 seconds.',
    640, 728, 16, '#6f68a8', 'center', 600);
}

function drawComplete() {
  if (!S.complete) return;
  // card floats over the centre seam; both photos stay visible
  const x = 440, y = 218, w = 400, h = 300;
  ctx.fillStyle = 'rgba(10,8,32,.34)'; ctx.fillRect(0, PANEL_Y, W, PH);
  ctx.fillStyle = '#241a4d'; rr(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 4; rr(ctx, x, y, w, h, 22); ctx.stroke();
  const won = S.stars > 0;
  text(won ? 'HALL CLEAR!' : 'TIME UP!', 640, y + 48, 42, won ? '#ffe9a8' : '#ff8fab');
  text(SCENES[S.scene].name, 640, y + 88, 22, '#b9b3e8');
  for (let i = 0; i < 3; i++) {
    const sx = 640 + (i - 1) * 76, sy = y + 142;
    ctx.save(); ctx.translate(sx, sy);
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 17 : 38;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = i < S.stars ? '#ffd23e' : '#3a2f6e'; ctx.fill();
    ctx.strokeStyle = i < S.stars ? '#fff3c4' : '#6a5acd'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
  text(won ? `Time bonus +${S.bonus}   ·   Score ${S.score.toLocaleString('en-US')}`
           : `${remaining()} change${remaining() === 1 ? '' : 's'} still hidden`,
    640, y + 202, 20, '#ffffff');
  if (won) button('next', 520, y + 228, 240, 54,
    S.scene < 2 ? 'NEXT HALL →' : `ROUND ${S.round + 1} →`, true);
  else button('retry', 520, y + 228, 240, 54, 'TRY AGAIN', true);
}

function draw() {
  buttons = [];
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1d1650'); g.addColorStop(1, '#0b0a1e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // faint paw prints wandering across the backdrop
  ctx.fillStyle = 'rgba(255,233,168,.07)';
  for (let i = 0; i < 9; i++) {
    const x = 70 + i * 145, y = 762 - (i % 2) * 26;
    ctx.beginPath(); ctx.ellipse(x, y, 13, 10, .4, 0, Math.PI * 2); ctx.fill();
    for (const d of [-13, -4, 5, 13]) {
      ctx.beginPath(); ctx.arc(x + d, y - 14, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  drawHUD();
  drawPanel(0);
  drawPanel(1);
  drawMagnifier();
  drawBottom();
  drawComplete();
  // particles
  for (const p of S.particles) {
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.translate(p.x, p.y); ctx.rotate((p.spin || 0) + S.t * 3);
    ctx.fillStyle = p.col; ctx.fillRect(-p.r, -p.r * .6, p.r * 2, p.r * 1.2);
    ctx.restore();
  }
}

// ---- input ----------------------------------------------------------------
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener('pointermove', e => { S.mouse = toGame(e); });
canvas.addEventListener('pointerdown', e => {
  const { x, y } = toGame(e);
  S.mouse = { x, y };
  for (const b of [...buttons].reverse()) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      if (b.id.startsWith('scene')) { sfx.click(); loadScene(Number(b.id.slice(5))); }
      else if (b.id === 'hint') useHint();
      else if (b.id === 'mag') { S.magnifier = !S.magnifier; sfx.click(); }
      else if (b.id === 'sound') { S.muted = !S.muted; if (!S.muted) sfx.click(); }
      else if (b.id === 'next') nextScene();
      else if (b.id === 'retry') { sfx.click(); loadScene(S.scene); }
      return;
    }
  }
  for (let panel = 0; panel < 2; panel++) {
    const px = x - PANEL_X[panel], py = y - PANEL_Y;
    if (px >= 0 && px <= PW && py >= 0 && py <= PH) { checkAt(panel, px, py); return; }
  }
});
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab', ' '].includes(k)) e.preventDefault();
  const step = e.shiftKey ? 42 : 18;
  if (k.startsWith('arrow')) {
    S.reticle.on = true;
    if (k === 'arrowleft') S.reticle.x -= step;
    if (k === 'arrowright') S.reticle.x += step;
    if (k === 'arrowup') S.reticle.y -= step;
    if (k === 'arrowdown') S.reticle.y += step;
    S.reticle.x = Math.max(8, Math.min(PW - 8, S.reticle.x));
    S.reticle.y = Math.max(8, Math.min(PH - 8, S.reticle.y));
  } else if (k === 'tab') { S.reticle.on = true; S.reticle.panel = 1 - S.reticle.panel; }
  else if (k === 'enter' || k === ' ') {
    if (S.complete) { S.stars > 0 ? nextScene() : loadScene(S.scene); }
    else { S.reticle.on = true; checkAt(S.reticle.panel, S.reticle.x, S.reticle.y); }
  }
  else if (k === 'h') useHint();
  else if (k === 'm') { S.magnifier = !S.magnifier; sfx.click(); }
  else if (k === 'r') { sfx.click(); loadScene(S.scene); }
  else if (k === 'n') nextScene();
  else if (k === '1' || k === '2' || k === '3') { sfx.click(); loadScene(Number(k) - 1); }
});

// ---- main loop --------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000);
  last = now;
  if (!frozen) {
    S.t += dt;
    if (!S.complete) {
      S.timeLeft -= dt;
      if (S.timeLeft <= 0) { S.timeLeft = 0; timeUp(); }
    }
    for (const p of S.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt * .8;
    }
    S.particles = S.particles.filter(p => p.life > 0 && p.y < H + 30);
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// small handle for automated checks (diff table + click logic)
window.__museum = { state: S, scenes: SCENES, checkAt, loadScene, remaining };
