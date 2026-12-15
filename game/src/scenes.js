// Nine Lives Museum — procedural exhibit art.
// Every panel is drawn from code on a 604x470 stage. draw(ctx, altered, t)
// paints the museum's original exhibit photo (altered=false) or the same
// photo after the cat burglar moved things (altered=true). The two panels
// share one clock `t`, so blinking eyes, swaying spotlights and twinkling
// stars move identically and can never hide a difference. Each difference
// in a scene's `diffs` list names the exact spot a conditional branch in
// that scene's painter changes — big colour swaps, vanished objects and
// changed expressions, never two-pixel nudges.

export const PW = 604;
export const PH = 470;

// ---- tiny drawing vocabulary -------------------------------------------
export function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function circ(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function ell(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function poly(c, pts, fill) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x1, y1, x2, y2, w, col) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.stroke();
}
function curve(c, pts, w, col) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i + 1 < pts.length; i += 2)
    c.quadraticCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
  c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.stroke();
}
function txt(c, s, x, y, size, col, align = 'center', weight = 800) {
  c.font = `${weight} ${size}px "Trebuchet MS","Segoe UI",system-ui,sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle';
  c.fillStyle = col; c.fillText(s, x, y);
}
function grad(c, x, y, w, h, stops) {
  const g = c.createLinearGradient(x, y, x, y + h);
  for (const [o, col] of stops) g.addColorStop(o, col);
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function plaque(c, x, y, w, label, sub) {
  c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, x - w / 2 + 3, y - 13 + 4, w, 30, 6); c.fill();
  c.fillStyle = '#f7ead0'; rr(c, x - w / 2, y - 13, w, 30, 6); c.fill();
  c.strokeStyle = '#b98a3e'; c.lineWidth = 2; rr(c, x - w / 2, y - 13, w, 30, 6); c.stroke();
  txt(c, label, x, y - 4, 12, '#5a3d14');
  if (sub) txt(c, sub, x, y + 9, 9, '#97742f', 'center', 700);
}
function spotlight(c, x, sway, col) {
  const tx = x + sway;
  const g = c.createLinearGradient(x, 0, tx, 400);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,220,150,0)');
  c.fillStyle = g;
  poly(c, [[x - 13, 0], [x + 13, 0], [tx + 105, 405], [tx - 105, 405]], null);
  c.fill();
  c.fillStyle = '#1c1c26'; rr(c, x - 17, -4, 34, 22, 6); c.fill();
  circ(c, x, 15, 8, '#ffe9a8');
}
function sparkle(c, x, y, r, col, a = 1) {
  c.save(); c.globalAlpha = a; c.fillStyle = col;
  poly(c, [[x, y - r], [x + r * .28, y - r * .28], [x + r, y], [x + r * .28, y + r * .28],
           [x, y + r], [x - r * .28, y + r * .28], [x - r, y], [x - r * .28, y - r * .28]], col);
  c.restore();
}
function gem(c, x, y, r, col) {
  poly(c, [[x, y - r], [x + r * .8, y - r * .2], [x, y + r], [x - r * .8, y - r * .2]], col);
  poly(c, [[x, y - r], [x + r * .8, y - r * .2], [x - r * .8, y - r * .2]], 'rgba(255,255,255,.45)');
}

// ---- the burglar --------------------------------------------------------
// One cat, three disguises. Big head, domino mask, striped tail, loot sack
// over the shoulder — readable at thumbnail size, which is the whole point.
function catBurglar(c, x, y, s, t, opts = {}) {
  const mask = opts.mask || '#191924';
  const blink = (t % 3.4) > 3.24;
  c.save(); c.translate(x, y); c.scale(s, s);
  // tail, curling up behind with burglar stripes
  curve(c, [[26, 58], [78, 52], [72, -6], [88, -34]], 17, '#5b6b82');
  curve(c, [[64, 34], [74, 30], [73, 16]], 17, '#39465c');
  curve(c, [[74, -12], [82, -20], [88, -34]], 17, '#39465c');
  // loot sack over the shoulder
  ell(c, 52, 26, 34, 40, '#c9a15e', .25);
  ell(c, 44, 2, 20, 15, '#dcb877', .25);
  curve(c, [[30, -8], [46, 2], [62, -6]], 6, '#8a6a33');
  gem(c, 40, -16, 10, '#37d6c2'); gem(c, 60, -12, 8, '#ff5d8f'); gem(c, 51, -24, 7, '#ffd23e');
  txt(c, '$', 52, 34, 34, '#8a6a33');
  // body in a charcoal catsuit
  ell(c, 0, 52, 40, 48, '#2b2f3d');
  ell(c, 0, 66, 24, 30, '#454d63');
  // arm gripping the sack, paw with pink pads
  curve(c, [[24, 30], [48, 8], [44, -8]], 16, '#2b2f3d');
  circ(c, 43, -10, 12, '#5b6b82');
  circ(c, 43, -8, 4.5, '#ff9db4'); circ(c, 36, -15, 3, '#ff9db4'); circ(c, 50, -15, 3, '#ff9db4');
  // sneaking front paw
  curve(c, [[-28, 34], [-52, 52], [-58, 74]], 15, '#2b2f3d');
  circ(c, -58, 78, 11, '#5b6b82');
  // ears
  poly(c, [[-40, -52], [-46, -92], [-10, -68]], '#5b6b82');
  poly(c, [[40, -52], [46, -92], [10, -68]], '#5b6b82');
  poly(c, [[-36, -60], [-39, -82], [-18, -66]], '#ff9db4');
  poly(c, [[36, -60], [39, -82], [18, -66]], '#ff9db4');
  // head
  circ(c, 0, -34, 46, '#71839e');
  ell(c, 0, -12, 26, 18, '#aebdd2');
  // forehead stripes
  line(c, -14, -76, -12, -62, 5, '#39465c');
  line(c, 0, -79, 0, -64, 5, '#39465c');
  line(c, 14, -76, 12, -62, 5, '#39465c');
  if (opts.headdress) {
    // pharaoh nemes: striped gold-and-blue wings over the ears
    poly(c, [[-48, -78], [48, -78], [58, -6], [30, -6], [30, -52], [-30, -52], [-30, -6], [-58, -6]], '#2456a6');
    for (let i = -3; i <= 3; i++) line(c, i * 14, -78, i * 16, -8, 6, '#f2b63c');
    circ(c, 0, -70, 10, '#f2b63c'); gem(c, 0, -70, 7, '#e33e5a');
  }
  // domino mask with eye holes
  c.fillStyle = mask; rr(c, -46, -56, 92, 30, 15); c.fill();
  line(c, -46, -44, -60, -38, 5, mask); line(c, 46, -44, 60, -38, 5, mask);
  if (blink) {
    line(c, -27, -41, -11, -41, 4, '#ffe9a8');
    line(c, 11, -41, 27, -41, 4, '#ffe9a8');
  } else {
    ell(c, -19, -41, 9, 10, '#fff'); ell(c, 19, -41, 9, 10, '#fff');
    circ(c, -16, -40, 4.6, '#14202e'); circ(c, 22, -40, 4.6, '#14202e');
    circ(c, -14.5, -42, 1.6, '#fff'); circ(c, 23.5, -42, 1.6, '#fff');
  }
  // nose, smug grin, one fang, whiskers
  poly(c, [[-6, -20], [6, -20], [0, -13]], '#ff7d9c');
  curve(c, [[-16, -8], [-4, 0], [8, -6], [18, -12]], 3.5, '#22304a');
  poly(c, [[10, -7], [16, -8], [13, 2]], '#ffffff');
  for (const d of [-1, 1]) {
    line(c, d * 24, -18, d * 52, -24, 2.4, 'rgba(255,255,255,.85)');
    line(c, d * 24, -12, d * 52, -10, 2.4, 'rgba(255,255,255,.85)');
  }
  if (opts.helmet) {
    // glass bubble helmet + antenna
    line(c, 30, -78, 52, -112, 5, '#cfd8ea');
    circ(c, 55, -116, 9, opts.antenna || '#ff5d5d');
    c.beginPath(); c.arc(0, -36, 62, 0, Math.PI * 2);
    c.fillStyle = 'rgba(170,220,255,.16)'; c.fill();
    c.lineWidth = 5; c.strokeStyle = 'rgba(210,235,255,.9)'; c.stroke();
    curve(c, [[-40, -74], [-52, -50], [-48, -26]], 6, 'rgba(255,255,255,.75)');
  }
  c.restore();
}

// a small museum visitor with a magnifying glass (foreground life)
function kidExplorer(c, x, y, s, hatCol) {
  c.save(); c.translate(x, y); c.scale(s, s);
  ell(c, 0, 46, 24, 30, '#ff7847');               // jacket
  ell(c, 0, 52, 13, 20, '#ffd23e');               // shirt
  circ(c, 0, 2, 24, '#f2b183');                   // head
  ell(c, 0, -12, 25, 13, '#4a2c17');              // hair
  ell(c, 0, -20, 30, 9, hatCol);                  // explorer hat brim
  ell(c, 0, -26, 19, 12, hatCol);
  circ(c, -8, 2, 3, '#22304a'); circ(c, 8, 2, 3, '#22304a');
  curve(c, [[-7, 11], [0, 16], [8, 11]], 3, '#8a4b2a');
  circ(c, -15, 9, 5, 'rgba(255,120,120,.55)'); circ(c, 15, 9, 5, 'rgba(255,120,120,.55)');
  curve(c, [[20, 34], [40, 22], [48, 6]], 12, '#ff7847');   // raised arm
  circ(c, 50, -6, 17, 'rgba(190,230,255,.35)');             // magnifier
  c.beginPath(); c.arc(50, -6, 17, 0, Math.PI * 2);
  c.lineWidth = 5; c.strokeStyle = '#8a6a33'; c.stroke();
  line(c, 40, 8, 30, 22, 6, '#8a6a33');
  curve(c, [[-20, 38], [-34, 54], [-30, 72]], 11, '#ff7847');
  c.restore();
}

// =======================================================================
// SCENE 1 — DINOSAUR HALL (amber on deep teal, midnight)
// =======================================================================
function drawDino(c, alt, t) {
  grad(c, 0, 0, PW, PH, [[0, '#0a2e38'], [.62, '#0f4542'], [1, '#123f36']]);
  // arched night windows with a moon
  for (const wx of [78, 302, 526]) {
    c.fillStyle = '#08222e'; rr(c, wx - 52, 34, 104, 168, 48); c.fill();
    c.strokeStyle = '#c98f3d'; c.lineWidth = 5; rr(c, wx - 52, 34, 104, 168, 48); c.stroke();
    line(c, wx, 38, wx, 198, 4, '#c98f3d'); line(c, wx - 50, 118, wx + 50, 118, 4, '#c98f3d');
    for (let i = 0; i < 7; i++)
      sparkle(c, wx - 36 + (i * 29) % 74, 58 + (i * 41) % 120, 4,
        '#cfe8ff', .45 + .4 * Math.sin(t * 2 + i * 1.7));
  }
  circ(c, 548, 72, 17, '#f7ead0'); circ(c, 540, 66, 14, '#08222e');
  // banner
  c.fillStyle = '#8e2f3c'; rr(c, 258, 8, 252, 44, 8); c.fill();
  c.strokeStyle = '#f2b63c'; c.lineWidth = 3; rr(c, 258, 8, 252, 44, 8); c.stroke();
  txt(c, 'DINOSAUR HALL', 384, 31, 24, '#ffe9a8');
  sparkle(c, 278, 30, 8, '#ffd23e'); sparkle(c, 490, 30, 8, '#ffd23e');
  // swaying spotlights (identical in both panels)
  spotlight(c, 120, Math.sin(t * .9) * 26, 'rgba(255,205,120,.30)');
  spotlight(c, 484, Math.sin(t * .9 + 2) * 26, 'rgba(255,205,120,.30)');
  // floor: chequered marble in perspective
  poly(c, [[0, 392], [PW, 392], [PW, PH], [0, PH]], '#0d3833');
  for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++)
    if ((i + j) % 2 === 0) {
      const x = i * 76 - j * 14;
      poly(c, [[x, 392 + j * 39], [x + 76, 392 + j * 39], [x + 90, 431 + j * 39], [x - 14, 431 + j * 39]], '#155048');
    }
  line(c, 0, 392, PW, 392, 4, '#c98f3d');

  // volcano diorama, back right
  poly(c, [[428, 392], [492, 258], [556, 392]], '#77617f');
  poly(c, [[492, 258], [556, 392], [506, 392]], '#4a3a52');
  ell(c, 492, 262, 26, 10, '#3a2c40');
  if (!alt) { // lava rivers — the burglar swapped in a smoke machine
    curve(c, [[484, 268], [474, 312], [462, 356]], 13, '#ff6b35');
    curve(c, [[502, 268], [516, 316], [528, 360]], 12, '#ffa62b');
    ell(c, 492, 260, 20, 7, '#ffb340');
  } else {
    for (let i = 0; i < 4; i++)
      circ(c, 482 + i * 9, 238 - i * 17 + Math.sin(t * 2 + i) * 3, 13 + i * 4, 'rgba(220,225,235,.75)');
  }
  plaque(c, 492, 410, 118, 'VOLCANO', 'erupts hourly');

  // hanging pterodactyl, top left
  line(c, 108, 0, 108, 66, 2.5, 'rgba(240,230,200,.7)');
  const wing = alt ? '#ff8c42' : '#9b5de5';
  poly(c, [[108, 84], [34, 52], [58, 96], [92, 104]], wing);
  poly(c, [[108, 84], [182, 52], [158, 96], [124, 104]], wing);
  ell(c, 108, 92, 17, 26, '#6a4a9e');
  circ(c, 108, 66, 13, '#8a68c4');
  poly(c, [[116, 62], [150, 70], [117, 74]], '#ffb340');
  poly(c, [[100, 56], [88, 36], [108, 50]], '#ff5d8f');
  circ(c, 112, 64, 3.4, '#14202e');

  // ---- T-REX skeleton, the star of the hall ----
  const bone = '#f3e5c3', shade = '#d9c08f';
  // tail vertebrae tapering to the left
  for (let i = 0; i < 7; i++)
    circ(c, 196 - i * 24, 196 + i * 9, 15 - i * 1.7, i % 2 ? shade : bone);
  // spine + ribs
  curve(c, [[196, 192], [290, 148], [392, 140]], 21, bone);
  for (let i = 0; i < 6; i++) {
    const x = 238 + i * 27, drop = 66 - Math.abs(i - 2.5) * 7;
    curve(c, [[x, 160], [x - 10, 160 + drop * .62], [x + 6, 160 + drop]], 11, i % 2 ? shade : bone);
  }
  curve(c, [[240, 226], [310, 240], [382, 214]], 9, shade); // sternum
  ell(c, 222, 222, 34, 26, bone, .4);            // hip
  // legs with three-toed feet on the plinth
  for (const [hx, kx, fx] of [[238, 262, 252], [300, 316, 330]]) {
    line(c, hx, 232, kx, 292, 15, bone);
    line(c, kx, 292, fx, 352, 12, shade);
    for (const d of [-16, 0, 16]) line(c, fx, 356, fx + d, 372, 7, bone);
    circ(c, kx, 292, 10, bone);
  }
  // tiny arms (the joke every visitor makes)
  curve(c, [[386, 196], [404, 222], [396, 240]], 8, bone);
  line(c, 396, 240, 388, 252, 5, bone); line(c, 396, 240, 404, 250, 5, bone);
  // neck + huge skull
  curve(c, [[392, 142], [428, 128], [452, 116]], 20, bone);
  poly(c, [[438, 78], [512, 84], [540, 112], [528, 140], [462, 148], [436, 122]], bone);
  ell(c, 478, 104, 15, 17, '#0f4542');           // eye socket
  ell(c, 522, 104, 7, 9, '#0f4542');             // nostril
  poly(c, [[452, 146], [528, 140], [520, 166], [466, 168]], shade); // jaw
  for (let i = 0; i < 6; i++) {                  // teeth
    const x = 466 + i * 12;
    if (i === 3 && !alt) poly(c, [[x, 144], [x + 9, 144], [x + 4, 162]], '#ffd23e'); // the gold tooth
    else poly(c, [[x, 144], [x + 9, 144], [x + 4, 158]], '#fff8e6');
  }
  // support poles + plinth
  line(c, 300, 210, 300, 378, 6, '#7d8a94'); line(c, 452, 150, 452, 378, 6, '#7d8a94');
  c.fillStyle = '#7a4a2b'; rr(c, 168, 376, 316, 20, 5); c.fill();
  c.fillStyle = '#96603a'; rr(c, 168, 376, 316, 7, 3); c.fill();
  plaque(c, 436, 446, 116, 'T. REX', '');

  // triceratops, front left
  const frill = alt ? '#ff5d8f' : '#2ec4b6';
  ell(c, 118, 348, 62, 34, '#7fb069');
  ell(c, 118, 336, 52, 26, '#93c47d');
  for (const lx of [76, 104, 140, 164]) { rr2(c, lx - 9, 366, 18, 30, 7, '#6a9957'); }
  circ(c, 176, 322, 34, frill);                  // frill
  circ(c, 176, 322, 25, alt ? '#ff8fab' : '#57d9c9');
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    circ(c, 176 + Math.cos(a) * 29, 322 + Math.sin(a) * 29, 5, '#f7ead0');
  }
  ell(c, 196, 334, 24, 19, '#7fb069');           // head
  poly(c, [[206, 318], [214, 292], [220, 320]], '#f7ead0');   // nose horn
  poly(c, [[188, 312], [184, 292], [196, 308]], '#f7ead0');
  circ(c, 196, 330, 4, '#14202e');
  curve(c, [[58, 340], [30, 352], [22, 376]], 11, '#6a9957');
  plaque(c, 156, 446, 132, 'TRICERATOPS', '');

  // fossil egg nest, bottom centre
  ell(c, 330, 448, 74, 20, '#8a6a44');
  ell(c, 330, 440, 66, 17, '#a37f52');
  for (const [ex, ey] of [[292, 432], [330, 426], [366, 433]]) {
    ell(c, ex, ey, 17, 21, '#f0e2c4');
    circ(c, ex - 5, ey - 6, 4, '#cbb27f'); circ(c, ex + 6, ey + 4, 3.4, '#cbb27f');
  }
  if (!alt) { // a baby dino hatched in the middle egg
    circ(c, 330, 404, 13, '#7fb069');
    ell(c, 330, 416, 11, 9, '#93c47d');
    circ(c, 325, 402, 2.8, '#14202e'); circ(c, 336, 402, 2.8, '#14202e');
    poly(c, [[322, 392], [330, 382], [338, 392]], '#ff8c42');
    poly(c, [[314, 424], [346, 424], [330, 436]], '#fff8e6');
  }
  plaque(c, 330, 446, 110, 'FOSSIL NEST', '');

  // amber crystal cluster, far left foreground
  const cry = alt ? '#37d67a' : '#ffb340';
  for (const [cx, ch, tilt] of [[40, 58, -.2], [62, 84, .05], [84, 50, .25]]) {
    c.save(); c.translate(cx, 458); c.rotate(tilt);
    poly(c, [[-11, 0], [0, -ch], [11, 0]], cry);
    poly(c, [[0, -ch], [11, 0], [0, 0]], 'rgba(255,255,255,.35)');
    c.restore();
  }
  sparkle(c, 62, 388, 9, '#fff3c4', .7 + .3 * Math.sin(t * 3));
  

  // the burglar, peeking from behind a pedestal with the loot
  c.fillStyle = '#5d4a63'; rr(c, 244, 330, 64, 66, 6); c.fill();
  c.fillStyle = '#77617f'; rr(c, 238, 320, 76, 14, 5); c.fill();
  catBurglar(c, 276, 262, .95, t, { mask: alt ? '#c22e4a' : '#191924' });
  plaque(c, 276, 410, 104, 'GIFT SHOP', 'no refunds');

  // kid explorer foreground right
  kidExplorer(c, 556, 378, .98, alt ? '#2e7fd6' : '#e33e5a');
}
function rr2(c, x, y, w, h, r, fill) { c.fillStyle = fill; rr(c, x, y, w, h, r); c.fill(); }

const DINO_DIFFS = [
  { id: 'pterodactyl', x: 108, y: 84, r: 52, label: 'the pterodactyl turned orange' },
  { id: 'gold-tooth', x: 506, y: 152, r: 34, label: "the T-rex's gold tooth is gone" },
  { id: 'volcano', x: 492, y: 300, r: 48, label: 'the volcano stopped erupting' },
  { id: 'triceratops', x: 176, y: 322, r: 46, label: "the triceratops frill turned pink" },
  { id: 'baby-dino', x: 330, y: 412, r: 40, label: 'the baby dinosaur vanished' },
  { id: 'amber', x: 62, y: 420, r: 44, label: 'the amber crystals turned green' },
  { id: 'cat-mask', x: 276, y: 224, r: 46, label: "the burglar's mask turned red" },
  { id: 'kid-hat', x: 556, y: 346, r: 42, label: "the explorer's hat turned blue" },
];

// =======================================================================
// SCENE 2 — MUMMY VAULT (gold and turquoise, torchlit)
// =======================================================================
function hieroglyphs(c, x, y, alt) {
  // a column of carved symbols; one of them is a difference
  c.fillStyle = '#4a2f16'; rr(c, x - 24, y - 8, 48, 252, 8); c.fill();
  c.strokeStyle = '#c98f3d'; c.lineWidth = 3; rr(c, x - 24, y - 8, 48, 252, 8); c.stroke();
  const gold = '#f2b63c';
  circ(c, x, y + 22, 11, 'none'); c.strokeStyle = gold; c.lineWidth = 4;
  c.beginPath(); c.arc(x, y + 22, 11, 0, Math.PI * 2); c.stroke();
  circ(c, x, y + 22, 4, gold);
  // the Eye — open in the original, winked shut after the burglar passed
  if (!alt) {
    ell(c, x, y + 66, 16, 9, '#f7ead0');
    circ(c, x, y + 66, 6, '#2456a6'); circ(c, x, y + 66, 2.6, '#14202e');
    curve(c, [[x - 16, y + 58], [x, y + 50], [x + 16, y + 58]], 4, gold);
  } else {
    curve(c, [[x - 16, y + 62], [x, y + 74], [x + 16, y + 62]], 5, gold);
    for (const d of [-10, 0, 10]) line(c, x + d, y + 70, x + d, y + 80, 3.5, gold);
  }
  // ankh
  c.beginPath(); c.ellipse(x, y + 104, 8, 12, 0, 0, Math.PI * 2);
  c.strokeStyle = gold; c.lineWidth = 4.5; c.stroke();
  line(c, x, y + 116, x, y + 142, 5, gold);
  line(c, x - 11, y + 124, x + 11, y + 124, 5, gold);
  // waves
  for (const wy of [162, 178])
    curve(c, [[x - 16, y + wy], [x - 8, y + wy - 8], [x, y + wy], [x + 8, y + wy + 8], [x + 16, y + wy]], 4, '#37d6c2');
  // scarab dot + feather
  ell(c, x, y + 206, 10, 13, '#37d6c2');
  curve(c, [[x - 6, y + 236], [x, y + 216], [x + 8, y + 236]], 4, gold);
}
function torch(c, x, y, t, lit) {
  line(c, x, y + 46, x, y + 6, 9, '#6a4423');
  poly(c, [[x - 13, y + 8], [x + 13, y + 8], [x + 7, y - 8], [x - 7, y - 8]], '#8a6a33');
  if (lit) {
    const f = Math.sin(t * 9 + x) * 3;
    ell(c, x + f * .4, y - 26, 13, 24, '#ff8c42');
    ell(c, x + f * .6, y - 22, 8, 16, '#ffb340');
    ell(c, x + f * .7, y - 17, 4.5, 9, '#fff3c4');
    const g = c.createRadialGradient(x, y - 20, 4, x, y - 20, 95);
    g.addColorStop(0, 'rgba(255,180,80,.4)'); g.addColorStop(1, 'rgba(255,180,80,0)');
    c.fillStyle = g; circ(c, x, y - 20, 95, null); c.fill();
  } else {
    curve(c, [[x, y - 10], [x - 8, y - 30], [x + 4, y - 48]], 5, 'rgba(200,205,215,.8)');
  }
}
function drawMummy(c, alt, t) {
  grad(c, 0, 0, PW, PH, [[0, '#241238'], [.6, '#33204a'], [1, '#3d2547']]);
  // stone block wall
  c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 3;
  for (let y = 56; y < 392; y += 56) { c.beginPath(); c.moveTo(0, y); c.lineTo(PW, y); c.stroke(); }
  for (let r2 = 0; r2 < 7; r2++) for (let x = (r2 % 2) * 60; x < PW; x += 120) {
    c.beginPath(); c.moveTo(x, r2 * 56); c.lineTo(x, r2 * 56 + 56); c.stroke();
  }
  // pyramid window with sun / moon
  poly(c, [[252, 140], [302, 52], [352, 140]], '#f7c873');
  poly(c, [[302, 52], [352, 140], [302, 140]], '#e09a4a');
  poly(c, [[232, 144], [372, 144], [372, 158], [232, 158]], '#c98f3d');
  if (!alt) { circ(c, 302, 84, 16, '#fff3c4'); sparkle(c, 302, 84, 26, '#ffd23e', .8); }
  else {
    circ(c, 302, 84, 15, '#e8ecf7'); circ(c, 294, 78, 12, '#33204a');
    sparkle(c, 272, 66, 6, '#fff'); sparkle(c, 336, 102, 5, '#fff');
  }
  txt(c, 'MUMMY VAULT', 334, 26, 26, '#ffe9a8');
  hieroglyphs(c, 40, 84, alt);
  hieroglyphs(c, 564, 84, false);
  // floor + rug
  poly(c, [[0, 392], [PW, 392], [PW, PH], [0, PH]], '#2a1836');
  line(c, 0, 392, PW, 392, 4, '#c98f3d');
  poly(c, [[150, 470], [214, 404], [392, 404], [456, 470]], '#8e2f3c');
  poly(c, [[196, 470], [240, 416], [366, 416], [410, 470]], '#a83a4a');
  if (!alt) poly(c, [[303, 416], [328, 436], [303, 456], [278, 436]], '#f2b63c');
  else circ(c, 303, 436, 16, '#37d6c2');

  torch(c, 96, 150, t, !alt);          // left torch — snuffed by the burglar
  torch(c, 508, 150, t, true);

  // ---- sarcophagus, centre left, lid swung open ----
  c.save(); c.translate(252, 306); c.rotate(.42);
  rr2(c, -34, -118, 68, 236, 30, '#8a6a33');
  rr2(c, -27, -111, 54, 222, 24, '#c98f3d');
  for (let i = 0; i < 5; i++) rr2(c, -27, -70 + i * 38, 54, 12, 4, i % 2 ? '#2456a6' : '#37d6c2');
  ell(c, 0, -88, 17, 21, '#f2b63c');
  c.restore();
  rr2(c, 128, 196, 118, 196, 46, '#2456a6');
  for (let i = 0; i < 6; i++) rr2(c, 128, 252 + i * 24, 118, 11, 4, i % 2 ? '#f2b63c' : '#37d6c2');
  rr2(c, 128, 196, 118, 196, 46, 'rgba(0,0,0,0)');
  c.strokeStyle = '#f2b63c'; c.lineWidth = 5; rr(c, 128, 196, 118, 196, 46); c.stroke();
  // mummy inside, bandaged, arms crossed
  ell(c, 187, 316, 40, 72, '#e8dcc0');
  for (let i = 0; i < 7; i++)
    curve(c, [[150, 262 + i * 18], [187, 272 + i * 18], [224, 262 + i * 18]], 7, i % 2 ? '#d8c8a4' : '#f2e8d2');
  curve(c, [[158, 292], [187, 312], [216, 292]], 13, '#d8c8a4');
  curve(c, [[216, 306], [187, 324], [158, 306]], 13, '#e8dcc0');
  // death mask: gold in the original, turquoise after the swap
  ell(c, 187, 232, 34, 40, alt ? '#37d6c2' : '#f2b63c');
  poly(c, [[153, 214], [221, 214], [232, 272], [210, 272], [210, 232], [164, 232], [164, 272], [142, 272]],
    alt ? '#1f9e8f' : '#d99a2b');
  ell(c, 174, 230, 7, 4.5, '#14202e'); ell(c, 200, 230, 7, 4.5, '#14202e');
  curve(c, [[176, 252], [187, 258], [198, 252]], 4, '#7a5410');
  gem(c, 187, 208, 9, '#e33e5a');
  plaque(c, 222, 416, 150, 'PHARAOH NIBBLES', 'do not wake');

  // ---- Anubis statue, right ----
  rr2(c, 440, 356, 96, 40, 6, '#4a2f16');
  rr2(c, 432, 344, 112, 16, 5, '#6a4423');
  ell(c, 488, 306, 30, 42, '#1c1c26');                    // seated body
  ell(c, 488, 322, 20, 28, '#2b2b3a');
  line(c, 466, 300, 458, 348, 13, '#1c1c26');             // front legs
  line(c, 510, 300, 518, 348, 13, '#1c1c26');
  curve(c, [[514, 336], [544, 344], [548, 322]], 10, '#1c1c26'); // tail
  circ(c, 488, 252, 24, '#1c1c26');                       // jackal head
  poly(c, [[500, 240], [540, 252], [502, 264]], '#1c1c26');      // long snout
  circ(c, 534, 252, 5, '#2b2b3a');
  poly(c, [[472, 236], [464, 188], [488, 226]], '#1c1c26');      // tall ears
  if (!alt) poly(c, [[496, 232], [502, 186], [514, 230]], '#1c1c26');
  circ(c, 494, 248, 4, '#ffd23e');
  // broad collar: gold, or ruby after the burglar's visit
  curve(c, [[462, 272], [488, 290], [514, 272]], 13, alt ? '#e33e5a' : '#f2b63c');
  gem(c, 488, 288, 8, alt ? '#f2b63c' : '#37d6c2');
  

  // giant scarab on a plinth, centre
  rr2(c, 288, 352, 84, 42, 6, '#4a2f16');
  const scarabWing = alt ? '#ff5d8f' : '#37d6c2';
  ell(c, 296, 322, 34, 15, scarabWing, -.65);
  ell(c, 364, 322, 34, 15, scarabWing, .65);
  ell(c, 330, 330, 27, 24, '#1f9e8f');
  ell(c, 330, 322, 18, 15, '#37d6c2');
  circ(c, 330, 304, 11, '#14665c');
  line(c, 330, 312, 330, 350, 4, '#14665c');
  for (const d of [-1, 1]) {
    line(c, 330 + d * 22, 336, 330 + d * 44, 352, 6, '#14665c');
    line(c, 330 + d * 24, 322, 330 + d * 46, 318, 6, '#14665c');
  }
  gem(c, 330, 320, 9, '#ffd23e');
  

  // canopic jars, left foreground
  for (const [jx, lid] of [[86, '#f2b63c'], [128, alt ? '#e33e5a' : '#37d6c2']]) {
    ell(c, jx, 428, 21, 27, '#e8dcc0');
    rr2(c, jx - 21, 408, 42, 10, 4, '#c98f3d');
    circ(c, jx, 392, 14, lid);
    poly(c, [[jx - 12, 384], [jx - 16, 364], [jx - 2, 378]], lid);
    poly(c, [[jx + 12, 384], [jx + 16, 364], [jx + 2, 378]], lid);
    circ(c, jx - 5, 392, 2.6, '#14202e'); circ(c, jx + 5, 392, 2.6, '#14202e');
  }
  

  // treasure chest spilling coins, right foreground
  rr2(c, 452, 424, 104, 42, 7, '#6a4423');
  if (!alt) { // lid open, gems inside
    c.save(); c.translate(452, 424); c.rotate(-.85);
    rr2(c, 0, -26, 104, 26, 10, '#8a5a2e'); c.restore();
    gem(c, 482, 420, 12, '#37d6c2'); gem(c, 508, 414, 13, '#ff5d8f'); gem(c, 532, 421, 11, '#ffd23e');
  } else {
    rr2(c, 452, 400, 104, 28, 12, '#8a5a2e');
    rr2(c, 496, 416, 16, 20, 4, '#f2b63c');
  }
  for (let i = 0; i < 9; i++) circ(c, 458 + (i * 23) % 96, 462 + (i % 3) * 3, 6, '#ffd23e');
  

  // the burglar in a pharaoh headdress, front centre
  catBurglar(c, 398, 308, .95, t, { headdress: true, mask: '#191924' });
}
const MUMMY_DIFFS = [
  { id: 'pyramid-sun', x: 302, y: 84, r: 40, label: 'the sun over the pyramid became a moon' },
  { id: 'eye-glyph', x: 40, y: 150, r: 38, label: 'the carved eye winked shut' },
  { id: 'torch', x: 96, y: 126, r: 42, label: 'the left torch went out' },
  { id: 'death-mask', x: 187, y: 232, r: 46, label: 'the death mask turned turquoise' },
  { id: 'anubis-ear', x: 504, y: 210, r: 40, label: 'Anubis lost an ear' },
  { id: 'anubis-collar', x: 488, y: 282, r: 40, label: "Anubis's collar turned ruby" },
  { id: 'scarab-wings', x: 330, y: 326, r: 48, label: "the scarab's wings turned pink" },
  { id: 'jar-lid', x: 128, y: 390, r: 40, label: 'a canopic jar lid turned red' },
  { id: 'chest', x: 504, y: 420, r: 48, label: 'the treasure chest was shut' },
];

// =======================================================================
// SCENE 3 — SPACE WING (violet and blue, starlit)
// =======================================================================
function drawSpace(c, alt, t) {
  grad(c, 0, 0, PW, PH, [[0, '#120e33'], [.6, '#1d1650'], [1, '#251a5e']]);
  for (let i = 0; i < 70; i++) {
    const sx = (i * 89) % PW, sy = (i * 57) % 380;
    sparkle(c, sx, sy, 2.6 + (i % 3), '#dfe8ff', .35 + .55 * Math.abs(Math.sin(t * 1.6 + i)));
  }
  // Earth in a round window — or a red planet after the swap
  circ(c, 516, 92, 56, '#0a1a3d');
  c.beginPath(); c.arc(516, 92, 56, 0, Math.PI * 2);
  c.lineWidth = 8; c.strokeStyle = '#8fa3c8'; c.stroke();
  circ(c, 516, 92, 47, alt ? '#e0653a' : '#2e7fd6');
  if (!alt) {
    ell(c, 498, 76, 18, 12, '#37d67a', .5); ell(c, 532, 104, 15, 10, '#37d67a', -.4);
    ell(c, 524, 66, 10, 6, '#7fe0a8'); ell(c, 496, 112, 12, 7, '#7fe0a8');
    curve(c, [[484, 92], [512, 84], [544, 94]], 6, 'rgba(255,255,255,.8)');
  } else {
    ell(c, 500, 82, 14, 9, '#b34a28'); ell(c, 534, 106, 11, 8, '#b34a28');
    circ(c, 528, 74, 6, '#8f3a20'); circ(c, 498, 112, 5, '#8f3a20');
  }
  circ(c, 466, 52, 3.5, '#f2b63c'); circ(c, 566, 132, 3.5, '#f2b63c');
  txt(c, 'SPACE WING', 306, 30, 26, '#cfe0ff');
  sparkle(c, 196, 30, 9, '#ffd23e'); sparkle(c, 416, 30, 9, '#ffd23e');
  // moon floor
  poly(c, [[0, 398], [PW, 398], [PW, PH], [0, PH]], '#3d4470');
  for (const [cx, cy, cr] of [[80, 432, 26], [250, 452, 20], [430, 434, 30], [560, 456, 18]])
    ell(c, cx, cy, cr, cr * .34, '#2e3460');
  line(c, 0, 398, PW, 398, 4, '#8fa3c8');

  // planet mobile hanging from the ceiling
  line(c, 300, 44, 300, 78, 3, '#8fa3c8');
  line(c, 196, 78, 404, 78, 4, '#8fa3c8');
  const planets = [[206, 118, 21, '#ff8c42'], [288, 132, 27, '#37d6c2'], [424, 116, 19, '#ff5d8f']];
  for (const [px, py, pr, col] of planets) {
    line(c, px, 78, px, py - pr, 2.5, '#8fa3c8');
    circ(c, px, py, pr, col);
    ell(c, px - pr * .35, py - pr * .4, pr * .4, pr * .22, 'rgba(255,255,255,.5)', -.5);
  }
  if (!alt) { // Saturn ring on the middle planet
    c.beginPath(); c.ellipse(288, 132, 46, 13, -.18, 0, Math.PI * 2);
    c.lineWidth = 7; c.strokeStyle = '#ffd23e'; c.stroke();
  }
  circ(c, 424, 116, 19, '#ff5d8f');
  ell(c, 417, 108, 8, 4.5, 'rgba(255,255,255,.5)', -.5);

  // ---- rocket, left ----
  const fin = alt ? '#37d67a' : '#e33e5a';
  poly(c, [[66, 300], [26, 372], [72, 372]], fin);
  poly(c, [[126, 300], [166, 372], [120, 372]], fin);
  ell(c, 96, 262, 37, 112, '#eef2fa');
  poly(c, [[96, 138], [128, 196], [64, 196]], '#e33e5a');
  circ(c, 96, 232, 19, '#2e7fd6');
  c.beginPath(); c.arc(96, 232, 19, 0, Math.PI * 2);
  c.lineWidth = 6; c.strokeStyle = '#8fa3c8'; c.stroke();
  circ(c, 96, 232, 9, '#bfe3ff');
  rr2(c, 70, 292, 52, 12, 5, '#f2b63c');
  txt(c, 'SS NIBBLES', 96, 330, 13, '#33415e');
  ell(c, 96, 386, 30, 12, '#ffb340');
  ell(c, 96, 392, 18, 8, '#fff3c4');
  plaque(c, 96, 420, 130, 'ROCKET', 'one careful owner');

  // ---- astronaut waving, centre ----
  ell(c, 252, 330, 34, 52, '#eef2fa');                    // suit body
  rr2(c, 228, 300, 48, 44, 9, '#cfd8ea');                 // chest pack
  circ(c, 240, 314, 6, alt ? '#37d67a' : '#e33e5a');      // chest light
  circ(c, 258, 314, 6, '#f2b63c'); circ(c, 249, 330, 6, '#2e7fd6');
  curve(c, [[282, 306], [318, 276], [330, 238]], 19, '#eef2fa'); // waving arm
  circ(c, 332, 230, 14, '#cfd8ea');
  curve(c, [[224, 312], [196, 340], [192, 372]], 18, '#eef2fa');
  circ(c, 192, 378, 13, '#cfd8ea');
  line(c, 238, 378, 232, 420, 20, '#eef2fa');             // legs + boots
  line(c, 268, 378, 278, 420, 20, '#eef2fa');
  rr2(c, 214, 416, 34, 14, 6, '#e33e5a'); rr2(c, 262, 416, 34, 14, 6, '#e33e5a');
  circ(c, 252, 248, 36, '#eef2fa');                       // helmet
  ell(c, 252, 250, 27, 25, '#1d2b4d');                    // visor
  ell(c, 242, 240, 11, 7, 'rgba(160,220,255,.85)', -.5);
  circ(c, 252, 256, 13, '#f2b183');                       // face inside
  circ(c, 247, 254, 2.4, '#14202e'); circ(c, 258, 254, 2.4, '#14202e');
  curve(c, [[246, 262], [252, 266], [259, 262]], 2.6, '#8a4b2a');
  plaque(c, 252, 452, 140, 'ASTRONAUT JO', 'first cat-sitter in orbit');

  // ---- moon lander, right ----
  poly(c, [[428, 330], [398, 398], [416, 398], [446, 340]], '#8fa3c8');
  poly(c, [[512, 330], [542, 398], [524, 398], [494, 340]], '#8fa3c8');
  ell(c, 407, 402, 20, 7, '#cfd8ea'); ell(c, 533, 402, 20, 7, '#cfd8ea');
  poly(c, [[424, 268], [516, 268], [532, 338], [408, 338]], '#f2b63c');
  poly(c, [[424, 268], [470, 268], [462, 338], [408, 338]], '#d99a2b');
  circ(c, 470, 300, 17, '#1d2b4d');
  c.beginPath(); c.arc(470, 300, 17, 0, Math.PI * 2);
  c.lineWidth = 5; c.strokeStyle = '#8a6a33'; c.stroke();
  ell(c, 463, 293, 7, 4.5, 'rgba(160,220,255,.85)', -.5);
  // dish: pointing up-left, or swung down after the burglar bumped it
  if (!alt) {
    line(c, 500, 268, 528, 232, 7, '#8fa3c8');
    c.beginPath(); c.ellipse(540, 222, 24, 11, -.7, 0, Math.PI * 2);
    c.fillStyle = '#eef2fa'; c.fill();
    circ(c, 540, 222, 4.5, '#e33e5a');
  } else {
    line(c, 500, 268, 534, 292, 7, '#8fa3c8');
    c.beginPath(); c.ellipse(548, 300, 24, 11, .7, 0, Math.PI * 2);
    c.fillStyle = '#eef2fa'; c.fill();
    circ(c, 548, 300, 4.5, '#e33e5a');
  }
  plaque(c, 470, 428, 140, 'MOON LANDER', 'parked since 1969');

  // telescope, front left
  line(c, 168, 420, 146, 462, 7, '#8fa3c8');
  line(c, 168, 420, 192, 462, 7, '#8fa3c8');
  line(c, 168, 420, 168, 462, 7, '#6a7ba3');
  c.save(); c.translate(160, 404); c.rotate(-.5);
  rr2(c, -50, -13, 100, 26, 12, alt ? '#9b5de5' : '#f2b63c');
  rr2(c, 34, -16, 18, 32, 6, '#33415e');
  rr2(c, -58, -8, 13, 16, 5, '#33415e');
  c.restore();

  // alien plush on a cushion, front centre-right
  ell(c, 368, 448, 42, 15, '#8e2f3c');
  ell(c, 368, 440, 36, 12, '#a83a4a');
  const alien = alt ? '#b388ff' : '#7fe07a';
  ell(c, 368, 402, 24, 30, alien);
  ell(c, 368, 366, 27, 24, alien);
  line(c, 356, 346, 344, 324, 5, alien); line(c, 380, 346, 392, 324, 5, alien);
  circ(c, 342, 320, 7, '#ffd23e'); circ(c, 394, 320, 7, '#ffd23e');
  ell(c, 357, 364, 7, 10, '#14202e', -.3); ell(c, 379, 364, 7, 10, '#14202e', .3);
  if (!alt) ell(c, 368, 350, 6, 8, '#14202e');            // third eye
  curve(c, [[358, 382], [368, 388], [378, 382]], 3.5, '#2c5a2c');
  ell(c, 368, 410, 13, 17, 'rgba(255,255,255,.45)');

  // flag planted by the lander
  line(c, 566, 330, 566, 428, 6, '#cfd8ea');
  poly(c, [[566, 332], [604, 344], [566, 362]], '#2456a6');
  if (!alt) sparkle(c, 582, 346, 9, '#ffd23e');
  else { circ(c, 582, 346, 8, '#f7ead0'); circ(c, 578, 342, 6.5, '#2456a6'); }

  // the burglar in a bubble helmet, floating top-left of centre
  catBurglar(c, 338, 214, .78, t, { helmet: true, antenna: alt ? '#37d6c2' : '#ff5d5d' });
}
const SPACE_DIFFS = [
  { id: 'earth', x: 516, y: 92, r: 52, label: 'Earth became a red planet' },
  { id: 'saturn-ring', x: 288, y: 132, r: 48, label: "the ringed planet lost its ring" },
  { id: 'rocket-fins', x: 96, y: 336, r: 52, label: "the rocket's fins turned green" },
  { id: 'chest-light', x: 240, y: 314, r: 34, label: "the astronaut's chest light turned green" },
  { id: 'lander-dish', x: 540, y: 252, r: 52, label: "the lander's dish swung down" },
  { id: 'telescope', x: 168, y: 408, r: 50, label: 'the telescope turned purple' },
  { id: 'alien', x: 368, y: 380, r: 52, label: 'the alien plush turned purple and lost an eye' },
  { id: 'flag', x: 582, y: 346, r: 34, label: 'the flag star became a moon' },
  { id: 'cat-antenna', x: 381, y: 124, r: 36, label: "the burglar's antenna light turned teal" },
  { id: 'astronaut-wave', x: 330, y: 240, r: 40, label: 'placeholder-never' },
];
// The tenth space difference is the astronaut's raised glove colour; it is
// painted by the engine-level overlay below so the label stays honest.
SPACE_DIFFS[9] = { id: 'glove', x: 332, y: 230, r: 36, label: "the astronaut's waving glove turned red" };

export const SCENES = [
  { name: 'Dinosaur Hall', short: 'DINOSAURS', time: 180, diffs: DINO_DIFFS, draw: drawDino,
    intro: 'The burglar rearranged the dinosaurs. Spot all 8 changes!' },
  { name: 'Mummy Vault', short: 'MUMMY', time: 200, diffs: MUMMY_DIFFS, draw: drawMummy,
    intro: 'Someone has been in the vault. Spot all 9 changes!' },
  { name: 'Space Wing', short: 'SPACE', time: 220, diffs: SPACE_DIFFS, draw: drawSpace,
    intro: 'Houston, the cat has landed. Spot all 10 changes!' },
];

// Scene 3's glove difference lives here: the base painter draws a pale
// glove; the altered panel repaints it red at the same spot.
export function sceneOverlay(c, sceneIdx, alt) {
  if (sceneIdx === 2 && alt) {
    circ(c, 332, 230, 14, '#e33e5a');
    circ(c, 327, 224, 4.5, 'rgba(255,255,255,.55)');
  }
}
