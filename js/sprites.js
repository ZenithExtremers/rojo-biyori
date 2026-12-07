// ドット絵はすべてコードで描く（画像ファイルなし）
export function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function rects(g, list, ox = 0, oy = 0) { for (const [c, x, y, w = 1, h = 1] of list) { g.fillStyle = c; g.fillRect(x + ox, y + oy, w, h); } }
function outline(c, col = [32, 24, 46]) {
  const g = c.getContext('2d'), { width: w, height: h } = c, d = g.getImageData(0, 0, w, h), s = new Uint8ClampedArray(d.data);
  const a = (x, y) => x >= 0 && y >= 0 && x < w && y < h && s[(y * w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) {
    const i = (y * w + x) * 4; d.data[i] = col[0]; d.data[i + 1] = col[1]; d.data[i + 2] = col[2]; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0); return c;
}
const flip = c => { const o = mk(c.width, c.height), g = o.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return o; };

const cache = {};
// 人とゾンビ。dir: d u l r / f: 0 立ち 1,2 歩き
function person(p, dir, f) {
  const c = mk(18, 22), g = c.getContext('2d'), L = [], z = p.zombie, o = 4;
  const lh = f === 1 ? 2 : 3, rh = f === 2 ? 2 : 3, by = f ? 1 : 2;
  const side = dir === 'r';
  if (side) { L.push([p.pants, o + 2, 15 + (f ? 0 : 0), 3, lh + 1], [p.pants, o + 5, 15, 3, rh + 1]); }
  else L.push([p.pants, o + 1, 15, 3, lh + 1], [p.pants, o + 6, 15, 3, rh + 1]);
  L.push([p.shirt, o + 1, by + 8, 8, 6], [p.shade, o + 1, by + 12, 8, 2]);
  if (z) {
    if (side) L.push([p.skin, o + 7, by + 8, 6, 2], [p.shirt, o + 5, by + 8, 3, 2]);
    else if (dir === 'd') L.push([p.shirt, o - 1, by + 8, 2, 2], [p.shirt, o + 9, by + 8, 2, 2], [p.skin, o - 1, by + 10, 3, 3], [p.skin, o + 8, by + 10, 3, 3]);
    else L.push([p.skin, o - 1, by + 4, 2, 5], [p.skin, o + 9, by + 4, 2, 5]);
  } else if (side) L.push([p.skin, o + 4 + (f === 1 ? 2 : f === 2 ? -2 : 0), by + 11, 2, 2], [p.shade, o + 4, by + 8, 2, 3]);
  else L.push([p.shade, o, by + 8, 1, 4], [p.shade, o + 9, by + 8, 1, 4], [p.skin, o, by + 12, 1, 1], [p.skin, o + 9, by + 12, 1, 1]);
  L.push([p.skin, o + 1, by + 1, 8, 7]);
  if (dir === 'u') L.push([p.hair, o + 1, by, 8, 6]);
  else {
    if (z) L.push([p.hair, o + 1, by, 2, 2], [p.hair, o + 4, by - 1, 2, 2], [p.hair, o + 7, by, 2, 2]);
    else L.push([p.hair, o + 1, by, 8, 2], [p.hair, o + 1, by + 2, side ? 3 : 1, 3]);
    if (side) {
      if (z) L.push(['#fff', o + 6, by + 3, 3, 2], ['#20182e', o + 8, by + 3], ['#3a2433', o + 6, by + 6, 3, 1]);
      else L.push(['#20182e', o + 7, by + 3, 1, 2]);
    } else if (z) L.push(['#fff', o + 2, by + 2, 2, 3], ['#fff', o + 6, by + 3, 2, 2], ['#20182e', o + 3, by + 3], ['#20182e', o + 6, by + 4], ['#3a2433', o + 3, by + 6, 4, 1], ['#fff', o + 4, by + 6]);
    else L.push(['#20182e', o + 3, by + 3, 1, 2], ['#20182e', o + 6, by + 3, 1, 2], ['#e89a86', o + 2, by + 5], ['#e89a86', o + 7, by + 5]);
  }
  if (p.hat) { L.push([p.hat, o + 1, by - 1, 8, 3], [p.hat, o + (side ? 8 : 0), by + 1, side ? 3 : 10, 1]); if (p.cross) L.push(['#e0483e', o + 4, by - 1, 2, 3], ['#e0483e', o + 3, by, 4, 1]); }
  if (p.pack && dir === 'u') L.push(['#c9463a', o + 2, by + 8, 6, 5], ['#e36a55', o + 2, by + 8, 6, 1]);
  if (p.pack && side) L.push(['#c9463a', o - 1, by + 8, 3, 5]);
  rects(g, L); return outline(c, p.ol);
}
const P = {
  hero: { skin: '#f3c9a0', hair: '#4a2f28', shirt: '#e8a33d', shade: '#c47e28', pants: '#3f5a8a', pack: 1 },
  carp: { skin: '#eab98c', hair: '#333', shirt: '#4d8fb8', shade: '#356a8c', pants: '#6a5a48', hat: '#f2cf4a' },
  look: { skin: '#f3c9a0', hair: '#7a4a2a', shirt: '#5d8a4a', shade: '#446a36', pants: '#4a4238', hat: '#44663a' },
  nurse: { skin: '#f6d2b2', hair: '#6a3a4a', shirt: '#ffffff', shade: '#d5dbe6', pants: '#e8b8c4', hat: '#ffffff', cross: 1 },
  walk: { zombie: 1, skin: '#7fb864', hair: '#3c5a38', shirt: '#5a6fa0', shade: '#445583', pants: '#4a4258' },
  run: { zombie: 1, skin: '#a3c95a', hair: '#8a4a2a', shirt: '#d6564a', shade: '#ab3d35', pants: '#f0e8d8' },
  herd: { zombie: 1, skin: '#6aa88a', hair: '#2d4a48', shirt: '#8a6aa8', shade: '#6a4d86', pants: '#3a3350' },
  glow: { zombie: 1, skin: '#d8ff7a', hair: '#7fe0a0', shirt: '#7af0c8', shade: '#4ec7a2', pants: '#3aa58a', ol: [40, 120, 90] },
  big: { zombie: 1, skin: '#5f9a50', hair: '#2d4428', shirt: '#b08a50', shade: '#8a683a', pants: '#54402e' },
};
export function spr(k, dir = 'd', f = 0) {
  const id = k + dir + f; if (cache[id]) return cache[id];
  return cache[id] = dir === 'l' ? flip(spr(k, 'r', f)) : person(P[k], dir, f);
}
export const dirOf = (dx, dy) => Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u');

// 12x12 の道具アイコン
const I = {
  wood: [['#b97b45', 1, 4, 9, 4], ['#8a5630', 1, 7, 9, 1], ['#d99c62', 2, 5, 5, 1], ['#f0cf9a', 9, 4, 2, 4], ['#b97b45', 10, 5, 1, 2]],
  nail: [['#dfe5ee', 3, 2, 5, 2], ['#aab4c4', 5, 4, 1, 5], ['#dfe5ee', 4, 4, 1, 5], ['#aab4c4', 4, 9, 1, 2]],
  food: [['#ffffff', 4, 1, 4, 2], ['#ffffff', 3, 3, 6, 2], ['#ffffff', 2, 5, 8, 2], ['#ffffff', 1, 7, 10, 3], ['#26402f', 4, 7, 4, 3], ['#dcdcd2', 1, 9, 3, 1], ['#dcdcd2', 8, 9, 3, 1]],
  med: [['#f4f4f4', 1, 3, 10, 7], ['#cfd6e0', 1, 9, 10, 1], ['#9aa', 4, 1, 4, 2], ['#e0483e', 5, 4, 2, 5], ['#e0483e', 3, 5, 6, 2]],
  fuel: [['#e0483e', 2, 3, 8, 8], ['#a9332b', 2, 9, 8, 2], ['#ffcf4d', 4, 5, 4, 3], ['#a9332b', 3, 1, 4, 2], ['#ddd', 8, 1, 2, 2]],
  bolt: [['#d9a566', 3, 7, 1, 2], ['#d9a566', 4, 6, 1, 2], ['#d9a566', 5, 5, 1, 2], ['#d9a566', 6, 4, 1, 2], ['#d9a566', 7, 3, 1, 2], ['#e8eef6', 8, 1, 3, 3], ['#e0483e', 1, 8, 2, 3]],
  fw: [['#ffcf4d', 5, 1, 2, 1], ['#e0483e', 4, 2, 4, 2], ['#57a0e0', 4, 4, 4, 3], ['#fff', 4, 5, 4, 1], ['#d9a566', 6, 7, 1, 4], ['#ffcf4d', 2, 8, 2, 2], ['#ffcf4d', 9, 8, 1, 1]],
  bat: [['#e8bd7a', 7, 1, 4, 4], ['#e8bd7a', 5, 4, 4, 3], ['#d39e58', 4, 6, 2, 2], ['#8a5630', 2, 8, 2, 2], ['#5a3a24', 1, 9, 2, 2]],
  bow: [['#8a5630', 2, 2, 8, 2], ['#8a5630', 1, 4, 2, 2], ['#8a5630', 9, 4, 2, 2], ['#e8eef6', 3, 5, 6, 1], ['#d9a566', 5, 1, 2, 10]],
  hammer: [['#aab4c4', 2, 2, 8, 3], ['#dfe5ee', 2, 2, 8, 1], ['#d9a566', 5, 5, 2, 6]],
  board: [['#b97b45', 0, 2, 12, 3], ['#80502d', 0, 4, 12, 1], ['#b97b45', 0, 7, 12, 3], ['#80502d', 0, 9, 12, 1], ['#e3dccd', 1, 3], ['#e3dccd', 10, 3], ['#e3dccd', 1, 8], ['#e3dccd', 10, 8]],
  chest: [['#9a6238', 1, 1, 10, 10], ['#c98d55', 2, 2, 8, 2], ['#c98d55', 2, 5, 8, 2], ['#c98d55', 2, 8, 8, 2], ['#ffcf4d', 5, 3, 2, 1], ['#ffcf4d', 5, 6, 2, 1], ['#ffcf4d', 5, 9, 2, 1]],
  trap: [['#7c8798', 1, 7, 10, 2], ['#dfe5ee', 1, 5, 1, 2], ['#dfe5ee', 3, 4, 1, 3], ['#dfe5ee', 5, 5, 1, 2], ['#dfe5ee', 7, 4, 1, 3], ['#dfe5ee', 9, 5, 1, 2], ['#555f70', 1, 9, 10, 1]],
  fire: [['#8a5630', 2, 9, 8, 2], ['#e8622e', 3, 4, 6, 5], ['#e8622e', 5, 1, 2, 3], ['#ffcf4d', 4, 6, 4, 3], ['#fff3b0', 5, 7, 2, 2]],
  tower: [['#a5483c', 2, 0, 8, 2], ['#b97b45', 2, 2, 1, 3], ['#b97b45', 9, 2, 1, 3], ['#d99c62', 1, 5, 10, 2], ['#8a5630', 2, 7, 1, 5], ['#8a5630', 9, 7, 1, 5], ['#8a5630', 3, 9, 6, 1]],
  light: [['#d9483b', 1, 8, 3, 3], ['#d9483b', 3, 6, 3, 3], ['#fff3b0', 6, 2, 4, 4], ['#ffcf4d', 5, 4, 2, 3], ['#ffcf4d', 8, 1, 3, 2]],
  bike: [['#333a4a', 0, 6, 4, 4], ['#9aa', 1, 7, 2, 2], ['#333a4a', 8, 6, 4, 4], ['#9aa', 9, 7, 2, 2], ['#e0483e', 3, 4, 6, 3], ['#222', 2, 3, 4, 1], ['#9aa', 8, 2, 1, 3], ['#9aa', 7, 2, 3, 1]],
  bag: [['#c9463a', 2, 3, 8, 8], ['#e36a55', 2, 3, 8, 2], ['#8f2f28', 4, 1, 4, 2], ['#8f2f28', 3, 7, 6, 3], ['#ffcf4d', 5, 7, 2, 1]],
  heart: [['#ef6a5a', 1, 2, 4, 4], ['#ef6a5a', 7, 2, 4, 4], ['#ef6a5a', 2, 4, 8, 4], ['#ef6a5a', 4, 8, 4, 2], ['#ffc2b0', 2, 3, 1, 2]],
  clear: [['#f5e6a8', 3, 3, 6, 6], ['#ffcf4d', 5, 0, 2, 2], ['#ffcf4d', 5, 10, 2, 2], ['#ffcf4d', 0, 5, 2, 2], ['#ffcf4d', 10, 5, 2, 2]],
  rain: [['#b8c4d8', 2, 3, 8, 3], ['#b8c4d8', 4, 1, 4, 2], ['#57a0e0', 2, 8, 1, 2], ['#57a0e0', 5, 8, 1, 3], ['#57a0e0', 8, 8, 1, 2]],
  moon: [['#f5e6a8', 3, 1, 6, 10], ['#f5e6a8', 1, 3, 10, 6], ['#dcc77a', 4, 4, 2, 2], ['#dcc77a', 7, 7, 1, 1]],
};
export function icon(k) { if (cache['i' + k]) return cache['i' + k]; const c = mk(14, 14); rects(c.getContext('2d'), I[k], 1, 1); return cache['i' + k] = outline(c); }
const urls = {};
export function iconURL(k) { return urls[k] || (urls[k] = icon(k).toDataURL()); }
export function faceURL(k) {
  if (urls['f' + k]) return urls['f' + k];
  const c = mk(18, 18); c.getContext('2d').drawImage(spr(k, 'd', 0), 0, 0); return urls['f' + k] = c.toDataURL();
}
export { rects };
