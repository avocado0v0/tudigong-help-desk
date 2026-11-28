import Phaser from 'phaser';
import { W, H, C, txt, sfx, timerBar, floatText } from '../ui.js';
import { MiniGame } from './base.js';

// 派貓出馬：操控土地公的貓走到目標身邊，閃過機車和狗，別被雞排吸走
export default class Cat extends MiniGame {
  constructor() { super('Cat'); }
  create() {
    this.add.image(W / 2, H / 2, 'bg5').setDisplaySize(W, H);
    this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.15);
    const tx = Phaser.Math.Between(250, 1030);
    this.target = txt(this, tx, 120, this.dev?.emoji || '🧍', 64, '#000', { origin: 0.5 });
    this.add.circle(tx, 120, 56, 0xF4B400, 0.35).setStrokeStyle(4, 0xF4B400);
    txt(this, tx, 175, '目標', 22, '#FFF4E0', { origin: 0.5, stroke: '#2B2118' });
    this.cat = txt(this, 640, 650, '🐈', 60, '#000', { origin: 0.5 });
    this.hits = 0; this.invuln = 0; this.started = false;
    const speed = this.day >= 3 ? 1.35 : this.day === 2 ? 1.15 : 1;
    this.bikes = [];
    [[260, 220], [390, -260], [520, 300]].forEach(([y, v], i) => {
      for (let k = 0; k < 2; k++) {
        const b = txt(this, Phaser.Math.Between(0, W), y + (k ? 0 : 0), '🛵', 56, '#000', { origin: 0.5 });
        b.vx = v * speed * (k ? 0.8 : 1);
        b.x = (k * W / 2 + Phaser.Math.Between(0, 300)) % W;
        b.setFlipX(b.vx > 0);
        this.bikes.push(b);
      }
    });
    this.dog = txt(this, 120, 600, '🐕', 56, '#000', { origin: 0.5 });
    this.chicken = txt(this, Phaser.Math.Between(300, 980), Phaser.Math.Between(300, 480), '🍗', 50, '#000', { origin: 0.5 });
    this.keys = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D');
    txt(this, W / 2, 690, '方向鍵 / WASD 移動，或按住滑鼠讓貓跟著走', 22, '#FFF4E0', { origin: 0.5, stroke: '#2B2118', strokeW: 6 });
    this.showIntro('🐈 派貓出馬', '把貓帶到目標身邊\n閃過機車🛵和狗🐕，小心雞排🍗會把貓吸過去！', () => {
      this.started = true;
      this.timer = timerBar(this, 16, () => this.finish('fail', '貓迷路了，跑去睡午覺'));
    });
  }

  update(t, dt) {
    if (!this.started || this.finished) return;
    const s = dt / 1000;
    let vx = 0, vy = 0;
    const k = this.keys;
    if (k.LEFT.isDown || k.A.isDown) vx -= 1;
    if (k.RIGHT.isDown || k.D.isDown) vx += 1;
    if (k.UP.isDown || k.W.isDown) vy -= 1;
    if (k.DOWN.isDown || k.S.isDown) vy += 1;
    const p = this.input.activePointer;
    if (p.isDown && vx === 0 && vy === 0) {
      const d = Phaser.Math.Distance.Between(p.x, p.y, this.cat.x, this.cat.y);
      if (d > 10) { vx = (p.x - this.cat.x) / d; vy = (p.y - this.cat.y) / d; }
    }
    const len = Math.hypot(vx, vy) || 1;
    this.cat.x += (vx / len) * 300 * s;
    this.cat.y += (vy / len) * 300 * s;
    if (vx) this.cat.setFlipX(vx > 0);
    // 雞排引力
    if (this.chicken.active) {
      const d = Phaser.Math.Distance.Between(this.cat.x, this.cat.y, this.chicken.x, this.chicken.y);
      if (d < 240) {
        this.cat.x += (this.chicken.x - this.cat.x) / d * 150 * s;
        this.cat.y += (this.chicken.y - this.cat.y) / d * 150 * s;
      }
      if (d < 40) {
        this.chicken.setActive(false).setVisible(false);
        floatText(this, this.cat.x, this.cat.y - 40, '吃到雞排，停下來舔嘴巴……', '#F4B400', 24);
        this.invuln = 0; this.stun = 1.2; sfx('pop');
      }
    }
    if (this.stun > 0) { this.stun -= s; this.cat.x -= (vx / len) * 300 * s; this.cat.y -= (vy / len) * 300 * s; }
    this.cat.x = Phaser.Math.Clamp(this.cat.x, 30, W - 30);
    this.cat.y = Phaser.Math.Clamp(this.cat.y, 80, H - 30);
    // 機車
    this.bikes.forEach(b => {
      b.x += b.vx * s;
      if (b.vx > 0 && b.x > W + 60) b.x = -60;
      if (b.vx < 0 && b.x < -60) b.x = W + 60;
    });
    // 狗追貓
    const dd = Phaser.Math.Distance.Between(this.dog.x, this.dog.y, this.cat.x, this.cat.y) || 1;
    const dogSpeed = 80 + this.day * 15;
    this.dog.x += (this.cat.x - this.dog.x) / dd * dogSpeed * s;
    this.dog.y += (this.cat.y - this.dog.y) / dd * dogSpeed * s;
    // 碰撞
    this.invuln -= s;
    this.cat.setAlpha(this.invuln > 0 ? (Math.floor(t / 80) % 2 ? 0.3 : 1) : 1);
    if (this.invuln <= 0) {
      const hit = this.bikes.find(b => Math.abs(b.x - this.cat.x) < 48 && Math.abs(b.y - this.cat.y) < 34) ||
        (dd < 44 ? this.dog : null);
      if (hit) {
        this.hits++; this.invuln = 1.2;
        sfx('bad'); this.cameras.main.shake(150, 0.01);
        floatText(this, this.cat.x, this.cat.y - 40, hit === this.dog ? '被狗追！' : '叭叭！', '#ff6b6b', 26);
        this.cat.y = Math.min(H - 30, this.cat.y + 90);
        if (hit === this.dog) { this.dog.x = Phaser.Math.Between(60, W - 60); this.dog.y = H - 40; }
      }
    }
    // 到達
    if (Phaser.Math.Distance.Between(this.cat.x, this.cat.y, this.target.x, this.target.y) < 55) {
      this.timer.destroy();
      this.finish(this.hits === 0 ? 'perfect' : 'normal', this.hits === 0 ? '貓毫髮無傷地到達了！' : `貓到了，但被撞了 ${this.hits} 次`);
    }
  }
}
