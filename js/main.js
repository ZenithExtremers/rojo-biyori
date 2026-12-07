import * as D from './data.js';
import * as A from './audio.js';
import { iconURL, faceURL } from './sprites.js';
import * as M from './game.js';
const { G, V } = M, $ = s => document.querySelector(s);
const app = $('#app'), hud = $('#hud'), bar = $('#bar'), panel = $('#panel'), toastEl = $('#toast'), touch = $('#touch');
const ic = k => `<img class="ic" src="${iconURL(k)}" alt="">`;
M.initView($('#cv'), $('#fx'));

// ---------- 画面サイズ ----------
function size() {
  const W = innerWidth, H = innerHeight, w = Math.min(W, Math.round(H * .66)); app.style.width = w + 'px'; V.cssW = w; V.cssH = H; V.dpr = Math.min(3, devicePixelRatio || 1); measure();
}
function measure() { V.top = hud.hidden ? 0 : hud.offsetHeight; V.bot = bar.hidden || bar.classList.contains('clear') ? 0 : bar.offsetHeight; const d = G.phase === 'day'; toastEl.style.top = d ? 'auto' : V.top + 8 + 'px'; toastEl.style.bottom = d ? 'calc(env(safe-area-inset-bottom) + 76px)' : 'auto'; }
addEventListener('resize', size); document.fonts && document.fonts.ready.then(size);

// ---------- 上の表示 ----------
let tt; function toast(s) { toastEl.innerHTML = ''; const e = document.createElement('span'); e.textContent = s; toastEl.append(e); toastEl.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('on'), 2600); }
G.on.toast = toast;
function res() {
  const r = G.run; if (!r) return; $('#day').textContent = `${r.day}日目`;
  const b = G.phase === 'day' ? G.bag : {}; $('#res').innerHTML = Object.keys(D.RES).map(k => `<span title="${D.RES[k]}"><img src="${iconURL(k)}" alt="${D.RES[k]}">${r.res[k]}${b[k] ? `<em>+${b[k]}</em>` : ''}</span>`).join('');
  if (G.phase === 'evening' || G.phase === 'night') drawBar();
}
G.on.res = res;
function clock() {
  const c = $('#clock'), i = c.firstElementChild, s = c.lastElementChild, p = G.phase; let w = 100, t = '', k = '';
  if (p === 'day') { w = G.left / G.full * 100; t = `日暮れまで ${Math.ceil(G.left)}秒　荷物 ${M.bagSum()}/${M.bagMax()}`; k = G.left < 20 ? 'late' : ''; }
  else if (p === 'night') { w = 100 - G.left / D.NIGHT_SEC * 100; t = `夜明けまで ${Math.max(0, Math.ceil(G.left))}秒`; k = 'night'; }
  else if (p === 'evening') { t = G.run.inj ? '夕方（ケガをしている）' : '夕方'; k = 'late'; } else t = p === 'morning' ? '朝' : '';
  i.style.width = Math.max(0, w) + '%'; if (s.textContent !== t) s.textContent = t; if (c.className !== k) c.className = k;
}

// ---------- 下の操作 ----------
const costHTML = c => `<span class="cost">${Object.entries(c).map(([k, v]) => `<s class="${G.run.res[k] < v ? 'ng' : ''}"><img src="${iconURL(k)}" alt="${D.RES[k]}">${v}</s>`).join('')}</span>`;
let lamp = false;
function drawBar() {
  const r = G.run, p = G.phase; bar.className = '';
  if (p === 'evening') {
    const B = D.BUILD, t = (k, i) => { const off = !M.can(B[k].cost) || (k === 'tower' && r.tower) || (k === 'bolt' && !r.bow); return `<button class="tool ${G.build === k ? 'on' : ''} ${off ? 'off' : ''}" data-b="${k}">${ic(i)}${k === 'tower' && r.tower ? '建設済み' : B[k].name}${costHTML(B[k].cost)}</button>`; };
    const mc = M.mendCost();
    bar.innerHTML = `<p class="hint">${B[G.build].hint}</p><div class="tools">${t('board', 'board')}${t('chest', 'chest')}${t('trap', 'trap')}${t('fire', 'fire')}${t('tower', 'tower')}${t('bolt', 'bolt')}</div>
    <div class="acts"><button class="btn sub" data-a="mend" ${mc && r.res.wood >= mc ? '' : 'disabled'}>${ic('hammer')}${mc ? `修理 木材${mc}` : '傷みなし'}</button><button class="btn sub ${lamp ? 'on' : ''}" data-a="lamp" ${r.res.fuel ? '' : 'disabled'}>${ic('light')}強い灯り 燃料1</button>${r.inj ? `<button class="btn sub" data-a="heal" ${r.res.med ? '' : 'disabled'}>${ic('med')}治す</button>` : ''}</div>
    <div class="acts"><button class="btn main" data-a="night">${ic(r.weather === 'clear' ? 'moon' : r.weather)}${D.isRaid(r.day) ? '大襲来の夜を迎える' : '夜を迎える'}</button></div>`;
  } else if (p === 'night') {
    const t = (k, n, c) => `<button class="tool ${G.tool === k ? 'on' : ''} ${c === 0 ? 'off' : ''}" data-t="${k}">${ic(k)}${n}${c === undefined ? '' : ` ${c}`}</button>`;
    bar.innerHTML = `<div class="tools">${t('bat', 'バット')}${t('hammer', '修理', r.res.wood)}${r.bow ? t('bow', 'ボウガン', r.res.bolt) : ''}${t('fw', '花火', r.res.fw)}</div>`;
  }
}
bar.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.t) { G.tool = d.t; G.act = null; A.play('ui'); drawBar(); }
  else if (d.b) { if (d.b === 'tower') M.buildTower(); else if (d.b === 'bolt') { if (!G.run.bow) toast('ボウガンはスポーツ用品店で見つかる'); M.craftBolt(); } else { G.build = d.b; A.play('ui'); } drawBar(); }
  else if (d.a === 'mend') M.mendAll(); else if (d.a === 'heal') M.heal(); else if (d.a === 'lamp') { lamp = !lamp; A.play('ui'); drawBar(); }
  else if (d.a === 'night') { A.play('ui'); const l = lamp; lamp = false; M.startNight(l); if (G.run.day === 1) toast('窓を叩くゾンビをタップしてバットで追い払おう'); }
  else if (d.a === 'home') { A.play('ui'); M.endDay(true); }
});
G.on.home = h => { if (G.phase !== 'day') return; bar.hidden = !h; bar.className = 'clear'; bar.innerHTML = h ? '<button class="btn main" data-a="home" style="flex:none">探索を終えて補強する</button>' : ''; measure(); };

// ---------- 場面の切り替え ----------
let reloadReady = false;
G.on.phase = () => {
  const p = G.phase; hud.hidden = p === 'title'; panel.hidden = true; bar.hidden = !(p === 'evening' || p === 'night'); if (reloadReady && (p === 'morning' || p === 'over' || p === 'title') && !G.keep) { if (p !== 'over') { location.reload(); return; } }
  if (p === 'evening') G.build = 'board'; drawBar(); if (p === 'day') G.on.home(true); if (p === 'morning') morning(); if (p === 'over') setTimeout(over, 1100); clock(); measure();
  if (p === 'evening' && G.run.day === 1) toast('窓をタップして板を打とう');
  if (p === 'day' && G.run.day === 1) toast('画面をなぞると歩く。矢印の出ている玄関に立つと探せる');
};
function show(html, cls = 'dim') { panel.className = cls; panel.innerHTML = html; panel.hidden = false; panel.scrollTop = 0; }
let bike = false;
function morning() {
  const r = G.run, w = D.WEATHER[r.weather], raid = D.isRaid(r.day), left = 10 - r.day % 10; bike = false;
  show(`<div class="card"><h2>${r.day}日目の朝</h2><ul>${r.lines.map(l => `<li>${l}</li>`).join('')}</ul>
  <div class="fore ${raid ? 'raid' : ''}">${ic(raid ? 'moon' : r.weather === 'clear' ? 'clear' : r.weather)}<div>${raid ? '今夜は大襲来<br>いつもの倍のゾンビが来る' : `今夜の天気：${w.name}<br>${w.note}`}${!raid && left <= 3 ? `<br>大襲来まであと${left}日` : ''}</div></div>
  ${r.comps.length ? `<div class="pals">${r.comps.map(c => `<div><img src="${faceURL(c.k)}" alt=""><span>${D.COMP[c.k].name}${c.fed ? '' : '（空腹）'}<br>${D.COMP[c.k].note}</span></div>`).join('')}</div>` : ''}
  <div class="stack">${r.inj ? `<button class="btn sub" data-p="heal" style="color:#fff" ${r.res.med ? '' : 'disabled'}>${ic('med')}${r.res.med ? '薬でケガを治す' : 'ケガをしている（薬がない）'}</button>` : ''}
  ${r.res.fuel ? `<button class="btn sub" data-p="bike" style="color:#fff">${ic('bike')}<span>バイクで出かける（燃料1）</span></button>` : ''}
  <button class="btn main" data-p="go">探索に出る</button></div></div>`); measure();
}
function over() {
  const R = G.result; if (G.phase !== 'over') return; hud.hidden = true; bar.hidden = true;
  show(`<div class="card"><h2 class="ctr">こたつを奪われた</h2><p class="big">${R.d}日</p><p class="ctr">生き延びた${R.best ? '（最高記録）' : ''}</p><p class="rank">${D.rankOf(R.d)}</p>
  <ul class="ctr"><li>追い払ったゾンビ：${R.k}体</li><li>知恵ポイント +${R.p}（合計 ${G.meta.pts}）</li></ul><div class="stack"><button class="btn main" data-p="wis">生存の知恵を増やす</button><button class="btn" data-p="new">もう一度</button><button class="btn sub" data-p="title" style="color:#fff">タイトルへ</button></div></div>`);
}
function title() {
  G.phase = 'title'; A.music('none'); hud.hidden = bar.hidden = true; toastEl.classList.remove('on'); if (reloadReady) { location.reload(); return; } const s = M.hasRun(), m = G.meta;
  show(`<div class="title"><img class="logo" src="icons/icon-192.png" alt=""><h1>籠城日和</h1><p>${m.best ? `最高記録 ${m.best}日・${D.rankOf(m.best)}` : '昼は集めて、夜は守る'}</p>
  <div class="stack">${s ? `<button class="btn main" data-p="cont">つづきから（${s.day}日目の朝）</button>` : ''}<button class="btn ${s ? '' : 'main'}" data-p="${s ? 'ask' : 'new'}">はじめから</button>
  <div class="two"><button class="btn sub" data-p="wis">生存の知恵</button><button class="btn sub" data-p="how">あそびかた</button></div><div class="two"><button class="btn sub" data-p="hist">記録</button><button class="btn sub" data-p="mute">音：${A.muted ? 'オフ' : 'オン'}</button></div></div><p class="ver">v${D.VERSION}</p></div>`, 'full');
}
const WI = { wood: 'wood', nail: 'nail', food: 'food', med: 'med', fw: 'fw', fuel: 'fuel', bag: 'bag', leg: 'bike', bat: 'bat', bow: 'bow', pal: 'heart' };
function wis() {
  const m = G.meta, y = $('.wl') ? $('.wl').scrollTop : 0;
  show(`<div class="wis"><h2>生存の知恵</h2><p class="pt">知恵ポイント ${m.pts}</p><div class="wl">${D.WIS.map(w => { const l = m.wis[w.id] || 0, c = w.cost[l]; return `<button class="wi ${c === undefined ? 'max' : m.pts < c ? 'off' : ''}" data-w="${w.id}">${ic(WI[w.id])}<div>${w.name}${w.cost.length > 1 ? ` ${l}/${w.cost.length}` : ''}<small>${w.note}</small></div><b>${c === undefined ? '習得済み' : `${c}pt`}</b></button>`; }).join('')}</div><button class="btn" data-p="title">もどる</button></div>`, 'full'); $('.wl').scrollTop = y;
}
const how = () => show(`<div class="card"><h2>あそびかた</h2><ul class="how"><li>${ic('bag')}<span>昼：画面をなぞって歩く。玄関の前に立つと中を探す。遠い建物ほど物が多い</span></li><li>${ic('clear')}<span>日暮れまでに家へ。遅れるとケガをして、荷物を半分落とす。昼寝中のゾンビには近づかない</span></li><li>${ic('board')}<span>夕方：道具を選び、窓・ドア・庭をタップして補強する</span></li><li>${ic('bat')}<span>夜：道具を選んでタップ。押し続けると連続で動く。懐中電灯は最後に触れた方を照らす</span></li><li>${ic('heart')}<span>こたつの家族が夜明けまで無事なら次の日へ。10日ごとに大襲来が来る</span></li><li>${ic('food')}<span>食料は毎日1個、仲間は1人につき2個。途中でやめても、その日の朝から続けられる</span></li></ul><button class="btn" data-p="title" style="width:100%">もどる</button></div>`, 'full');
const hist = () => { const m = G.meta; show(`<div class="card"><h2>記録</h2><ul><li>最高記録：${m.best}日（${D.rankOf(m.best)}）</li><li>遊んだ回数：${m.runs}回</li>${m.hist.map(h => `<li>${h.d}日・${h.k}体を追い払った</li>`).join('')}</ul><h2 style="font-size:19px">ランク</h2><ul>${D.RANKS.map(r => `<li>${r[0]}日〜　${m.best >= r[0] && (m.runs || !r[0]) ? r[1] : '？？？'}</li>`).join('')}</ul><button class="btn" data-p="title" style="width:100%">もどる</button></div>`, 'full'); };
function pause(on = true) {
  if (on && !['day', 'evening', 'night'].includes(G.phase)) return; G.paused = on; G.joy = null; G.hold = false; if (!on) { panel.hidden = true; return; }
  show(`<div class="card"><h2>一時停止</h2><div class="stack"><button class="btn main" data-p="res">つづける</button><button class="btn sub" data-p="mute2" style="color:#fff">音：${A.muted ? 'オフ' : 'オン'}</button><button class="btn sub" data-p="quit" style="color:#fff">タイトルへ（今日の朝からやり直し）</button></div></div>`);
}
panel.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; A.unlock(); A.play('ui'); const d = b.dataset;
  if (d.w) { const w = D.WIS.find(x => x.id === d.w), m = G.meta, l = m.wis[w.id] || 0, c = w.cost[l]; if (c !== undefined && m.pts >= c) { m.pts -= c; m.wis[w.id] = l + 1; M.saveMeta(); A.play('join'); wis(); } else A.play('no'); return; }
  ({
    new: () => { M.newRun(); }, cont: () => M.resume(), wis, how, hist, title, mute: () => { A.toggleMute(); title(); }, mute2: () => { A.toggleMute(); pause(); }, res: () => pause(false), quit: () => { G.paused = false; title(); },
    ask: () => show(`<div class="card"><h2>はじめからにする？</h2><p style="margin-bottom:12px">今の${M.hasRun().day}日目の続きは消える。</p><div class="stack"><button class="btn" data-p="new">続きを消してはじめる</button><button class="btn sub" data-p="title" style="color:#fff">やめる</button></div></div>`, 'full'),
    heal: () => { M.heal(); morning(); }, bike: () => { bike = !bike; b.classList.toggle('on', bike); b.lastElementChild.textContent = bike ? 'バイクで出かける：決定' : 'バイクで出かける（燃料1）'; }, go: () => M.startDay(bike),
  })[d.p]?.();
});
$('#pause').addEventListener('click', () => { A.unlock(); A.play('ui'); pause(); });

// ---------- 指の操作 ----------
let pid = null; const pos = e => { const r = app.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
touch.addEventListener('pointerdown', e => {
  A.unlock(); if (pid !== null) return; pid = e.pointerId; try { touch.setPointerCapture(pid); } catch (_) { } const [x, y] = pos(e), [wx, wy] = M.toWorld(x, y);
  if (G.phase === 'day') G.joy = { on: true, sx: x, sy: y, x: 0, y: 0, m: 0 }; else if (G.phase === 'evening') M.tapEvening(wx, wy); else if (G.phase === 'night') { G.hold = true; M.tapNight(wx, wy, true); }
});
touch.addEventListener('pointermove', e => {
  if (e.pointerId !== pid) return; const [x, y] = pos(e);
  if (G.phase === 'day' && G.joy) { const j = G.joy, dx = x - j.sx, dy = y - j.sy, d = Math.hypot(dx, dy); if (d > 4) { j.x = dx / d; j.y = dy / d; j.m = Math.min(1, d / 34); if (d > 58) { j.sx = x - j.x * 58; j.sy = y - j.y * 58; } } } else if (G.phase === 'night' && G.hold) M.tapNight(...M.toWorld(x, y), false);
});
const up = e => { if (e.pointerId !== pid) return; pid = null; G.joy = null; G.hold = false; }; touch.addEventListener('pointerup', up); touch.addEventListener('pointercancel', up);
const keys = {}; addEventListener('keydown', e => { keys[e.key] = 1; kj(); }); addEventListener('keyup', e => { delete keys[e.key]; kj(); });
function kj() { if (G.phase !== 'day' || pid !== null) return; const x = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), y = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0), d = Math.hypot(x, y); G.joy = d ? { x: x / d, y: y / d, m: 1 } : null; }
document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); A.suspend(true); } else { A.suspend(false); check(); } });

// ---------- 進行 ----------
let last = 0; function loop(t) { requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (G.manual || G.phase === 'title') return; if (!G.paused) M.step(dt); clock(); M.render(); }
size(); title(); requestAnimationFrame(loop);
if (/[?&]debug/.test(location.search)) window.RB = { G, M, D, V, clock };

// ---------- 更新が確実に届く仕組み ----------
let check = () => { };
if ('serviceWorker' in navigator && !/[?&]debug/.test(location.search)) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { check = () => r.update().catch(() => { }); check(); }).catch(() => { });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; reloadReady = true; if (G.phase === 'title') location.reload(); });  // 遊んでいる途中では読み込み直さない
}
