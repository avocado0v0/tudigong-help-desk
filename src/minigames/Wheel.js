import Phaser from 'phaser';
import { W, H, C, txt, sfx, timerBar, button } from '../ui.js';
import { MiniGame } from './base.js';

const LABELS = ['大吉', '中吉', '小吉', '吉', '末吉', '凶', '大凶', '半吉'];
const COLORS = [0xD7263D, 0xF4B400, 0x3fbf5f, 0x1A73E8, 0xe07a2c, 0x7a7a7a, 0x2B2118, 0xd65b8a];

// 改運：轉運勢輪盤，指針停在目標格
export default class Wheel extends MiniGame {
  constructor() { super('Wheel'); }
  create() {
    this.add.image(W / 2, H / 2, 'bg1').setDisplaySize(W, H);
    this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.5);
    const cx = 520, cy = 390, R = 250;
    this.cx = cx; this.cy = cy;
    const candidates = [0, 1, 2, 3, 4, 7];
    this.targetIdx = Phaser.Utils.Array.GetRandom(candidates);
    this.wheel = this.add.container(cx, cy);
    const g = this.add.graphics();
    const n = LABELS.length, step = (Math.PI * 2) / n;
    for (let i = 0; i < n; i++) {
      const a0 = -Math.PI / 2 + i * step - step / 2;
      g.fillStyle(COLORS[i], 1).slice(0, 0, R, a0, a0 + step, false).fillPath();
      g.lineStyle(4, 0xffffff, 1).slice(0, 0, R, a0, a0 + step, false).strokePath();
    }
    // 目標格加金框
    const ta0 = -Math.PI / 2 + this.targetIdx * step - step / 2;
    g.lineStyle(12, 0xfff27a, 1).slice(0, 0, R - 6, ta0 + 0.02, ta0 + step - 0.02, false).strokePath();
    g.fillStyle(0xFFF4E0, 1).fillCircle(0, 0, 60).lineStyle(6, C.ink).strokeCircle(0, 0, 60).strokeCircle(0, 0, R);
    this.wheel.add(g);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + i * step;
      const t = txt(this, Math.cos(a) * R * 0.68, Math.sin(a) * R * 0.68, LABELS[i], 32, '#ffffff', { origin: 0.5, stroke: '#2B2118', strokeW: 6 });
      t.setRotation(a + Math.PI / 2);
      this.wheel.add(t);
    }
    this.wheel.add(this.add.image(0, 0, 'wheel').setDisplaySize(110, 110));
    // 指針
    const pg = this.add.graphics();
    pg.fillStyle(C.red, 1).fillTriangle(cx - 26, cy - R - 46, cx + 26, cy - R - 46, cx, cy - R + 14);
    pg.lineStyle(5, C.ink).strokeTriangle(cx - 26, cy - R - 46, cx + 26, cy - R - 46, cx, cy - R + 14);
    txt(this, 1000, 230, '目標：', 34, '#FFF4E0', { origin: 0.5, stroke: '#2B2118' });
    txt(this, 1000, 300, LABELS[this.targetIdx], 80, '#fff27a', { origin: 0.5, stroke: '#D7263D', strokeW: 10 });
    txt(this, 1000, 380, '（金框那一格）', 24, '#FFF4E0', { origin: 0.5 });
    this.speed = [0, 3.4, 4.2, 5][Math.min(3, this.day)];
    this.dir = 1;
    this.spinning = false;
    this.stopBtn = button(this, 1000, 520, '停！', () => this.stop(), { w: 240, h: 96, size: 44 });
    txt(this, 1000, 600, '也可以按空白鍵', 22, '#FFF4E0', { origin: 0.5 });
    this.input.keyboard.on('keydown-SPACE', () => this.stop());
    this.showIntro('🎡 改運・運勢輪盤', '輪盤會一直轉\n在金框格子轉到指針下面時按「停」！\n停在旁邊一格勉強算數，「大凶」就完了', () => {
      this.spinning = true;
      this.wheel.rotation = Math.random() * Math.PI * 2;
      this.timer = timerBar(this, 10, () => this.finish('fail', '輪盤轉到天荒地老'));
      if (this.day >= 3) this.time.addEvent({ delay: 1400, loop: true, callback: () => { this.dir *= -1; } });
    });
  }

  update(t, dt) {
    if (this.spinning) this.wheel.rotation += this.dir * this.speed * dt / 1000;
  }

  stop() {
    if (!this.spinning || this.finished) return;
    this.spinning = false;
    this.timer.destroy();
    sfx('stamp');
    const n = LABELS.length, step = (Math.PI * 2) / n;
    // 指針在正上方：找出哪一格轉到了上方
    let r = Phaser.Math.Angle.Wrap(-this.wheel.rotation);
    let idx = Math.round(r / step);
    idx = ((idx % n) + n) % n;
    const diff = Math.min(Math.abs(idx - this.targetIdx), n - Math.abs(idx - this.targetIdx));
    this.tweens.add({ targets: this.wheel, scale: 1.05, duration: 100, yoyo: true });
    if (LABELS[idx] === '大凶') return this.finish('fail', '大凶！！！');
    if (diff === 0) this.finish('perfect', `停在「${LABELS[idx]}」！`);
    else if (diff === 1) this.finish('normal', `停在「${LABELS[idx]}」，差一點點`);
    else this.finish('fail', `停在「${LABELS[idx]}」……`);
  }
}
