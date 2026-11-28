import Phaser from 'phaser';
import { DEVOTEES, SPECIALS, YOUNG_YOU, ENDINGS } from './data.js';

const KEY = 'tudigong-save-v1';

// ---------- 跨局存檔（圖鑑） ----------
function blankSave() {
  return { seen: {}, results: {}, endings: {}, lastEnding: null, runs: 0 };
}

export const Save = {
  data: blankSave(),
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) this.data = Object.assign(blankSave(), JSON.parse(raw));
    } catch (e) { /* 無痕模式等情況就不存 */ }
  },
  write() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* ignore */ }
  },
  reset() { this.data = blankSave(); this.write(); },
  markSeen(id) { this.data.seen[id] = true; this.write(); },
  markResult(id, kind) {
    this.data.results[id] = this.data.results[id] || {};
    this.data.results[id][kind] = true;
    this.write();
  },
  markEnding(id) {
    this.data.endings[id] = true;
    this.data.lastEnding = id;
    this.data.runs += 1;
    this.write();
  },
  // 9 位一般信徒的「靈驗」都拿到了嗎
  allPerfects() { return DEVOTEES.every(d => this.data.results[d.id]?.perfect); },
  // 圖鑑完成度（結果格 + 結局）
  progress() {
    let total = 0, got = 0;
    [...DEVOTEES, ...SPECIALS].forEach(d => {
      ['perfect', 'fail', 'twist'].forEach(k => { total++; if (this.data.results[d.id]?.[k]) got++; });
    });
    ENDINGS.forEach(e => { total++; if (this.data.endings[e.id]) got++; });
    return got / total;
  }
};

// ---------- 單局狀態 ----------
export const Run = {
  s: null,
  start() {
    const pool = Phaser.Utils.Array.Shuffle(DEVOTEES.map(d => d.id)).slice(0, 3);
    // 特殊信徒：詐騙、貓、觀光客 有機率取代一格
    const rolls = [['s01', 0.22], ['s02', 0.15], ['s05', 0.15]];
    for (const [id, p] of rolls) {
      if (Math.random() < p) {
        const slot = Phaser.Math.Between(0, 2);
        if (!pool[slot].startsWith('s')) { pool[slot] = id; break; }
      }
    }
    const trueRoute = Save.allPerfects();
    if (trueRoute) pool[2] = YOUNG_YOU.id;
    this.s = {
      day: 0, lineup: pool, trueRoute,
      mana: 5, manaMax: 5, incense: 40, heaven: 50,
      readCount: 0, mazuIgnored: 0, roastCount: 0, reviewCount: 0, yinCount: 0,
      exhaustedDays: 0, manaSpent: 0, teaCount: 0,
      ghostCalled: false, outcomes: [], specialOutcome: {},
      offering: [], apple: false
    };
    return this.s;
  },
  clamp() {
    this.s.incense = Phaser.Math.Clamp(this.s.incense, 0, 100);
    this.s.heaven = Phaser.Math.Clamp(this.s.heaven, 0, 100);
  },
  // 結局判定
  decideEnding() {
    const s = this.s;
    const so = s.specialOutcome;
    if (so.young) return 20;
    if (so.scam === 'perfect') return 15;
    if (so.scam === 'fail') return 16;
    if (so.cat === 'perfect') return 17;
    if (so.ghost === 'fail') return 18;
    if (so.mengpo === 'twist') return 19;
    const kinds = s.outcomes;
    if (kinds.length === 3 && kinds.every(k => k === 'perfect')) return 8;
    if (kinds.length === 3 && kinds.every(k => k === 'fail')) return 9;
    if (kinds.length === 3 && kinds.every(k => k === 'twist')) return 10;
    if (s.reviewCount >= 2 && s.roastCount === s.reviewCount) return 11;
    if (s.mazuIgnored >= 2) return 12;
    if (s.yinCount >= 2) return 13;
    if (s.readCount >= 5) return 14;
    if (s.exhaustedDays >= 3) return 6;
    if (s.manaSpent <= 3) return 7;
    if (s.incense >= 70 && s.heaven >= 60) return 1;
    if (s.incense >= 70 && s.heaven < 40) return 2;
    if (s.incense < 35 && s.heaven >= 60) return 3;
    if (s.incense < 35 && s.heaven < 40) return 4;
    return 5;
  }
};
