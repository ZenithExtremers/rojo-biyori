// 数値はすべてここにまとめる
export const VERSION = '1.0.0';
export const T = 16, BLK = 12, NB = 7, SIZE = NB * BLK + 2, WORLD = SIZE * T;
export const HC = { x: 43 * T, y: 43 * T };            // 家の中心
export const HOUSE = { w: 112, h: 128, wall: 8 };       // 外寸と壁の厚さ
export const YARD = 112;                                // 庭の広さ（中心から）
export const DAY_SEC = 90, HUNGRY_SEC = 60, NIGHT_SEC = 90;
export const CORE_MAX = 100, CORE_HEAL = 20;
export const BAG = 20;
export const RES = {
  wood: '木材', nail: '釘', food: '食料', med: '薬', fuel: '燃料', bolt: '矢', fw: '花火',
};
export const START = { wood: 10, nail: 10, food: 3, med: 1, fuel: 0, bolt: 0, fw: 1 };
export const OPS = [ // 位置は家の中心から。n は外向き
  { k: 'win', name: '北の窓', x: -28, y: -60, nx: 0, ny: -1 },
  { k: 'door', name: '裏口', x: 26, y: -60, nx: 0, ny: -1 },
  { k: 'door', name: '玄関', x: -24, y: 60, nx: 0, ny: 1 },
  { k: 'win', name: '南の窓', x: 28, y: 60, nx: 0, ny: 1 },
  { k: 'win', name: '西の窓', x: -52, y: -6, nx: -1, ny: 0 },
  { k: 'win', name: '東の窓', x: 52, y: 8, nx: 1, ny: 0 },
];
export const OPK = {
  win: { base: 15, unit: 40, max: 3 },
  door: { base: 30, unit: 120, max: 1 },
};
export const BUILD = {
  board: { name: '窓の板', cost: { wood: 2, nail: 2 }, hint: '窓をタップ（1か所3枚まで）' },
  chest: { name: 'タンス', cost: { wood: 5, nail: 3 }, hint: 'ドアをタップ' },
  trap: { name: '罠', cost: { wood: 2, nail: 4 }, hint: '庭をタップ。踏んだ1体を5秒止める' },
  fire: { name: '火の罠', cost: { wood: 1, fuel: 1 }, hint: '庭をタップ。まとめて追い払う' },
  tower: { name: '見張り台', cost: { wood: 10, nail: 8 }, hint: '庭が少し見えるようになる' },
  bolt: { name: '矢を3本', cost: { wood: 1 }, hint: 'ボウガンの矢を作る' },
};
export const MAX_TRAPS = 8;
export const REPAIR = 3, REPAIR_PER_WOOD = 12, REPAIR_CD = 0.17;
export const BAT = { dmg: 4, r: 25, cd: 0.45 };
export const BOW = { dmg: 10, cd: 0.6 };
export const LURE_SEC = 8;
export const Z = {
  walk: { name: '普通型', hp: 10, sp: 9, dps: 2, from: 1, w: 10 },
  run: { name: '走り型', hp: 6, sp: 20, dps: 2, from: 3, w: 4 },
  herd: { name: '群れ', hp: 4, sp: 11, dps: 1, from: 5, w: 2 },
  glow: { name: '光る型', hp: 14, sp: 12, dps: 3, from: 7, w: 3 },
  big: { name: '大型', hp: 50, sp: 5.5, dps: 10, from: 9, w: 1.2 },
};
export const WEATHER = {
  clear: { name: '晴れ', note: 'ふつうの夜' },
  rain: { name: '雨', note: 'ゾンビは減るが、補強が傷みやすい' },
  moon: { name: '満月', note: 'ゾンビが増える' },
};
export const COMP = {
  carp: { name: '大工', note: '夜、一番傷んだ所を少しずつ直す' },
  look: { name: '見張り', note: '来る方向を5秒前に知らせ、矢も撃つ' },
  nurse: { name: '看護師', note: '朝、ケガを薬なしで治す' },
};
export const BTYPE = {
  home: { name: '民家', r: [1, 2], loot: [['food', 1, 2], ['wood', 3, 4], ['nail', 3, 4], ['med', 1, .6]] },
  hard: { name: 'ホームセンター', r: [3, 3], loot: [['wood', 4, 5], ['nail', 4, 5]] },
  conv: { name: 'コンビニ', r: [2, 2], loot: [['food', 2, 1]] },
  pharm: { name: '薬局', r: [1, 2], loot: [['med', 1, 1]] },
  gas: { name: 'ガソリンスタンド', r: [1, 2], loot: [['fuel', 1, 1]] },
  sport: { name: 'スポーツ用品店', r: [2, 2], loot: [['bolt', 4, 1]] },
  hana: { name: '花火屋', r: [1, 2], loot: [['fw', 1, 1]] },
};
export const SIGN = { hard: 'wood', conv: 'food', pharm: 'med', gas: 'fuel', sport: 'bow', hana: 'fw' };
export const WIS = [
  { id: 'wood', name: '木材の備え', note: '木材 +5 で始まる', cost: [3, 6, 10] },
  { id: 'nail', name: '釘の備え', note: '釘 +5 で始まる', cost: [3, 6, 10] },
  { id: 'food', name: '非常食', note: '食料 +3 で始まる', cost: [3, 6, 10] },
  { id: 'med', name: '救急箱', note: '薬 +1 で始まる', cost: [3, 6] },
  { id: 'fw', name: '夏の残り', note: '花火 +2 で始まる', cost: [4, 8] },
  { id: 'fuel', name: '予備の燃料', note: '燃料 +2 で始まる', cost: [4, 8] },
  { id: 'bag', name: '大きなリュック', note: '持てる量 +5', cost: [6, 12] },
  { id: 'leg', name: '健脚', note: '歩く速さ +8%', cost: [6, 12] },
  { id: 'bat', name: '金属バット', note: 'バットの威力 +1', cost: [8, 16] },
  { id: 'bow', name: 'ボウガンの心得', note: 'ボウガンと矢6本で始まる', cost: [10] },
  { id: 'pal', name: '近所づきあい', note: '仲間1人と始まる', cost: [20] },
];
export const RANKS = [
  [0, '留守番見習い'], [3, '三日坊主卒業'], [5, '戸締まり名人'], [10, '籠城上手'],
  [15, '板打ち職人'], [20, '町内の砦'], [30, '籠城日和マスター'], [50, '伝説の引きこもり'],
];
export const rankOf = d => RANKS.filter(r => d >= r[0]).pop()[1];
export const isRaid = d => d % 10 === 0;
export const ptsOf = d => d + Math.floor(d / 10) * 5;
export function nightCount(day, weather) {
  let n = 6 + day * 2;
  if (weather === 'rain') n *= 0.7;
  if (weather === 'moon') n *= 1.5;
  if (isRaid(day)) n *= 2;
  return Math.round(n);
}
export const zScale = day => 1 + Math.max(0, day - 10) * 0.05;
