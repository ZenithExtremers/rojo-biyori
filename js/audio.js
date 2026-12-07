// 音はすべてその場で合成する
let ac, master, mus, sfx, noiseBuf, timer, mode = 'none', next = 0, step = 0, threat = 0;
export let muted = false; try { muted = localStorage.getItem('rb_mute') === '1'; } catch (e) { }
export function unlock() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); master = ac.createGain(); master.gain.value = muted ? 0 : .8; const cp = ac.createDynamicsCompressor(); master.connect(cp); cp.connect(ac.destination);
    mus = ac.createGain(); mus.gain.value = .42; mus.connect(master); sfx = ac.createGain(); sfx.gain.value = .75; sfx.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    timer = setInterval(sched, 60);
  }
  if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => { });
}
export function suspend(on) { if (ac) on ? ac.suspend() : ac.resume().catch(() => { }); }
export function toggleMute() { muted = !muted; try { localStorage.setItem('rb_mute', muted ? '1' : '0'); } catch (e) { } if (master) master.gain.value = muted ? 0 : .8; return muted; }
export function music(m) { if (m !== mode) { mode = m; step = 0; if (ac) next = ac.currentTime + .15; } }
export function setThreat(v) { threat = v; }
const hz = n => 440 * 2 ** ((n - 69) / 12);
function tone(t, f, d, { type = 'triangle', v = .2, a = .005, to, out = sfx, lp } = {}) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  let n = o; if (lp) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = lp; o.connect(l); n = l; } n.connect(g); g.connect(out); o.start(t); o.stop(t + d + .03);
}
function noise(t, d, { v = .2, f = 1200, q = 1, type = 'bandpass', to, out = sfx } = {}) {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + d + .02);
}
// 昼：のんびり口笛とウクレレ風。夜：低い持続音と心音
const CH = [[60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74], [60, 64, 67], [64, 67, 71], [65, 69, 72], [67, 71, 65]];
const MEL = [79, 0, 76, 0, 72, 0, 74, 76, 0, 0, 72, 0, 69, 0, 0, 0, 77, 0, 76, 0, 74, 0, 72, 74, 0, 0, 71, 0, 67, 0, 0, 0, 79, 0, 76, 0, 84, 0, 83, 79, 0, 0, 76, 0, 79, 0, 0, 0, 77, 76, 74, 0, 72, 0, 69, 0, 71, 0, 74, 0, 72, 0, 0, 0];
const NM = [57, 0, 0, 0, 60, 0, 0, 0, 59, 0, 0, 0, 0, 0, 0, 0, 57, 0, 0, 0, 64, 0, 63, 0, 0, 0, 0, 0, 0, 0, 0, 0];
function sched() {
  if (!ac || ac.state !== 'running' || mode === 'none') return; if (next < ac.currentTime) next = ac.currentTime + .05;
  while (next < ac.currentTime + .25) {
    const t = next;
    if (mode === 'day' || mode === 'eve') {
      const eve = mode === 'eve', sp = eve ? .3 : .235, i = step % 64, c = CH[i >> 3], b = i % 8;
      if (b === 0 || b === 4) tone(t, hz(c[b ? 2 : 0] - 24), .35, { v: .34, out: mus });
      if (b % 2 === 0 || b === 7) c.forEach((n, k) => tone(t + k * .012, hz(n), .28, { v: b % 4 === 2 ? .12 : .08, out: mus }));
      if (!eve && (b === 2 || b === 6)) noise(t, .05, { v: .07, f: 5000, out: mus });
      if (MEL[i] && (!eve || b % 4 === 0)) tone(t, hz(MEL[i]), .34, { type: 'sine', v: .2, a: .03, out: mus });
      next += sp;
    } else {
      const raid = mode === 'raid', sp = (raid ? .2 : .26) - threat * .07, i = step % 32, b = i % 8;
      if (b === 0) { tone(t, 62, .22, { type: 'sine', v: .8, to: 38, out: mus }); }
      if (b === 1) { tone(t + .03, 56, .2, { type: 'sine', v: .55, to: 36, out: mus }); }
      if (i % 16 === 0) for (const n of [33, 33.12, 40]) tone(t, hz(n), sp * 17, { type: 'sawtooth', v: .12, a: .6, lp: 240, out: mus });
      if (NM[i]) tone(t, hz(NM[i] + 12), .9, { type: 'sine', v: .11, a: .02, out: mus });
      if (raid && b % 2 === 0) tone(t, hz([33, 33, 36, 34][i >> 3]), .18, { type: 'square', v: .12, lp: 500, out: mus });
      if ((raid || threat > .5) && b % 4 === 2) noise(t, .06, { v: .14, f: 3000, out: mus });
      if (Math.random() < .012) tone(t, 130, 1.1, { type: 'sawtooth', v: .07, a: .25, to: 82, lp: 600, out: mus });
      next += sp;
    }
    step++;
  }
}
const last = {};
const FX = {
  ui: t => tone(t, 520, .07, { v: .15, to: 700 }), no: t => tone(t, 180, .14, { type: 'square', v: .09, to: 130 }),
  pick: t => { tone(t, 660, .09, { v: .2 }); tone(t + .07, 990, .14, { v: .2 }); }, drop: t => [523, 659, 784].forEach((f, i) => tone(t + i * .06, f, .15, { v: .2 })),
  ham: t => { noise(t, .06, { v: .4, f: 1800 }); tone(t, 240, .08, { type: 'square', v: .13, to: 120 }); },
  don: t => { noise(t, .12, { v: .25, f: 300 }); tone(t, 110, .14, { type: 'sine', v: .35, to: 60 }); },
  swing: t => noise(t, .14, { v: .16, f: 700, to: 2400 }), hit: t => { noise(t, .08, { v: .4, f: 900 }); tone(t, 320, .1, { type: 'square', v: .12, to: 90 }); },
  poof: t => { noise(t, .25, { v: .22, f: 2000, to: 400 }); tone(t, 300, .22, { type: 'sine', v: .16, to: 900 }); },
  shot: t => { noise(t, .1, { v: .25, f: 3000, to: 900 }); tone(t, 420, .09, { v: .16, to: 200 }); },
  fw: t => { tone(t, 500, .4, { type: 'sine', v: .12, to: 1900 }); noise(t + .42, .5, { v: .5, f: 500, type: 'lowpass' }); for (let i = 0; i < 8; i++) noise(t + .6 + i * .07, .04, { v: .13, f: 4000 }); },
  fire: t => noise(t, .9, { v: .4, f: 500, to: 1600 }), snap: t => { noise(t, .05, { v: .4, f: 4000 }); tone(t, 900, .08, { type: 'square', v: .1, to: 300 }); },
  crash: t => { noise(t, .5, { v: .6, f: 900, to: 200 }); tone(t, 150, .4, { type: 'sawtooth', v: .25, to: 45 }); for (let i = 0; i < 5; i++) tone(t + .05 + i * .04, 1500 + Math.random() * 1500, .08, { v: .07 }); },
  ouch: t => tone(t, 500, .3, { type: 'square', v: .12, to: 160 }), bell: t => [0, .7].forEach(d => { tone(t + d, 440, 1, { type: 'sine', v: .22 }); tone(t + d, 1108, .5, { type: 'sine', v: .06 }); }),
  dawn: t => { [60, 64, 67, 72, 76].forEach((n, i) => tone(t + i * .12, hz(n), .5, { v: .22 })); for (let i = 0; i < 4; i++) tone(t + .9 + i * .16, 2300, .08, { type: 'sine', v: .08, to: 3100 }); },
  over: t => [64, 60, 57, 52].forEach((n, i) => tone(t + i * .28, hz(n), .5, { v: .24 })), raid: t => { for (let i = 0; i < 3; i++) tone(t + i * .5, 220, .45, { type: 'sawtooth', v: .18, to: 330, lp: 900 }); },
  join: t => [67, 72, 76, 79].forEach((n, i) => tone(t + i * .08, hz(n), .22, { v: .2 })),
};
export function play(k, gap = .04) { if (!ac || ac.state !== 'running' || muted) return; const t = ac.currentTime; if (last[k] && t - last[k] < gap) return; last[k] = t; FX[k](t); }
