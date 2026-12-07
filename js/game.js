import * as D from './data.js';
import { makeTown, drawRoof, drawInside, drawKotatsu, bColor } from './world.js';
import { spr, dirOf, icon, mk } from './sprites.js';
import * as A from './audio.js';
const { HC, HOUSE, OPS, OPK, T, SIZE, WORLD } = D;
const rnd = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1)), clamp = (v, a, b) => v < a ? a : v > b ? b : v, pick = a => a[Math.floor(Math.random() * a.length)];
const hyp = Math.hypot;

export const G = { phase: 'title', run: null, town: null, meta: null, t: 0, hero: { x: HC.x, y: HC.y, dir: 'd', f: 0, mv: false }, on: {}, joy: null, tool: 'hammer', build: 'board', parts: [], texts: [], cam: { x: 0, y: 0 }, shake: 0, paused: false };
const emit = (k, ...a) => G.on[k] && G.on[k](...a);

// ---------- 保存 ----------
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const set = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
G.meta = Object.assign({ pts: 0, best: 0, runs: 0, wis: {}, hist: [] }, get('rb_meta'));
export const saveMeta = () => set('rb_meta', G.meta);
export const hasRun = () => { const r = get('rb_run'); return r && r.v === 1 ? r : null; };
const saveRun = () => set('rb_run', G.run);
const W = id => G.meta.wis[id] || 0;

// ---------- 開始と朝 ----------
export const opMax = (i, n = G.run.ops[i].n) => { const k = OPK[OPS[i].k]; return k.base + k.unit * n; };
export const bagMax = () => D.BAG + W('bag') * 5;
export const bagSum = () => Object.values(G.bag || {}).reduce((a, b) => a + b, 0);
export const can = c => Object.entries(c).every(([k, v]) => G.run.res[k] >= v);
const pay = c => { for (const k in c) G.run.res[k] -= c[k]; emit('res'); };
export function newRun() {
  const res = { ...D.START }; res.wood += W('wood') * 5; res.nail += W('nail') * 5; res.food += W('food') * 3; res.med += W('med'); res.fw += W('fw') * 2; res.fuel += W('fuel') * 2; if (W('bow')) res.bolt += 6;
  const r = G.run = { v: 1, seed: Math.random() * 2 ** 31 | 0, day: 1, res, inj: false, bow: !!W('bow'), hungry: false, ops: OPS.map(o => ({ n: 0, hp: OPK[o.k].base })), traps: [], tower: false, comps: [], core: D.CORE_MAX, weather: 'clear', lines: [], kills: 0 };
  if (W('pal')) r.comps.push({ k: pick(['carp', 'look', 'nurse']), fed: true });
  G.town = makeTown(r.seed); r.rem = G.town.blds.map(b => b.max); r.lines = ['町にゾンビが出た。家族はこたつに隠れている。', '日が暮れるまでに物資を集めよう。']; saveRun(); enterMorning();
}
export function resume() { G.run = hasRun(); G.town = makeTown(G.run.seed); enterMorning(); }
function nextDay(stats) {
  const r = G.run, L = []; r.day++;
  L.push(stats.kills ? `追い払ったゾンビ：${stats.kills}体` : 'ゾンビは来なかった');
  const broke = [];
  r.ops.forEach((o, i) => { const k = OPK[OPS[i].k], n = Math.min(o.n, Math.ceil(Math.max(0, o.hp - k.base) / k.unit)); if (n < o.n || o.hp <= 0) broke.push(OPS[i].name); o.n = n; o.hp = Math.max(k.base, Math.round(o.hp)); });
  if (broke.length) L.push('壊れた所：' + broke.join('・'));
  if (r.core < D.CORE_MAX) { r.core = Math.min(D.CORE_MAX, Math.ceil(r.core) + D.CORE_HEAL); L.push(`こたつを直した（${r.core}/${D.CORE_MAX}）`); }
  if (r.inj && r.comps.some(c => c.k === 'nurse' && c.fed)) { r.inj = false; L.push('看護師がケガを治してくれた'); }
  let ate = 0; r.hungry = r.res.food < 1; if (!r.hungry) { r.res.food--; ate++; }
  for (const c of r.comps) { c.fed = r.res.food >= 2; if (c.fed) { r.res.food -= 2; ate += 2; } else L.push(`${D.COMP[c.k].name}の分の食料がない（今夜は手伝えない）`); }
  L.push(r.hungry ? '食べる物がない。昼に動ける時間が減る' : `食料を${ate}個食べた`);
  r.weather = D.isRaid(r.day) ? 'clear' : pick(['clear', 'clear', 'clear', 'rain', 'moon']);
  r.rem = r.rem.map((v, i) => v > 0 ? v : Math.random() < .3 ? Math.max(1, G.town.blds[i].max - 1) : 0);
  r.lines = L; saveRun(); enterMorning();
}
function enterMorning() { G.phase = 'morning'; G.bike = false; G.lamp = false; G.bag = {}; G.parts = []; G.texts = []; G.zs = []; G.hero.x = HC.x; G.hero.y = HC.y + 36; G.hero.dir = 'd'; G.hero.mv = false; A.music('day'); emit('phase'); emit('res'); }
export function heal() { const r = G.run; if (r.inj && r.res.med > 0) { r.res.med--; r.inj = false; A.play('join'); emit('res'); return true; } return false; }

// ---------- 昼 ----------
const blocked = (x, y) => {
  if (x < 5 || y < 5 || x > WORLD - 5 || y > WORLD - 5) return true;
  if (Math.abs(x - HC.x) < HOUSE.w / 2 && Math.abs(y - HC.y) < HOUSE.h / 2) return true;
  return !!G.town.solid[(y / T | 0) * SIZE + (x / T | 0)];
};
const hit = (x, y, r = 5) => blocked(x - r, y - 3) || blocked(x + r, y - 3) || blocked(x - r, y + 3) || blocked(x + r, y + 3);
function slide(o, dx, dy) {
  let m = false; if (!hit(o.x + dx, o.y)) { o.x += dx; m = true; } if (!hit(o.x, o.y + dy)) { o.y += dy; m = true; } return m;
}
export const DOOR = { x: HC.x - 24, y: HC.y + HOUSE.h / 2 + 8 };
export function startDay(bike) {
  const r = G.run; if (bike && r.res.fuel > 0) { r.res.fuel--; G.bike = true; }
  G.phase = 'day'; G.left = G.full = r.hungry ? D.HUNGRY_SEC : D.DAY_SEC; G.bag = {}; G.hero.x = DOOR.x; G.hero.y = DOOR.y + 4; G.inv = 2; G.search = null; G.follow = null; G.warned = false; G.homeIn = true;
  const F = G.town.free; G.items = []; for (let i = 0; i < 34; i++) { const [x, y] = pick(F); G.items.push({ x, y, k: pick(['wood', 'wood', 'nail', 'nail', 'food']), n: 2 }); }
  const near = [[-70, 92], [64, 90], [90, -20]]; near.forEach(([x, y], i) => G.items.push({ x: HC.x + x, y: HC.y + y, k: ['wood', 'nail', 'wood'][i], n: 2 }));
  G.zs = []; for (let i = 0; i < Math.min(22, 7 + r.day); i++) { let p; do p = pick(F); while (hyp(p[0] - HC.x, p[1] - HC.y) < 230); G.zs.push({ k: 'walk', x: p[0], y: p[1], hx: p[0], hy: p[1], sleep: true, t: rnd(0, 9), dir: 'd' }); }
  G.surv = null; const free = Object.keys(D.COMP).filter(k => !r.comps.some(c => c.k === k));
  if (r.comps.length < 2 && r.day >= 2 && Math.random() < .4) { let p; do p = pick(F); while (hyp(p[0] - HC.x, p[1] - HC.y) < 260 || hyp(p[0] - HC.x, p[1] - HC.y) > 560); G.surv = { k: pick(free), x: p[0], y: p[1], dir: 'd' }; }
  A.music('day'); emit('phase'); emit('res'); if (G.surv) emit('toast', '町のどこかで助けを呼ぶ声がする（地図の光る点）');
}
function bagAdd(k, n) { const a = Math.min(n, bagMax() - bagSum()); if (a > 0) { G.bag[k] = (G.bag[k] || 0) + a; emit('res'); } return a; }
export const heroSpeed = () => 64 * (1 + W('leg') * .08) * (G.run.inj ? .7 : 1) * (G.bike ? 1.5 : 1);
function stepDay(dt) {
  const h = G.hero, r = G.run; G.left -= dt; G.inv -= dt;
  h.mv = false;
  if (G.joy && G.joy.m > .15) { const s = heroSpeed() * Math.min(1, G.joy.m) * dt; h.dir = dirOf(G.joy.x, G.joy.y); slide(h, G.joy.x * s, G.joy.y * s); h.mv = true; }
  // 家に着いたら荷物をおろす
  const home = hyp(h.x - DOOR.x, h.y - DOOR.y) < 20;
  if (home && bagSum()) { const g = []; for (const k in G.bag) if (G.bag[k]) { r.res[k] += G.bag[k]; g.push(`${D.RES[k]}+${G.bag[k]}`); } G.bag = {}; A.play('drop'); say(h.x, h.y - 22, g.slice(0, 4).join(' '), '#fff3b0', 1.8); emit('res'); }
  if (home && G.follow) { r.comps.push({ k: G.follow.k, fed: true }); emit('toast', `${D.COMP[G.follow.k].name}が仲間になった`); G.follow = null; A.play('join'); emit('res'); }
  if (home !== G.homeIn) { G.homeIn = home; emit('home', home); }
  // 拾う
  for (const it of G.items) if (!it.got && hyp(it.x - h.x, it.y - h.y) < 13) { const a = bagAdd(it.k, it.n); if (a) { it.got = true; A.play('pick'); say(it.x, it.y - 14, `${D.RES[it.k]}+${a}`); } else full(); }
  G.items = G.items.filter(i => !i.got);
  // 建物を探す
  let s = null; G.town.blds.forEach((b, i) => { if (hyp(b.dx - h.x, b.dy + 7 - h.y) < 15) s = i; });
  if (s !== null && r.rem[s] > 0) {
    if (bagSum() >= bagMax()) { full(); G.search = null; }
    else {
      if (!G.search || G.search.i !== s) G.search = { i: s, p: 0 }; G.search.p += dt / 1.1;
      if (G.search.p >= 1) { G.search.p = 0; r.rem[s]--; loot(G.town.blds[s]); }
    }
  } else { if (s !== null && (!G.search || G.search.i !== s)) { G.search = { i: s, p: 0 }; say(h.x, h.y - 20, 'からっぽ', '#ddd'); } if (s === null) G.search = null; }
  // 生存者
  if (G.surv && hyp(G.surv.x - h.x, G.surv.y - h.y) < 20) { G.follow = G.surv; G.surv = null; A.play('join'); emit('toast', `${D.COMP[G.follow.k].name}を見つけた。家まで連れて帰ろう`); }
  if (G.follow) { const f = G.follow, d = hyp(h.x - f.x, h.y - f.y); f.mv = d > 16; if (f.mv) { const v = Math.min(d - 15, heroSpeed() * 1.1 * dt); f.dir = dirOf(h.x - f.x, h.y - f.y); f.x += (h.x - f.x) / d * v; f.y += (h.y - f.y) / d * v; } }
  // 昼寝中のゾンビ
  for (const z of G.zs) {
    z.t += dt; const d = hyp(z.x - h.x, z.y - h.y);
    if (z.sleep) { if (d < 34 && G.inv <= 0) { z.sleep = false; z.ch = 6; say(z.x, z.y - 20, '!', '#ff8a70'); } continue; }
    z.ch -= dt; const back = z.ch <= 0, tx = back ? z.hx : h.x, ty = back ? z.hy : h.y, q = hyp(tx - z.x, ty - z.y);
    if (back && (q < 5 || z.ch < -8)) { z.sleep = true; continue; }
    z.dir = dirOf(tx - z.x, ty - z.y); slide(z, (tx - z.x) / (q || 1) * 37 * dt, (ty - z.y) / (q || 1) * 37 * dt);
    if (d < 11 && G.inv <= 0 && !back) {
      G.inv = 2.5; z.ch = 0; A.play('ouch'); G.shake = 3;
      if (!r.inj) { r.inj = true; say(h.x, h.y - 22, 'ケガをした', '#ff8a70', 1.6); emit('toast', 'ケガをして足が遅くなった（薬で治せる）'); } else { G.left -= 5; say(h.x, h.y - 22, '時間 −5秒', '#ff8a70', 1.6); }
      emit('res');
    }
  }
  if (!G.warned && G.left < 20) { G.warned = true; A.play('bell'); emit('toast', 'もうすぐ日が暮れる。家に戻ろう'); }
  if (G.left <= 0) endDay(home);
}
let fullT = 0; function full() { if (G.t - fullT > 1.6) { fullT = G.t; say(G.hero.x, G.hero.y - 22, 'リュックがいっぱい', '#ffd0a0'); A.play('no'); } }
function loot(b) {
  const r = G.run; let k, n; const m = 1 + [0, 0, .3, .7][b.ring] + (Math.random() < .3 ? .4 : 0);
  if (b.type === 'sport' && !r.bow) { r.bow = true; A.play('join'); emit('toast', 'ボウガンを見つけた。夜に使える'); bagAdd('bolt', 4); return; }
  const L = D.BTYPE[b.type].loot, tot = L.reduce((a, l) => a + l[2], 0); let x = Math.random() * tot; for (const l of L) { x -= l[2]; if (x <= 0) { k = l[0]; n = l[1]; break; } }
  if (b.type === 'hard') { const a = bagAdd('wood', Math.round(3 * m)), c = bagAdd('nail', Math.round(3 * m)); say(G.hero.x, G.hero.y - 22, `木材+${a} 釘+${c}`); }
  else { const a = bagAdd(k, Math.max(1, Math.round(n * m))); say(G.hero.x, G.hero.y - 22, `${D.RES[k]}+${a}`); }
  A.play('pick');
}
export function endDay(home) {
  if (G.phase !== 'day') return; const r = G.run;
  if (!home) {
    for (const k in G.bag) r.res[k] += Math.ceil(G.bag[k] / 2); r.inj = true; A.play('ouch');
    emit('toast', G.follow ? '帰りが遅れた。ケガをして荷物を半分落とし、仲間ともはぐれた' : '帰りが遅れた。ケガをして、荷物を半分落とした');
  } else if (bagSum()) for (const k in G.bag) r.res[k] += G.bag[k];
  G.bag = {}; G.follow = null; G.joy = null; G.phase = 'evening'; G.zs = []; G.items = []; G.parts = []; G.texts = []; G.hero.x = HC.x; G.hero.y = HC.y + 36; G.hero.mv = false; G.hero.dir = 'd';
  A.music('eve'); emit('phase'); emit('res');
}

// ---------- 夕方 ----------
export const missing = () => G.run.ops.reduce((a, o, i) => a + Math.max(0, opMax(i) - o.hp), 0);
export const mendCost = () => Math.ceil(missing() / (REP_HP()));
const REP_HP = () => D.REPAIR * D.REPAIR_PER_WOOD;
export function mendAll() { const c = mendCost(), r = G.run; if (!c || r.res.wood < c) return false; r.res.wood -= c; r.ops.forEach((o, i) => o.hp = opMax(i)); A.play('ham'); emit('res'); return true; }
export function craftBolt() { const c = D.BUILD.bolt.cost; if (!G.run.bow || !can(c)) { A.play('no'); return false; } pay(c); G.run.res.bolt += 3; A.play('ham'); emit('res'); return true; }
export function buildTower() { const b = D.BUILD.tower; if (G.run.tower || !can(b.cost)) { A.play('no'); return; } pay(b.cost); G.run.tower = true; A.play('ham'); emit('res'); }
export const trapOK = (x, y) => { const dx = Math.abs(x - HC.x), dy = Math.abs(y - HC.y); return dx < D.YARD - 4 && dy < D.YARD - 4 && (dx > HOUSE.w / 2 + 7 || dy > HOUSE.h / 2 + 7) && !G.run.traps.some(t => hyp(t.x - x, t.y - y) < 14); };
export function tapEvening(x, y) {
  const r = G.run, b = G.build, B = D.BUILD[b], fail = m => { A.play('no'); emit('toast', m); };
  if (b === 'board' || b === 'chest') {
    const kind = b === 'board' ? 'win' : 'door'; let bi = -1, bd = 34; OPS.forEach((o, i) => { const d = hyp(HC.x + o.x - x, HC.y + o.y - y); if (o.k === kind && d < bd) { bd = d; bi = i; } });
    if (bi < 0) return; const o = r.ops[bi]; if (o.n >= OPK[kind].max) return fail('ここはもう補強できない'); if (!can(B.cost)) return fail('材料が足りない');
    pay(B.cost); o.n++; o.hp += OPK[kind].unit; A.play('ham'); puff(HC.x + OPS[bi].x, HC.y + OPS[bi].y, '#e8c898', 6); emit('res');
  } else if (b === 'trap' || b === 'fire') {
    if (r.traps.length >= D.MAX_TRAPS) return fail(`罠は${D.MAX_TRAPS}個まで`); if (!trapOK(x, y)) return fail('そこには置けない'); if (!can(B.cost)) return fail('材料が足りない');
    pay(B.cost); r.traps.push({ k: b, x: Math.round(x), y: Math.round(y) }); A.play('ham'); emit('res');
  }
}

// ---------- 夜 ----------
export function startNight(lamp) {
  const r = G.run; if (lamp && r.res.fuel > 0) { r.res.fuel--; G.lamp = true; } else G.lamp = false;
  G.phase = 'night'; G.left = D.NIGHT_SEC; G.zs = []; G.shots = []; G.lures = []; G.fires = []; G.stat = { kills: 0 }; G.cd = 0; G.act = null; G.tapN = 0; G.aim = { x: HC.x, y: HC.y + 100 }; G.tool = 'bat'; G.coreHurt = 0; G.swing = 0; G.warn = [];
  const n = D.nightCount(r.day, r.weather), kinds = Object.keys(D.Z).filter(k => r.day >= D.Z[k].from || (D.isRaid(r.day) && k === 'big')), tot = kinds.reduce((a, k) => a + D.Z[k].w, 0);
  const main = rnd(0, 6.28), Q = []; let budget = n, wave = 0;
  while (budget > 0) {
    let x = Math.random() * tot, k = 'walk'; for (const q of kinds) { x -= D.Z[q].w; if (x <= 0) { k = q; break; } }
    if (D.isRaid(r.day) && wave === 0) k = 'big';
    const a = Math.random() < .45 ? main + rnd(-.5, .5) : rnd(0, 6.28), at = 2 + 70 * Math.pow(Math.random(), .85); Q.push({ k, a, at }); wave++;
    budget -= k === 'herd' ? 2 : k === 'big' ? 3 : 1;
  }
  G.queue = Q.sort((a, b) => a.at - b.at); G.el = 0;
  G.crew = r.comps.filter(c => c.fed && c.k !== 'nurse').map((c, i) => ({ k: c.k, x: HC.x + (i ? 24 : -24), y: HC.y + 30, dir: 'd', cd: 3 }));
  if (D.isRaid(r.day)) { A.play('raid'); A.music('raid'); emit('toast', '大襲来の夜'); } else A.music('night');
  emit('phase'); emit('res');
}
function spawnPos(a) { const c = Math.cos(a), s = Math.sin(a), k = 112 / Math.max(Math.abs(c), Math.abs(s)); return [HC.x + c * k, HC.y + s * k]; }
function chooseOp(z) {
  // 外側に見えている入口だけを選ぶので、家を突き抜けない
  const c = OPS.map((o, i) => ({ i, d: hyp(HC.x + o.x - z.x, HC.y + o.y - z.y), v: (z.x - HC.x - o.x) * o.nx + (z.y - HC.y - o.y) * o.ny })).filter(o => o.v > 4).sort((a, b) => a.d - b.d);
  if (!c.length) return 0; const br = c.find(o => G.run.ops[o.i].hp <= 0); if (br && Math.random() < .6) return br.i; return c.length > 1 && Math.random() < .4 ? c[1].i : c[0].i;
}
function spawn(k, a) {
  const D0 = D.Z[k], n = k === 'herd' ? 5 : 1; for (let i = 0; i < n; i++) { const [x, y] = spawnPos(a + (n > 1 ? rnd(-.16, .16) : 0)); const hp = D0.hp * D.zScale(G.run.day); const z = { k, x: x + rnd(-5, 5), y: y + rnd(-5, 5), hp, mhp: hp, st: 'rise', t: 0, stun: 0, vx: 0, vy: 0, j: rnd(-9, 9), dir: 'd', an: rnd(0, 5), in: false, don: rnd(0, 1) }; z.op = chooseOp(z); G.zs.push(z); }
}
const IN = { x: HOUSE.w / 2 - HOUSE.wall - 6, y: HOUSE.h / 2 - HOUSE.wall - 6 };
const insideHouse = (x, y) => Math.abs(x - HC.x) < HOUSE.w / 2 + 5 && Math.abs(y - HC.y) < HOUSE.h / 2 + 7;
function hurt(z, d) { z.hp -= d; z.fl = .12; if (z.hp <= 0 && !z.dead) { z.dead = true; G.stat.kills++; G.run.kills++; puff(z.x, z.y - 6, '#e8f0e0', z.k === 'big' ? 16 : 8); A.play('poof'); if (Math.random() < .12) say(z.x, z.y - 18, pick(['おじゃましました', '出直します', 'また明日', '帰ります'])); } }
export function tapNight(x, y, first) {
  if (first) G.tapN = Math.min(2, G.tapN + 1); G.aim = { x, y }; const h = G.hero;
  if (G.tool === 'hammer') { let bi = 0, bd = 1e9; OPS.forEach((o, i) => { const d = hyp(HC.x + o.x - x, HC.y + o.y - y); if (d < bd) { bd = d; bi = i; } }); const o = OPS[bi]; G.act = { tool: 'hammer', op: bi, x: HC.x + o.x - o.nx * 15, y: HC.y + o.y - o.ny * 16 }; }
  else if (G.tool === 'bat') G.act = { tool: 'bat', x: clamp(x, HC.x - IN.x, HC.x + IN.x), y: clamp(y, HC.y - IN.y, HC.y + IN.y) };
  else G.act = { tool: G.tool, x: h.x, y: h.y, tx: x, ty: y };
}
export const releaseNight = () => { G.hold = false; };
// 家の中なら距離、外なら「入口の前に立ち、その入口のすぐ外にいるか」で当たりを決める（どの入口でも同じ届き方にする）
const reach = o => o.ny < 0 ? 10 : o.ny > 0 ? 18 : 13;
function batHits(z) {
  const h = G.hero; if (z.in) return hyp(z.x - h.x, z.y - h.y) < D.BAT.r;
  return OPS.some(o => { const X = HC.x + o.x, Y = HC.y + o.y; if (hyp(h.x - X, h.y - Y) > 24) return false; const out = (z.x - X) * o.nx + (z.y - Y) * o.ny, side = Math.abs((z.x - X) * o.ny + (z.y - Y) * o.nx); return out > -16 && out < reach(o) + 9 && side < 24; });
}
function doAct() {
  const a = G.act, r = G.run, h = G.hero; if (!a || G.cd > 0 || (!G.hold && G.tapN <= 0)) return;
  if (a.tool === 'hammer') {
    const o = r.ops[a.op], m = opMax(a.op); if (o.hp >= m - .01) { G.tapN = 0; return; }
    G.rep = G.rep || 0; if (G.rep <= 0) { if (r.res.wood > 0) { r.res.wood--; G.rep = D.REPAIR_PER_WOOD; emit('res'); } }
    const v = G.rep > 0 ? D.REPAIR : 1; if (G.rep > 0) G.rep--; o.hp = Math.min(m, Math.max(0, o.hp) + v); G.cd = D.REPAIR_CD; G.swing = .12; A.play('ham'); h.dir = dirOf(OPS[a.op].nx, OPS[a.op].ny);
    if (v === 1 && Math.random() < .15) say(h.x, h.y - 20, '木材がない', '#ffb090');
  } else if (a.tool === 'bat') {
    G.cd = D.BAT.cd; G.swing = .18; A.play('swing'); h.dir = dirOf(G.aim.x - h.x, G.aim.y - h.y); let any = false;
    for (const z of G.zs) if (!z.dead && z.st !== 'rise') { if (batHits(z)) { any = true; let kx = z.x - h.x, ky = z.y - h.y; if (!z.in) { kx = OPS[z.op].nx; ky = OPS[z.op].ny; } const q = hyp(kx, ky) || 1, p = z.k === 'big' ? 12 : 46; z.vx = kx / q * p; z.vy = ky / q * p; z.stun = z.k === 'big' ? .12 : .32; hurt(z, D.BAT.dmg + W('bat')); } }
    if (any) { A.play('hit'); G.shake = Math.max(G.shake, 1.5); }
  } else if (a.tool === 'bow') {
    let b = null, bd = 26; for (const z of G.zs) if (!z.dead && z.st !== 'rise') { const d = hyp(z.x - a.tx, z.y - 6 - a.ty); if (d < bd) { bd = d; b = z; } }
    if (!b) { G.tapN = 0; return; } if (r.res.bolt < 1) { G.tapN = 0; A.play('no', .5); emit('toast', '矢がない'); return; }
    r.res.bolt--; G.shots.push({ x: h.x, y: h.y - 8, z: b, dmg: D.BOW.dmg }); G.cd = D.BOW.cd; h.dir = dirOf(b.x - h.x, b.y - h.y); A.play('shot'); emit('res');
  } else if (a.tool === 'fw') {
    G.hold = false; if (insideHouse(a.tx, a.ty)) { G.tapN = 0; emit('toast', '花火は家の外に投げよう'); return; } if (r.res.fw < 1) { G.tapN = 0; A.play('no', .5); emit('toast', '花火がない'); return; }
    r.res.fw--; G.lures.push({ x: clamp(a.tx, HC.x - 108, HC.x + 108), y: clamp(a.ty, HC.y - 108, HC.y + 108), t: D.LURE_SEC }); G.cd = .8; A.play('fw'); emit('res'); G.tapN = 0; G.act = null; return;
  }
  if (G.tapN > 0) G.tapN--;
}
function go(o, tx, ty, v) { const d = hyp(tx - o.x, ty - o.y); if (d < .01) return 0; const s = Math.min(d, v); o.x += (tx - o.x) / d * s; o.y += (ty - o.y) / d * s; if (d > 1) o.dir = dirOf(tx - o.x, ty - o.y); return d - s; }
function stepNight(dt) {
  const r = G.run, h = G.hero; G.left -= dt; G.el += dt; G.cd -= dt; G.swing -= dt; G.coreHurt -= dt;
  while (G.queue.length && G.queue[0].at <= G.el) { const q = G.queue.shift(); spawn(q.k, q.a); }
  const look = G.crew.find(c => c.k === 'look'); G.warn = look ? G.queue.filter(q => q.at - G.el < 5) : [];
  // 主人公
  h.mv = false; if (G.act) { const d = hyp(G.act.x - h.x, G.act.y - h.y); if (d > 3 && G.act.x !== undefined && (G.act.tool === 'hammer' || G.act.tool === 'bat')) { go(h, G.act.x, G.act.y, 105 * (r.inj ? .7 : 1) * dt); h.mv = true; } if (d < 8) doAct(); }
  // 仲間
  for (const c of G.crew) {
    c.mv = false; c.cd -= dt;
    if (c.k === 'carp') { let bi = -1, bd = 3; r.ops.forEach((o, i) => { const m = opMax(i) - o.hp; if (m > bd) { bd = m; bi = i; } }); if (c.op === undefined || c.cd <= 0) { c.op = bi; c.cd = 3; } if (c.op >= 0) { const o = OPS[c.op], s = r.ops[c.op]; const d = go(c, HC.x + o.x - o.nx * 15 + (o.ny ? 11 : 0), HC.y + o.y - o.ny * 16 + (o.nx ? 11 : 0), 60 * dt); c.mv = d > 1; if (d < 2 && s.hp < opMax(c.op)) { s.hp = Math.min(opMax(c.op), Math.max(0, s.hp) + 1.5 * dt); c.wk = true; } else c.wk = false; } }
    else { c.x = r.tower ? HC.x + 45 : HC.x + 30; c.y = HC.y - 62 + (r.tower ? 4 : 24); if (c.cd <= 0) { const v = G.zs.filter(z => !z.dead && z.st !== 'rise'); if (v.length) { v.sort((a, b) => hyp(a.x - c.x, a.y - c.y) - hyp(b.x - c.x, b.y - c.y)); G.shots.push({ x: c.x, y: c.y - 8, z: v[0], dmg: 5 }); c.dir = dirOf(v[0].x - c.x, v[0].y - c.y); A.play('shot'); c.cd = 4; } } }
  }
  for (const l of G.lures) l.t -= dt; G.lures = G.lures.filter(l => l.t > 0);
  for (const f of G.fires) { f.t -= dt; for (const z of G.zs) if (!z.dead && hyp(z.x - f.x, z.y - f.y) < 26) hurt(z, 6 * dt); } G.fires = G.fires.filter(f => f.t > 0);
  for (const s of G.shots) { const d = go(s, s.z.x, s.z.y - 7, 280 * dt); s.a = Math.atan2(s.z.y - 7 - s.y, s.z.x - s.x) || s.a; if (d < 3) { s.end = true; if (!s.z.dead) { hurt(s.z, s.dmg); A.play('hit'); } } } G.shots = G.shots.filter(s => !s.end);
  // ゾンビ
  const wet = r.weather === 'rain' ? 1.5 : 1;
  for (const z of G.zs) {
    z.t += dt; z.an += dt; z.fl -= dt; z.hitting = false; if (z.st === 'rise') { if (z.t > .9) z.st = 'go'; continue; }
    const K = D.Z[z.k];
    if (z.stun > 0) { z.stun -= dt; if (!z.held) { const nx = z.x + z.vx * dt, ny = z.y + z.vy * dt; if (z.in) { z.x = clamp(nx, HC.x - IN.x, HC.x + IN.x); z.y = clamp(ny, HC.y - IN.y, HC.y + IN.y); } else if (!insideHouse(nx, ny) || insideHouse(z.x, z.y)) { z.x = nx; z.y = ny; } } continue; } z.held = false;
    if (!z.in) {
      for (const t of r.traps) if (!t.used && hyp(t.x - z.x, t.y - z.y) < 10) { t.used = true; if (t.k === 'trap') { z.stun = 5; z.held = true; z.vx = z.vy = 0; A.play('snap'); say(z.x, z.y - 18, 'ガチャン', '#fff'); } else { G.fires.push({ x: t.x, y: t.y, t: 5 }); A.play('fire'); } }
      let L = null; for (const l of G.lures) if (z.k === 'herd' || hyp(l.x - z.x, l.y - z.y) < 95) L = l;
      if (L) { z.lured = true; const px = z.x, py = z.y; if (hyp(L.x - z.x, L.y - z.y) > 10) { go(z, L.x, L.y, K.sp * 1.5 * dt); if (insideHouse(z.x, z.y) && !insideHouse(px, py)) { z.x = px; z.y = py; const s = K.sp * dt; if (Math.abs(px - HC.x) > HOUSE.w / 2 + 4) z.y += Math.sign(L.y - py) * s; else z.x += Math.sign(L.x - px) * s; } } continue; }
      if (z.lured) { z.lured = false; z.op = chooseOp(z); }
      const o = OPS[z.op], s = r.ops[z.op], ax = HC.x + o.x + o.nx * 13 + (o.ny ? z.j : 0), ay = HC.y + o.y + o.ny * reach(o) + (o.nx ? z.j : 0);
      if (s.hp > 0) {
        if (go(z, ax, ay, K.sp * dt) < 1) {
          z.dir = dirOf(-o.nx, -o.ny); z.hitting = true; s.hp -= K.dps * wet * dt; s.sh = .1; z.don -= dt; if (z.don <= 0) { z.don = z.k === 'big' ? 1.1 : rnd(1.4, 2.4); A.play('don', .12); say(HC.x + o.x + o.nx * 12 + rnd(-8, 8), HC.y + o.y + o.ny * 14 - 6, 'ドン', z.k === 'big' ? '#ff9a70' : '#ffe6a0', .6); }
          if (s.hp <= 0) { s.hp = 0; A.play('crash'); G.shake = 6; puff(HC.x + o.x, HC.y + o.y, '#c98d55', 14); emit('toast', `${o.name}が破られた`); }
        }
      } else { const d = go(z, HC.x + o.x - o.nx * 16, HC.y + o.y - o.ny * 16, K.sp * 1.2 * dt); if (d < 1) z.in = true; }
    } else {
      const a = Math.atan2(z.y - HC.y, z.x - HC.x), d = go(z, HC.x + Math.cos(a) * 22, HC.y + Math.sin(a) * 18, K.sp * 1.2 * dt);
      if (hyp(z.x - h.x, z.y - h.y) < 10 && !r.inj && Math.random() < dt * .35) { r.inj = true; A.play('ouch'); say(h.x, h.y - 22, 'ケガをした', '#ff8a70', 1.5); emit('res'); }
      if (d < 1) { z.hitting = true; z.dir = dirOf(HC.x - z.x, HC.y - z.y); r.core -= K.dps * dt; G.coreHurt = .2; z.don -= dt; if (z.don <= 0) { z.don = 1; A.play('don', .12); say(HC.x + rnd(-10, 10), HC.y - 20, pick(['ぎゃー', 'こないで', 'ひえー']), '#ffb0a0', .7); } if (r.core <= 0) return over(); }
    }
  }
  // 押し合い
  for (let i = 0; i < G.zs.length; i++) for (let j = i + 1; j < G.zs.length; j++) { const a = G.zs[i], b = G.zs[j]; if (a.in !== b.in || a.hitting || b.hitting) continue; const dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) < 7 && Math.abs(dy) < 7) { const d = hyp(dx, dy) || 1, p = 6 * dt; const ax = a.x - dx / d * p, bx = b.x + dx / d * p; if (!insideHouse(ax, a.y) || a.in) a.x = ax; if (!insideHouse(bx, b.y) || b.in) b.x = bx; } }
  G.zs = G.zs.filter(z => !z.dead); r.traps = r.traps.filter(t => !t.used);
  for (const o of r.ops) if (o.sh > 0) o.sh -= dt;
  A.setThreat(clamp(G.zs.length / 16, 0, 1));
  if (G.left <= 0 || (!G.queue.length && !G.zs.length && G.el > 3)) dawn();
}
function dawn() { for (const z of G.zs) puff(z.x, z.y - 6, '#fff3b0', 6); G.zs = []; G.phase = 'dawn'; G.dawnT = 0; G.act = null; G.hold = false; G.hero.mv = false; A.music('none'); A.play('dawn'); emit('phase'); }
function over() {
  const r = G.run, d = r.day - 1, m = G.meta, p = D.ptsOf(d) + 1, best = d > m.best; m.pts += p; m.best = Math.max(m.best, d); m.runs++; m.hist.unshift({ d, k: r.kills }); m.hist.length = Math.min(m.hist.length, 10); saveMeta(); set('rb_run', null);
  G.phase = 'over'; G.result = { d, p, best, k: r.kills }; G.act = null; G.hold = false; r.core = 0; A.music('none'); A.play('over'); emit('phase');
}

// ---------- 共通 ----------
function say(x, y, s, c = '#fff', t = 1.1) { G.texts.push({ x, y, s, c, t, m: t }); if (G.texts.length > 24) G.texts.shift(); }
function puff(x, y, c, n) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(8, 34); G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 8, t: rnd(.3, .7), c, s: ri(1, 3) }); } }
export function step(dt) {
  G.t += dt; if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 14);
  if (G.phase === 'day') stepDay(dt); else if (G.phase === 'night') stepNight(dt); else if (G.phase === 'dawn') { G.dawnT += dt; if (G.dawnT > 2.4) nextDay(G.stat); }
  for (const p of G.parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; } G.parts = G.parts.filter(p => p.t > 0);
  for (const s of G.texts) { s.t -= dt; s.y -= 9 * dt; } G.texts = G.texts.filter(s => s.t > 0);
}

// ---------- 描画 ----------
export const V = { w: 180, h: 320, S: 2, cssW: 390, cssH: 700, top: 90, bot: 120, dpr: 1 };
let cv, g, fx, f, dark, dg;
export function initView(c, o) { cv = c; g = c.getContext('2d'); fx = o; f = o.getContext('2d'); dark = mk(1, 1); dg = dark.getContext('2d'); }
export function layout() {
  const house = G.phase !== 'day'; let w = 180; if (house) w = Math.max(232, Math.ceil(236 * V.cssW / Math.max(200, V.cssH - V.top - V.bot)));
  const S = V.cssW / w, h = Math.ceil(V.cssH / S); if (V.w !== w || V.h !== h || cv.width !== w) { V.w = w; V.h = h; cv.width = dark.width = w; cv.height = dark.height = h; } V.S = S;
  const fw = Math.round(V.cssW * V.dpr), fh = Math.round(V.cssH * V.dpr); if (fx.width !== fw || fx.height !== fh) { fx.width = fw; fx.height = fh; }
  if (house) { G.cam.x = HC.x - w / 2; G.cam.y = HC.y - (V.top + (V.cssH - V.top - V.bot) / 2) / S; }
  else { G.cam.x = clamp(G.hero.x - w / 2, 0, WORLD - w); G.cam.y = clamp(G.hero.y - h * .5, -V.top / S, WORLD - h + 30); }
}
export const toWorld = (px, py) => [px / V.S + G.cam.x, py / V.S + G.cam.y];
function body(o, k, lift = 0) { const fr = o.mv ? 1 + (Math.floor(G.t * 8) % 2) : 0, s = spr(k, o.dir, fr); g.fillStyle = 'rgba(20,16,40,.3)'; g.fillRect(Math.round(o.x) - 5, Math.round(o.y) + 1, 10, 2); g.drawImage(s, Math.round(o.x) - 9, Math.round(o.y) - 19 - lift); }
function zbody(z) {
  const k = z.k, big = k === 'big', mv = !z.sleep && !(z.stun > 0), fr = mv ? 1 + (Math.floor((z.an || z.t) * (k === 'run' ? 9 : 4)) % 2) : 0, s = spr(k, z.dir, fr), sc = big ? 1.5 : k === 'herd' ? .85 : 1, w = Math.round(18 * sc), h = Math.round(22 * sc), x = Math.round(z.x - w / 2) + (z.held ? Math.round(Math.sin(G.t * 30)) : 0), y = Math.round(z.y + 3 - h);
  g.fillStyle = 'rgba(20,16,40,.3)'; g.fillRect(Math.round(z.x - 5 * sc), Math.round(z.y) + 1, Math.round(10 * sc), 2);
  if (z.st === 'rise') { const q = clamp(z.t / .9, .1, 1), hh = Math.round(h * q); g.drawImage(s, 0, 0, 18, Math.max(1, Math.round(22 * q)), x, y + h - hh, w, hh); g.fillStyle = '#7a5a40'; g.fillRect(x + 2, y + h - 3, w - 4, 3); return; }
  if (z.sleep) { g.save(); g.translate(Math.round(z.x), Math.round(z.y)); g.rotate(-Math.PI / 2); g.drawImage(s, -9, -11); g.restore(); return; }
  if (z.fl > 0) g.filter = 'brightness(2.2)'; g.drawImage(s, x, y - (z.hitting && Math.floor(G.t * 6) % 2 ? 1 : 0), w, h); if (z.fl > 0) g.filter = 'none';
}
export function render() {
  layout(); const { w, h } = V, r = G.run, ph = G.phase, ox = G.cam.x + (G.shake ? rnd(-G.shake, G.shake) : 0), oy = G.cam.y + (G.shake ? rnd(-G.shake, G.shake) : 0), X = Math.round(ox), Y = Math.round(oy);
  g.imageSmoothingEnabled = false; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#5d8f50'; g.fillRect(0, 0, w, h);
  if (!G.town) return; g.translate(-X, -Y); g.drawImage(G.town.canvas, 0, 0);
  if (ph === 'day') {
    drawRoof(g);
    for (const [i, b] of G.town.blds.entries()) if (r.rem[i] <= 0 && b.dx > X - 20 && b.dx < X + w + 20) { g.fillStyle = '#20182e'; g.fillRect(b.dx - 5, b.dy - 12, 10, 12); }
      else if (r.rem[i] > 0 && Math.abs(b.dx - G.hero.x) < 110) { const a = Math.round(Math.sin(G.t * 4 + i)); g.fillStyle = '#20182e'; g.fillRect(b.dx - 4, b.dy + 2 + a, 8, 4); g.fillRect(b.dx - 2, b.dy + a, 4, 2); g.fillStyle = '#fff3b0'; g.fillRect(b.dx - 3, b.dy + 3 + a, 6, 2); g.fillRect(b.dx - 1, b.dy + 1 + a, 2, 2); }
    for (const i of G.items) { g.fillStyle = 'rgba(20,16,40,.3)'; g.fillRect(i.x - 5, i.y + 5, 10, 2); g.drawImage(icon(i.k), Math.round(i.x - 7), Math.round(i.y - 8 + Math.sin(G.t * 3 + i.x) * 1.5)); }
    const L = [...G.zs.map(z => [z.y, () => zbody(z)]), [G.hero.y, () => { if (!(G.inv > 0 && G.inv < 2.4 && Math.floor(G.t * 12) % 2)) { if (G.bike) g.drawImage(icon('bike'), Math.round(G.hero.x) - 7, Math.round(G.hero.y) - 8); body(G.hero, 'hero', G.bike ? 4 : 0); } }]];
    if (G.surv) L.push([G.surv.y, () => body(G.surv, G.surv.k, Math.floor(G.t * 4) % 2)]); if (G.follow) L.push([G.follow.y, () => body(G.follow, G.follow.k)]);
    L.sort((a, b) => a[0] - b[0]).forEach(a => a[1]());
    const q = clamp(1 - G.left / 35, 0, 1); if (q > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(226,104,52,${q * .3})`; g.fillRect(0, 0, w, h); g.fillStyle = `rgba(50,30,90,${q * q * .4})`; g.fillRect(0, 0, w, h); }
  } else {
    drawInside(g, r.ops, r.tower); drawKotatsu(g, G.t, G.coreHurt > 0);
    for (const t of r.traps) g.drawImage(icon(t.k === 'fire' ? 'fuel' : 'trap'), t.x - 7, t.y - 8);
    if (ph === 'evening' && (G.build === 'trap' || G.build === 'fire')) { g.fillStyle = 'rgba(255,243,176,.16)'; const a = D.YARD - 4; g.fillRect(HC.x - a, HC.y - a, a * 2, a - 71); g.fillRect(HC.x - a, HC.y + 71, a * 2, a - 71); g.fillRect(HC.x - a, HC.y - 71, a - 63, 142); g.fillRect(HC.x + 63, HC.y - 71, a - 63, 142); }
    const L = [...G.zs.map(z => [z.y, () => zbody(z)]), [G.hero.y, () => hero()]];
    const crew = ph === 'night' || ph === 'dawn' || ph === 'over' ? G.crew || [] : r.comps.map((c, i) => ({ k: c.k, x: HC.x + (i ? 26 : -26), y: HC.y + 38, dir: 'd' })); crew.forEach(c => L.push([c.y + (c.k === 'look' ? 99 : 0), () => body(c, c.k, c.wk && Math.floor(G.t * 8) % 2 ? 1 : 0)]));
    L.sort((a, b) => a[0] - b[0]).forEach(a => a[1]());
    for (const q of G.fires || []) if (ph === 'night') for (let i = 0; i < 12; i++) { const a = i * 2.4, d = (i * 7 % 22), hh = 5 + Math.round(Math.abs(Math.sin(G.t * 9 + i)) * 7), x = Math.round(q.x + Math.cos(a) * d), y = Math.round(q.y + Math.sin(a) * d); g.fillStyle = '#e8622e'; g.fillRect(x - 3, y - hh, 6, hh); g.fillStyle = '#ffcf4d'; g.fillRect(x - 1, y - hh + 3, 3, hh - 3); }
    for (const s of G.shots || []) { g.save(); g.translate(s.x, s.y); g.rotate(s.a || 0); g.fillStyle = '#d9a566'; g.fillRect(-6, -1, 9, 1); g.fillStyle = '#e8eef6'; g.fillRect(3, -2, 3, 3); g.restore(); }
    if (ph === 'night' || ph === 'over' || ph === 'dawn') darkness(X, Y);
    if (ph === 'evening') { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(226,104,52,.2)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(70,40,110,.2)'; g.fillRect(0, 0, w, h); }
    if (r.weather === 'rain' && (ph === 'night' || ph === 'over')) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(160,190,235,.4)'; for (let i = 0; i < 70; i++) g.fillRect((i * 71 + G.t * 30 | 0) % w, (i * 137 + G.t * 330 * (1 + i % 3 * .2) | 0) % h, 1, 6); }
  }
  g.setTransform(1, 0, 0, 1, -X, -Y); for (const p of G.parts) { g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
  g.setTransform(1, 0, 0, 1, 0, 0); overlay();
}
function hero() {
  const h = G.hero; body(h, 'hero'); if (G.phase !== 'night') return; const k = G.tool === 'fw' ? 'fw' : G.tool, a = Math.atan2(G.aim.y - h.y, G.aim.x - h.x), sw = G.swing > 0 ? (.5 - G.swing / .18) * 2.4 : -.5;
  g.save(); g.translate(Math.round(h.x), Math.round(h.y) - 7); g.rotate(a + sw); g.translate(9, 0); g.rotate(Math.PI / 4); g.drawImage(icon(k), -7, -7); g.restore();
}
function darkness(X, Y) {
  const { w, h } = V, r = G.run, k = G.phase === 'dawn' ? clamp(1 - G.dawnT / 2, 0, 1) : 1, al = (r.weather === 'moon' ? .8 : .93) * k;
  dg.globalCompositeOperation = 'source-over'; dg.clearRect(0, 0, w, h); dg.fillStyle = `rgba(9,10,32,${al})`; dg.fillRect(0, 0, w, h); dg.globalCompositeOperation = 'destination-out';
  const C = (x, y, rad, a) => { dg.fillStyle = `rgba(0,0,0,${a})`; for (const m of [1, .84, .66]) { dg.beginPath(); dg.arc(x - X, y - Y, rad * m, 0, 7); dg.fill(); } };
  dg.fillStyle = 'rgba(0,0,0,.55)'; dg.fillRect(HC.x - 48 - X, HC.y - 56 - Y, 96, 112); C(HC.x, HC.y, 34, .3);
  if (r.tower) C(HC.x, HC.y, 112, .12);
  const H = G.hero, a = Math.atan2(G.aim.y - H.y, G.aim.x - H.x), len = G.lamp ? 150 : 105, an = G.lamp ? .62 : .44; C(H.x, H.y - 6, G.lamp ? 44 : 32, .4);
  for (const m of [1, .86, .7]) { dg.fillStyle = 'rgba(0,0,0,.52)'; dg.beginPath(); dg.moveTo(H.x - X, H.y - 6 - Y); dg.arc(H.x - X, H.y - 6 - Y, len * m, a - an * (.6 + m * .4), a + an * (.6 + m * .4)); dg.fill(); }
  for (const l of G.lures || []) C(l.x, l.y, 46 + Math.sin(G.t * 20) * 4, .4); for (const q of G.fires || []) C(q.x, q.y, 44 + Math.sin(G.t * 17) * 3, .4);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(dark, 0, 0); g.restore();
  g.setTransform(1, 0, 0, 1, -X, -Y);
  for (const z of G.zs) if (z.k === 'glow' && z.st !== 'rise') { g.globalAlpha = .18; g.fillStyle = '#d8ff7a'; g.beginPath(); g.arc(z.x, z.y - 8, 15 + Math.sin(G.t * 5) * 2, 0, 7); g.fill(); g.globalAlpha = .9; zbody(z); g.globalAlpha = 1; }
    else if (z.st !== 'rise' && z.dir !== 'u') { const b = z.k === 'big' ? 1.5 : 1; g.fillStyle = z.k === 'run' ? 'rgba(255,170,130,.6)' : 'rgba(255,255,220,.5)'; const y = Math.round(z.y - 14 * b), x = Math.round(z.x), s = z.dir === 'r' ? 3 : z.dir === 'l' ? -5 : -2; g.fillRect(x + s, y, 1, 1); g.fillRect(x + s + 3, y, 1, 1); }
  for (const l of G.lures || []) for (let i = 0; i < 14; i++) { const q = (G.t * 1.6 + i / 14) % 1, b = i * 2.4; g.fillStyle = ['#ffcf4d', '#ff7a8a', '#7ad0ff', '#fff'][i % 4]; g.globalAlpha = 1 - q; g.fillRect(Math.round(l.x + Math.cos(b) * q * 30), Math.round(l.y + Math.sin(b) * q * 30 - 6), 2, 2); } g.globalAlpha = 1;
}
const FONT = 'RB, sans-serif';
function overlay() { // 文字とゲージは高解像度で重ねる
  const S = V.S, d = V.dpr, r = G.run, ph = G.phase, sx = x => (x - G.cam.x) * S, sy = y => (y - G.cam.y) * S; f.setTransform(d, 0, 0, d, 0, 0); f.clearRect(0, 0, V.cssW, V.cssH); f.textAlign = 'center'; f.textBaseline = 'middle'; f.lineJoin = 'round';
  const txt = (s, x, y, z, c) => { f.font = `${z}px ${FONT}`; f.lineWidth = 4; f.strokeStyle = '#20182e'; f.strokeText(s, x, y); f.fillStyle = c; f.fillText(s, x, y); };
  const bar = (x, y, w, q, c, hh = 5) => { f.fillStyle = '#20182e'; f.fillRect(x - w / 2 - 2, y - 2, w + 4, hh + 4); f.fillStyle = '#5a4a6a'; f.fillRect(x - w / 2, y, w, hh); f.fillStyle = c; f.fillRect(x - w / 2, y, w * clamp(q, 0, 1), hh); };
  if (ph === 'evening' || ph === 'night') {
    OPS.forEach((o, i) => { const s = r.ops[i], m = opMax(i), q = s.hp / m, x = sx(HC.x + o.x - o.nx * 26), y = sy(HC.y + o.y - o.ny * (o.ny > 0 ? 27 : 22)); if (ph === 'night' && q > .995) return; bar(x, y - 3, o.nx ? 30 : 38, q, q > .5 ? '#8fd46a' : q > .22 ? '#ffcf4d' : '#ff6a55');
      if (ph === 'evening') txt(`${Math.ceil(s.hp)}`, x, y + 11, 11, '#fff'); });
    if (r.core < D.CORE_MAX || ph === 'night') bar(sx(HC.x), sy(HC.y - 23), 56, r.core / D.CORE_MAX, G.coreHurt > 0 ? '#ff6a55' : '#f2932e', 6);
    if (ph === 'evening') { const kind = { board: 'win', chest: 'door' }[G.build]; if (kind) OPS.forEach((o, i) => { if (o.k !== kind || r.ops[i].n >= OPK[kind].max) return; const a = 3 + Math.sin(G.t * 5) * 2, W2 = (o.nx ? 16 : 30) * S, H2 = (o.nx ? 30 : 16) * S; f.strokeStyle = '#fff3b0'; f.lineWidth = 3; f.strokeRect(sx(HC.x + o.x) - W2 / 2 - a, sy(HC.y + o.y) - H2 / 2 - a, W2 + a * 2, H2 + a * 2); }); }
    for (const z of G.zs) if (z.hp < z.mhp && !z.dead) bar(sx(z.x), sy(z.y - (z.k === 'big' ? 34 : 23)), z.k === 'big' ? 34 : 20, z.hp / z.mhp, '#b5e08a', 3);
    if (ph === 'night') for (const q of G.warn) { const c = Math.cos(q.a), s = Math.sin(q.a), k = 98 / Math.max(Math.abs(c), Math.abs(s)), x = sx(HC.x + c * k), y = sy(HC.y + s * k); f.save(); f.translate(x, y); f.rotate(q.a + Math.PI); f.globalAlpha = .55 + Math.sin(G.t * 10) * .4; f.fillStyle = q.k === 'big' ? '#ff6a55' : '#ffcf4d'; f.beginPath(); f.moveTo(10, 0); f.lineTo(-6, -8); f.lineTo(-6, 8); f.fill(); f.restore(); }
  }
  if (ph === 'day') {
    const h = G.hero;
    if (G.search && r.rem[G.search.i] > 0) { bar(sx(h.x), sy(h.y - 27), 44, G.search.p, '#ffcf4d', 6); txt(D.BTYPE[G.town.blds[G.search.i].type].name, sx(h.x), sy(h.y - 27) - 13, 12, '#fff'); }
    if (G.surv) txt('たすけて！', sx(G.surv.x), sy(G.surv.y - 26), 13, '#fff3b0');
    for (const z of G.zs) if (z.sleep) { const q = (z.t * .5) % 1; f.globalAlpha = 1 - q; txt('Z', sx(z.x + 8 + q * 5), sy(z.y - 8 - q * 10), 10 + q * 5, '#dff0ff'); f.globalAlpha = 1; }
    // 家の方向
    const dx = HC.x - h.x, dy = HC.y + 40 - h.y, dd = hyp(dx, dy); if (dd > 120) { const a = Math.atan2(dy, dx), x = sx(h.x) + Math.cos(a) * 62, y = sy(h.y - 8) + Math.sin(a) * 62; f.save(); f.translate(x, y); f.rotate(a); f.fillStyle = '#20182e'; f.beginPath(); f.moveTo(15, 0); f.lineTo(-9, -12); f.lineTo(-9, 12); f.fill(); f.fillStyle = G.left < 20 && Math.floor(G.t * 4) % 2 ? '#ff6a55' : '#ffcf4d'; f.beginPath(); f.moveTo(11, 0); f.lineTo(-6, -8); f.lineTo(-6, 8); f.fill(); f.restore(); txt('家', sx(h.x) + Math.cos(a) * 84, sy(h.y - 8) + Math.sin(a) * 84, 13, '#fff'); }
    // 地図
    const M = 92, mx = V.cssW - M - 10, my = V.top + 8, k = M / SIZE; f.fillStyle = '#20182e'; f.fillRect(mx - 3, my - 3, M + 6, M + 6); f.imageSmoothingEnabled = false; f.drawImage(G.town.mini, mx, my, M, M);
    G.town.blds.forEach((b, i) => { f.fillStyle = r.rem[i] > 0 ? bColor(b) : '#4a4658'; f.fillRect(mx + b.x * k, my + b.y * k, b.w * k, b.h * k); });
    f.fillStyle = '#20182e'; f.fillRect(mx + 39 * k, my + 38.5 * k, 8 * k, 9 * k); f.fillStyle = '#ff5a48'; f.fillRect(mx + 40 * k, my + 39.5 * k, 6 * k, 7 * k);
    const dot = (o, c, z) => { f.fillStyle = '#20182e'; f.beginPath(); f.arc(mx + o.x / T * k, my + o.y / T * k, z + 1.5, 0, 7); f.fill(); f.fillStyle = c; f.beginPath(); f.arc(mx + o.x / T * k, my + o.y / T * k, z, 0, 7); f.fill(); };
    if (G.surv) dot(G.surv, '#fff36a', 3 + Math.sin(G.t * 6)); dot(h, '#fff', 3);
    if (G.joy && G.joy.on) { f.globalAlpha = .4; f.strokeStyle = '#fff'; f.lineWidth = 3; f.beginPath(); f.arc(G.joy.sx, G.joy.sy, 42, 0, 7); f.stroke(); f.fillStyle = '#fff'; f.beginPath(); f.arc(G.joy.sx + G.joy.x * G.joy.m * 42, G.joy.sy + G.joy.y * G.joy.m * 42, 18, 0, 7); f.fill(); f.globalAlpha = 1; }
  }
  for (const s of G.texts) { f.globalAlpha = clamp(s.t / s.m * 2, 0, 1); txt(s.s, clamp(sx(s.x), 50, V.cssW - 50), sy(s.y), 14, s.c); } f.globalAlpha = 1;
  if (ph === 'dawn') txt('夜明けだ！', V.cssW / 2, sy(HC.y - 90), 30, '#fff3b0');
}
export { slide, W, blocked };
