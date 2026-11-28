import Phaser from 'phaser';
import { W, H, C, txt, sfx, timerBar, floatText } from '../ui.js';
import { MiniGame } from './base.js';

// 天降紅包：往後拖決定力道與角度，放手發射，要打中目標，不要打到路人
export default class Packet extends MiniGame {
  constructor() { super('Packet'); }
  create() {
    this.add.image(W / 2, H / 2, 'bg6').setDisplaySize(W, H);
    this.groundY = 640;
    this.anchor = { x: 190, y: 470 };
    this.wind = Phaser.Math.Between(-1, 1) * (40 + this.day * 25);
    this.shots = 2; this.best = 'fail';
    // 彈弓
    const g = this.add.graphics();
    g.lineStyle(14, 0x6b3a1e).lineBetween(190, 640, 190, 520).lineBetween(190, 520, 160, 470).lineBetween(190, 520, 220, 470);
    this.band = this.add.graphics();
    this.targetObj = txt(this, 1100, this.groundY - 40, this.dev?.emoji || '🙋', 80, '#000', { origin: 0.5 });
    txt(this, 1100, this.groundY + 20, '目標', 22, '#FFF4E0', { origin: 0.5, stroke: '#2B2118' });
    this.walkers = [];
    const n = this.day >= 2 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const w = txt(this, 650 + i * 200, this.groundY - 36, Phaser.Utils.Array.GetRandom(['🚶', '🚶‍♀️', '🧓']), 70, '#000', { origin: 0.5 });
      w.vx = (i % 2 ? -1 : 1) * (70 + this.day * 20);
      this.walkers.push(w);
    }
    const wt = this.wind === 0 ? '無風' : (this.wind > 0 ? '順風 →' : '← 逆風') + ' ' + Math.abs(this.wind);
    this.windLabel = txt(this, W / 2, 80, '風向：' + wt, 28, '#FFF4E0', { origin: 0.5, stroke: '#2B2118', strokeW: 6 });
    this.shotLabel = txt(this, 190, 690, '', 24, '#FFF4E0', { origin: 0.5, stroke: '#2B2118' });
    this.started = false;
    this.showIntro('🧧 天降紅包', '按住紅包往後拉，放開發射\n直接打中目標最好，彈地後打中也算\n打到路人，紅包就被撿走了！（共 2 發）', () => {
      this.started = true;
      this.timer = timerBar(this, 22, () => this.finish(this.best, '時間到'));
      this.load1();
    });
  }

  load1() {
    this.shotLabel.setText(`剩下 ${this.shots} 發`);
    const p = this.add.image(this.anchor.x, this.anchor.y, 'redpacket').setScale(0.2).setInteractive({ useHandCursor: true, draggable: true });
    this.input.setDraggable(p);
    this.packet = p; this.flying = false; this.bounces = 0;
    p.on('drag', (ptr, x, y) => {
      if (this.flying) return;
      const dx = x - this.anchor.x, dy = y - this.anchor.y;
      const d = Math.hypot(dx, dy), m = Math.min(d, 150);
      p.x = this.anchor.x + (dx / (d || 1)) * m; p.y = this.anchor.y + (dy / (d || 1)) * m;
      this.band.clear().lineStyle(6, 0x2B2118).lineBetween(160, 470, p.x, p.y).lineBetween(220, 470, p.x, p.y);
      this.drawAim();
    });
    p.on('dragend', () => {
      if (this.flying) return;
      const dx = this.anchor.x - p.x, dy = this.anchor.y - p.y;
      if (Math.hypot(dx, dy) < 25) { p.setPosition(this.anchor.x, this.anchor.y); return; }
      this.band.clear(); this.aim?.clear();
      this.vx = dx * 7.2; this.vy = dy * 7.2;
      this.flying = true; this.shots--;
      p.disableInteractive();
      sfx('whoosh');
    });
  }

  drawAim() {
    this.aim = this.aim || this.add.graphics();
    const p = this.packet;
    let x = p.x, y = p.y, vx = (this.anchor.x - p.x) * 7.2, vy = (this.anchor.y - p.y) * 7.2;
    this.aim.clear().fillStyle(0xffffff, 0.7);
    for (let i = 0; i < 14; i++) { for (let k = 0; k < 4; k++) { vy += 900 / 60; vx += this.wind / 60; x += vx / 60; y += vy / 60; } this.aim.fillCircle(x, y, 5); }
  }

  update(t, dt) {
    if (!this.started || this.finished) return;
    const s = dt / 1000;
    this.walkers.forEach(w => {
      w.x += w.vx * s;
      if (w.x < 520 || w.x > 960) w.vx *= -1;
      w.setFlipX(w.vx > 0);
    });
    if (!this.flying) return;
    const p = this.packet;
    this.vy += 900 * s; this.vx += this.wind * s;
    p.x += this.vx * s; p.y += this.vy * s; p.angle += 600 * s;
    const hitWalker = this.walkers.find(w => Phaser.Math.Distance.Between(p.x, p.y, w.x, w.y) < 50);
    if (hitWalker) return this.resolve('walker', hitWalker);
    if (Phaser.Math.Distance.Between(p.x, p.y, this.targetObj.x, this.targetObj.y) < 65) return this.resolve('target');
    if (p.y > this.groundY) {
      if (this.bounces === 0 && Math.abs(this.vy) > 150) {
        this.bounces++; p.y = this.groundY; this.vy *= -0.5; this.vx *= 0.7; sfx('drop');
      } else return this.resolve('miss');
    }
    if (p.x > W + 60 || p.x < -60) return this.resolve('miss');
  }

  resolve(kind, who) {
    this.flying = false;
    const p = this.packet;
    let q = 'fail';
    if (kind === 'target') { q = this.bounces ? 'normal' : 'perfect'; floatText(this, p.x, p.y - 50, q === 'perfect' ? '正中紅心！' : '彈一下也算！', '#F4B400'); sfx('good'); }
    else if (kind === 'walker') { floatText(this, who.x, who.y - 60, '路人：「謝謝土地公！」', '#ff6b6b', 26); sfx('bad'); this.walkerHit = true; }
    else floatText(this, Phaser.Math.Clamp(p.x, 100, W - 100), Math.min(p.y, 600) - 40, '沒中……', '#ffffff', 26);
    const rank = { fail: 0, normal: 1, perfect: 2 };
    if (rank[q] > rank[this.best]) this.best = q;
    this.tweens.add({ targets: p, alpha: 0, duration: 300, onComplete: () => p.destroy() });
    if (this.best === 'perfect' || this.shots <= 0) {
      this.timer.destroy();
      this.time.delayedCall(400, () => this.finish(this.best, this.best === 'fail' ? (this.walkerHit ? '紅包被路人撿走了' : '紅包全部飛走了') : ''));
    } else this.time.delayedCall(500, () => this.load1());
  }
}
