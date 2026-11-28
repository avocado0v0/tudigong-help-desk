import Phaser from 'phaser';
import { W, H, C, txt, sfx, timerBar } from '../ui.js';
import { MiniGame } from './base.js';

// 呼風喚雨：按住在天空來回搓，雲量停在綠色區間時放開
export default class Cloud extends MiniGame {
  constructor() { super('Cloud'); }
  create() {
    this.add.image(W / 2, H / 2, 'bg4').setDisplaySize(W, H);
    this.cloud = this.add.image(600, 260, 'cloud').setScale(0.3);
    this.meter = 0;
    this.holding = false;
    this.started = false;
    const narrow = this.day >= 3;
    this.green = narrow ? [0.6, 0.7] : [0.55, 0.72];
    this.yellow = [this.green[0] - 0.12, this.green[1] + 0.1];
    this.g = this.add.graphics();
    this.label = txt(this, 1140, 640, '', 24, '#FFF4E0', { origin: 0.5, stroke: '#2B2118', strokeW: 6 });
    txt(this, 600, 560, '按住滑鼠，在天空快速來回搓！', 30, '#FFF4E0', { origin: 0.5, stroke: '#2B2118', strokeW: 7 });
    this.last = null;
    this.input.on('pointerdown', (p) => { if (!this.started || this.finished) return; this.holding = true; this.last = { x: p.x, y: p.y }; });
    this.input.on('pointermove', (p) => {
      if (!this.holding || this.finished) return;
      const d = Phaser.Math.Distance.Between(p.x, p.y, this.last.x, this.last.y);
      this.meter = Math.min(1, this.meter + d * 0.00032);
      this.last = { x: p.x, y: p.y };
      if (Math.random() < 0.08) sfx('whoosh');
    });
    this.input.on('pointerup', () => {
      if (!this.holding || this.finished) return;
      this.holding = false;
      if (this.meter > 0.12) this.judge();
    });
    this.showIntro('☁️ 呼風喚雨・搓雲', '按住滑鼠來回搓，把雲搓大\n雲量條停在「綠色區間」時放開\n太少只有毛毛雨，太多會變颱風！', () => {
      this.started = true;
      this.timer = timerBar(this, this.day >= 3 ? 10 : 12, () => this.judge());
    });
  }

  update(t, dt) {
    if (this.finished) return;
    if (this.started && !this.holding) this.meter = Math.max(0, this.meter - dt * 0.00004);
    const m = this.meter;
    this.cloud.setScale(0.3 + m * 1.4);
    this.cloud.setTint(m > this.yellow[1] ? 0x555577 : m > this.green[0] ? 0xb8c4d8 : 0xffffff);
    this.cloud.x = 600 + Math.sin(t / 90) * m * 14;
    // 雲量條
    const g = this.g.clear();
    const x = 1110, y = 110, h = 500;
    g.fillStyle(C.ink, 0.85).fillRoundedRect(x - 10, y - 10, 80, h + 20, 16);
    g.fillStyle(0xd94b4b, 1).fillRect(x, y, 60, h);
    g.fillStyle(0xf2c94c, 1).fillRect(x, y + h * (1 - this.yellow[1]), 60, h * (this.yellow[1] - this.yellow[0]));
    g.fillStyle(0x3fbf5f, 1).fillRect(x, y + h * (1 - this.green[1]), 60, h * (this.green[1] - this.green[0]));
    g.fillStyle(0xffffff, 1).fillRect(x - 14, y + h * (1 - m) - 4, 88, 8);
    this.label.setText(m > this.yellow[1] ? '颱風警報！' : m >= this.green[0] ? '剛剛好！' : '雲量 ' + Math.round(m * 100) + '%');
  }

  judge() {
    if (this.finished) return;
    this.timer?.destroy();
    const m = this.meter;
    let q, note;
    if (m >= this.green[0] && m <= this.green[1]) { q = 'perfect'; note = '一場剛剛好的及時雨'; }
    else if (m >= this.yellow[0] && m <= this.yellow[1]) { q = 'normal'; note = m < this.green[0] ? '下了一點毛毛雨' : '雨有點大，但還行'; }
    else { q = 'fail'; note = m > this.yellow[1] ? '變成颱風了！！' : '連一滴雨都沒下'; }
    // 下雨
    const drops = this.add.graphics();
    const n = Math.floor(m * 160);
    this.time.addEvent({ delay: 30, repeat: 40, callback: () => {
      drops.clear().lineStyle(3, 0x9fd3ff, 0.9);
      for (let i = 0; i < n; i++) { const x = 600 + Phaser.Math.Between(-300 * m - 80, 300 * m + 80), y = Phaser.Math.Between(300, 720); drops.lineBetween(x, y, x - 6, y + 22); }
    } });
    if (q === 'fail' && m > this.yellow[1]) this.cameras.main.shake(800, 0.02);
    this.finish(q, note);
  }
}
