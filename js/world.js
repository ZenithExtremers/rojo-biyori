import { T, BLK, NB, SIZE, WORLD, HC, HOUSE, BTYPE, SIGN, OPS } from './data.js';
import { mk, icon, rects } from './sprites.js';
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function makeTown(seed) {
  const R = rng(seed), solid = new Uint8Array(SIZE * SIZE), blds = [], trees = [];
  const fill = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) solid[j * SIZE + i] = 1; };
  const pick = a => a[Math.floor(R() * a.length)];
  // 遠い区画ほど店が良い。近くにも最低限の店を置く
  const blocks = []; for (let by = 0; by < NB; by++) for (let bx = 0; bx < NB; bx++) if (bx !== 3 || by !== 3) blocks.push({ bx, by, ring: Math.max(Math.abs(bx - 3), Math.abs(by - 3)) });
  for (let i = blocks.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [blocks[i], blocks[j]] = [blocks[j], blocks[i]]; }
  const want = { 1: ['hard', 'conv', 'pharm'], 2: ['hard', 'conv', 'conv', 'gas', 'sport', 'hana', 'pharm'], 3: ['hard', 'hard', 'hard', 'conv', 'conv', 'conv', 'gas', 'gas', 'gas', 'sport', 'sport', 'hana', 'hana', 'pharm', 'pharm'] };
  for (const b of blocks) {
    const ox = b.bx * BLK + 2, oy = b.by * BLK + 2, shop = want[b.ring].shift();
    const add = (x, y, w, h, type) => { const t = BTYPE[type]; fill(x, y, w, h); blds.push({ x, y, w, h, type, ring: b.ring, max: t.r[0] + Math.floor(R() * (t.r[1] - t.r[0] + 1)) + (type === 'home' && b.ring === 3 ? 1 : 0), col: Math.floor(R() * 5), dx: (x + Math.floor(w / 2)) * T + (w % 2 ? 8 : 0), dy: (y + h) * T }); };
    const small = (x, y) => add(x, y, 4, 3 + Math.floor(R() * 2), 'home');
    if (shop) {
      const top = R() < .5; add(ox + 1, oy + (top ? 0 : 4), 8, 5, shop);
      const ry = oy + (top ? 6 : 0); if (R() < .75) add(ox + (R() < .5 ? 0 : 6), ry, 4, 3, 'home');
    } else if (R() < .12) { // 公園
      for (let i = 0; i < 9; i++) trees.push([ox + 1 + Math.floor(R() * 8), oy + 1 + Math.floor(R() * 8)]);
    } else { small(ox, oy); if (R() < .85) small(ox + 6, oy); if (R() < .8) small(ox, oy + 5 + Math.floor(R() * 2)); if (R() < .6) small(ox + 6, oy + 5 + Math.floor(R() * 2)); }
    for (let i = 0; i < 3; i++) { const x = ox + Math.floor(R() * 10), y = oy + Math.floor(R() * 10); if (!solid[y * SIZE + x]) trees.push([x, y]); }
  }
  const nearDoor = (x, y) => blds.some(b => Math.hypot(x * T + 8 - b.dx, y * T + 8 - b.dy - 8) < 28);
  let tr = trees.filter(([x, y]) => !nearDoor(x, y)); tr.forEach(([x, y]) => solid[y * SIZE + x] = 1);
  // どの玄関にも道路から歩いて行けることを確かめ、ふさぐ木は抜く
  for (let k = 0; k < 5; k++) {
    const seen = new Uint8Array(SIZE * SIZE), q = [0]; seen[0] = 1;
    while (q.length) { const p = q.pop(), x = p % SIZE, y = p / SIZE | 0; for (const [i, j] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (i >= 0 && j >= 0 && i < SIZE && j < SIZE) { const n = j * SIZE + i; if (!seen[n] && !solid[n]) { seen[n] = 1; q.push(n); } } }
    const bad = blds.filter(b => !seen[(b.y + b.h) * SIZE + (b.dx / T | 0)]); if (!bad.length) break;
    tr = tr.filter(([x, y]) => { const cut = bad.some(b => Math.hypot(x - b.x - 2, y - b.y - 2) < 10); if (cut) solid[y * SIZE + x] = 0; return !cut; });
  }
  const town = { seed, solid, blds, trees: tr, free: [] };
  for (let y = 1; y < SIZE - 1; y++) for (let x = 1; x < SIZE - 1; x++) if (!solid[y * SIZE + x] && Math.hypot(x - 43, y - 43) > 9) town.free.push([x * T + 8, y * T + 8]);
  paint(town, R); return town;
}
const ROOF = [['#c8604e', '#a5483c', '#de8270'], ['#5a86b8', '#43699a', '#7aa5d2'], ['#7d8f5a', '#637446', '#9bad76'], ['#a9825c', '#886544', '#c49f78'], ['#8a78a8', '#6d5c8a', '#a796c4']];
const SHOP = { hard: ['#e89a3c', '#c67c26', '#f5b864'], conv: ['#4fa88a', '#39866c', '#74c4a8'], pharm: ['#e8e4da', '#c4beb0', '#ffffff'], gas: ['#d4524a', '#ac3c36', '#e87a70'], sport: ['#4a78c8', '#365da2', '#709ae0'], hana: ['#b85a98', '#92427a', '#d480b6'] };
function paint(t, R) {
  const c = t.canvas = mk(WORLD, WORLD), g = c.getContext('2d');
  g.fillStyle = '#86c46c'; g.fillRect(0, 0, WORLD, WORLD);
  for (let i = 0; i < 9000; i++) { const x = R() * WORLD | 0, y = R() * WORLD | 0, r = R(); g.fillStyle = r < .5 ? '#78b55f' : r < .94 ? '#98d27e' : r < .97 ? '#fff6c8' : '#f4a6b8'; g.fillRect(x, y, r < .5 ? 2 : 1, 1); if (r < .5) g.fillRect(x + 1, y - 1, 1, 1); }
  for (let i = 0; i <= NB; i++) {
    const p = i * BLK * T; g.fillStyle = '#d8d0bd'; g.fillRect(p - (i ? 3 : 0), 0, 38, WORLD); g.fillRect(0, p - (i ? 3 : 0), WORLD, 38);
  }
  g.fillStyle = '#8d8b96'; for (let i = 0; i <= NB; i++) { const p = i * BLK * T; g.fillRect(p, 0, 32, WORLD); g.fillRect(0, p, WORLD, 32); }
  for (let i = 0; i < 4000; i++) { const a = (Math.floor(R() * (NB + 1)) * BLK * T) + R() * 32 | 0, b = R() * WORLD | 0; g.fillStyle = R() < .5 ? '#83818c' : '#9795a0'; R() < .5 ? g.fillRect(a, b, 2, 1) : g.fillRect(b, a, 2, 1); }
  g.fillStyle = '#e8e2c8'; for (let i = 0; i <= NB; i++) { const p = i * BLK * T + 15; for (let q = 0; q < WORLD; q += 16) if (q % (BLK * T) >= 40 && q % (BLK * T) < BLK * T - 8) { g.fillRect(p, q, 2, 8); g.fillRect(q, p, 8, 2); } }
  // 家の庭
  g.fillStyle = '#c9a878'; g.fillRect(HC.x - 30, HC.y + 64, 12, 17); g.fillStyle = '#b8966a'; for (let i = 0; i < 4; i++) g.fillRect(HC.x - 30, HC.y + 66 + i * 4, 12, 1);
  for (const b of t.blds) {
    const x = b.x * T, y = b.y * T, w = b.w * T, h = b.h * T, rc = SHOP[b.type] || ROOF[b.col], rh = h - 14;
    g.fillStyle = 'rgba(30,24,46,.28)'; g.fillRect(x + 3, y + h, w, 4); g.fillRect(x + w, y + 5, 4, h - 1);
    g.fillStyle = '#20182e'; g.fillRect(x, y, w, h);
    g.fillStyle = rc[0]; g.fillRect(x + 1, y + 1, w - 2, rh - 1); g.fillStyle = rc[2]; g.fillRect(x + 1, y + 1, w - 2, 2);
    g.fillStyle = rc[1];
    if (b.type === 'home') { for (let j = 6; j < rh; j += 5) for (let i = (j % 2) * 4; i < w - 4; i += 8) g.fillRect(x + 1 + i, y + j, 6, 1); g.fillRect(x + 1, y + (rh >> 1), w - 2, 2); }
    else { g.fillRect(x + 4, y + 5, w - 8, 1); g.fillRect(x + 4, y + rh - 4, w - 8, 1); g.fillRect(x + 4, y + 5, 1, rh - 8); g.fillRect(x + w - 5, y + 5, 1, rh - 8); rects(g, [['#c4c8d2', x + w - 22, y + 9, 10, 8], ['#8d93a2', x + w - 20, y + 11, 6, 4]]); }
    g.fillRect(x + 1, y + rh - 1, w - 2, 1);
    g.fillStyle = '#f1e4cb'; g.fillRect(x + 1, y + rh + 1, w - 2, 12); g.fillStyle = '#d4c3a4'; g.fillRect(x + 1, y + h - 3, w - 2, 2);
    for (let i = 6; i < w - 10; i += 16) if (Math.abs(x + i + 4 - b.dx) > 12) rects(g, [['#20182e', x + i, y + rh + 3, 9, 7], ['#8fd0e8', x + i + 1, y + rh + 4, 7, 5], ['#d2f0fa', x + i + 1, y + rh + 4, 3, 2]]);
    rects(g, [['#20182e', b.dx - 6, y + h - 13, 12, 13], ['#8a5630', b.dx - 5, y + h - 12, 10, 12], ['#ffcf4d', b.dx + 2, y + h - 6, 2, 2]]);
    if (SIGN[b.type]) { const sx = (x + w / 2 | 0) - 11, sy = y + (rh / 2 | 0) - 11; rects(g, [['#20182e', sx, sy, 22, 22], ['#fffaf0', sx + 1, sy + 1, 20, 20]]); g.drawImage(icon(SIGN[b.type]), sx + 4, sy + 4); }
  }
  for (const [tx, ty] of t.trees) { const x = tx * T, y = ty * T; rects(g, [['rgba(30,24,46,.28)', x + 2, y + 12, 14, 4], ['#6b4630', x + 6, y + 10, 4, 5], ['#234a2c', x, y - 3, 16, 14], ['#234a2c', x + 2, y - 5, 12, 18], ['#3f8a4a', x + 1, y - 2, 14, 11], ['#3f8a4a', x + 3, y - 4, 10, 14], ['#5cab5c', x + 3, y - 3, 7, 5], ['#86cc78', x + 4, y - 2, 3, 2]]); }
  const m = t.mini = mk(SIZE, SIZE), k = m.getContext('2d'); k.fillStyle = '#5d8f50'; k.fillRect(0, 0, SIZE, SIZE); k.fillStyle = '#b9b4b4'; for (let i = 0; i <= NB; i++) { k.fillRect(i * BLK, 0, 2, SIZE); k.fillRect(0, i * BLK, SIZE, 2); }
}
export const bColor = b => (SHOP[b.type] || ['#e8d8b8'])[0];

export function drawRoof(g) {
  const { w, h } = HOUSE, x = HC.x - w / 2, y = HC.y - h / 2, rh = h - 18;
  rects(g, [['rgba(30,24,46,.28)', x + 4, y + h, w, 5], ['rgba(30,24,46,.28)', x + w, y + 6, 5, h], ['#20182e', x, y, w, h], ['#a5483c', x + 1, y + 1, w - 2, rh], ['#c8604e', x + 1, y + 1, w - 2, 4]]);
  g.fillStyle = '#8a3a30'; for (let j = 8; j < rh; j += 7) for (let i = (j % 2) * 5; i < w - 8; i += 12) g.fillRect(x + 2 + i, y + j, 9, 1);
  rects(g, [['#c8604e', x + 1, y + rh / 2, w - 2, 4], ['#75503a', x + 1, y + rh + 1, w - 2, 16], ['#5c3d2c', x + 1, y + h - 4, w - 2, 3], ['#20182e', HC.x - 33, y + h - 17, 18, 17], ['#c08a52', HC.x - 32, y + h - 16, 16, 16], ['#ffcf4d', HC.x - 20, y + h - 8, 2, 2], ['#20182e', HC.x + 19, y + h - 15, 18, 10], ['#ffcf4d', HC.x + 20, y + h - 14, 16, 8], ['#75503a', HC.x + 27, y + h - 14, 2, 8]]);
}
export function drawInside(g, ops, tower) {
  const { w, h, wall } = HOUSE, x = HC.x - w / 2, y = HC.y - h / 2;
  rects(g, [['#20182e', x - 1, y - 1, w + 2, h + 2], ['#8a6248', x, y, w, h], ['#a87c5c', x + 1, y + 1, w - 2, 2], ['#20182e', x + wall - 1, y + wall - 1, w - wall * 2 + 2, h - wall * 2 + 2], ['#d8b27c', x + wall, y + wall, w - wall * 2, h - wall * 2]]);
  g.fillStyle = '#c69c66'; for (let j = wall + 8; j < h - wall; j += 8) g.fillRect(x + wall, y + j, w - wall * 2, 1);
  for (let j = 0; j < 12; j++) g.fillRect(x + wall + (j * 37) % 90, y + wall + j * 8, 1, 8);
  // 畳・家具
  rects(g, [['#8a9a58', HC.x - 30, HC.y - 26, 60, 52], ['#a8b878', HC.x - 28, HC.y - 24, 27, 48], ['#a8b878', HC.x + 1, HC.y - 24, 27, 48], ['#6b4630', x + 10, y + h - 34, 12, 20], ['#9a6a48', x + 11, y + h - 33, 10, 18], ['#e8e4da', x + w - 24, y + 10, 14, 10], ['#aab4c4', x + w - 22, y + 12, 10, 5], ['#57a0e0', x + w - 19, y + 13, 4, 3]]);
  for (const [i, o] of OPS.entries()) drawOp(g, o, ops[i]);
  if (tower) { const tx = HC.x + 34, ty = HC.y - 62; rects(g, [['#20182e', tx - 1, ty - 13, 24, 22], ['#b97b45', tx, ty - 12, 22, 20], ['#80502d', tx, ty - 6, 22, 1], ['#80502d', tx, ty, 22, 1], ['#d99c62', tx, ty - 12, 22, 2]]); }
}
function drawOp(g, o, s) {
  const x = HC.x + o.x, y = HC.y + o.y, v = o.nx !== 0, R = (c, a, b, w, h) => { g.fillStyle = c; v ? g.fillRect(x + b, y + a, h, w) : g.fillRect(x + a, y + b, w, h); };
  const broken = s.hp <= 0; R('#20182e', -13, -5, 26, 10);
  if (broken) { R('#3a3040', -12, -4, 24, 8); R('#b97b45', -12, -2, 4, 2); R('#b97b45', 9, 1, 3, 2); return; }
  if (o.k === 'win') {
    R('#8fd0e8', -12, -3, 24, 6); R('#d2f0fa', -10, -2, 8, 2); R('#f1e4cb', -1, -4, 2, 8);
    const n = Math.min(s.n, Math.ceil((s.hp - 15) / 40));
    for (let i = 0; i < n; i++) { R('#80502d', -13 + i * 8, -5, 9, 10); R('#c98d55', -13 + i * 8, -5, 8, 10); R('#e3dccd', -10 + i * 8, -3, 1, 1); R('#e3dccd', -10 + i * 8, 3, 1, 1); }
  } else {
    R('#c08a52', -12, -3, 24, 6); R('#8a5630', -12, 1, 24, 1); R('#ffcf4d', 7, -1, 2, 2);
    if (s.n && s.hp > 30) { const inn = (o.nx + o.ny) > 0 ? -15 : 5; R('#20182e', -13, inn, 26, 10); R('#9a6238', -12, inn + 1, 24, 8); R('#c98d55', -11, inn + 2, 10, 6); R('#c98d55', 1, inn + 2, 10, 6); R('#ffcf4d', -7, inn + 4, 2, 1); R('#ffcf4d', 5, inn + 4, 2, 1); }
  }
}
export function drawKotatsu(g, t, hurt) {
  const s = hurt ? Math.round(Math.sin(t * 40)) : 0, x = HC.x + s, y = HC.y;
  rects(g, [['#20182e', x - 19, y - 15, 38, 30], ['#d4524a', x - 18, y - 14, 36, 28], ['#f0a090', x - 18, y - 2, 36, 2], ['#f0a090', x - 10, y - 14, 2, 28], ['#f0a090', x + 8, y - 14, 2, 28], ['#20182e', x - 12, y - 9, 24, 18], ['#b97b45', x - 11, y - 8, 22, 16], ['#d99c62', x - 11, y - 8, 22, 2], ['#f2932e', x - 4, y - 3, 4, 4], ['#f2932e', x + 1, y - 2, 4, 4], ['#4a9a4a', x - 2, y - 4, 1, 1]]);
  const p = Math.sin(t * 2) > -.6 || hurt; // ふとんから家族の顔
  if (p) for (const [dx, c] of [[-13, '#4a2f28'], [10, '#8a5a3a']]) rects(g, [['#20182e', x + dx - 3, y + 10, 8, 8], [c, x + dx - 2, y + 11, 6, 3], ['#f3c9a0', x + dx - 2, y + 13, 6, 4], ['#20182e', x + dx - 1, y + 14], ['#20182e', x + dx + 2, y + 14]]);
}
