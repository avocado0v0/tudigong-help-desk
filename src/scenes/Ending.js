import Phaser from 'phaser';
import { W, H, C, txt, button, sfx, panel } from '../ui.js';
import { Save, Run } from '../state.js';
import { ENDINGS } from '../data.js';

export default class Ending extends Phaser.Scene {
  constructor() { super('Ending'); }
  init(data) { this.endId = data.id; }
  create() {
    const e = ENDINGS.find(x => x.id === this.endId);
    const isNew = !Save.data.endings[e.id];
    Save.markEnding(e.id);
    const s = Run.s;

    // 黑幕 → 考核結果
    this.add.rectangle(W / 2, H / 2, W, H, 0x000000);
    const head = txt(this, W / 2, H / 2, '天庭考核結果出爐……', 44, '#F4B400', { origin: 0.5 });
    sfx('clang');
    this.time.delayedCall(1500, () => {
      head.destroy();
      const img = this.add.image(W / 2, H / 2, 'end' + e.id).setDisplaySize(W, H).setAlpha(0);
      this.tweens.add({ targets: img, alpha: 1, duration: 700 });
      this.tweens.add({ targets: img, scale: img.scale * 1.04, duration: 9000 });
      const g = this.add.graphics();
      g.fillGradientStyle(0x000000, 0x000000, 0x000000, 0x000000, 0, 0, 0.85, 0.85).fillRect(0, H - 300, W, 300);
      this.time.delayedCall(800, () => {
        sfx(e.id === 20 ? 'magic' : 'stamp');
        const tag = txt(this, 60, H - 250, `結局 ${e.id}／20`, 26, '#F4B400', { stroke: '#2B2118' });
        const t = txt(this, 60, H - 214, e.title, 64, '#FFF4E0', { stroke: '#D7263D', strokeW: 10 });
        const body = txt(this, 64, H - 122, e.text, 28, '#FFF4E0', { wrap: 760, stroke: '#2B2118', strokeW: 5 });
        [tag, t, body].forEach((o, i) => { o.setAlpha(0); this.tweens.add({ targets: o, alpha: 1, duration: 500, delay: i * 250 }); });
        if (isNew) {
          const nw = txt(this, 60 + t.width + 30, H - 200, 'NEW!', 36, '#ffffff', { stroke: '#D7263D', strokeW: 8 }).setAngle(-12);
          this.tweens.add({ targets: nw, scale: 1.15, duration: 400, yoyo: true, repeat: -1 });
        }
        const sum = `香火 ${s.incense}｜天庭評價 ${s.heaven}｜讀心 ${s.readCount} 次｜偷喝珍奶 ${s.teaCount} 杯`;
        txt(this, W - 30, 30, sum, 20, '#FFF4E0', { origin: [1, 0], stroke: '#2B2118', strokeW: 5 });
        button(this, W - 170, H - 230, '再上班一次', () => this.scene.start('Intro'), { w: 260, h: 74 });
        button(this, W - 170, H - 145, '圖鑑・功德簿', () => this.scene.start('Codex'), { w: 260, h: 74, size: 26 });
        button(this, W - 170, H - 60, '回標題', () => this.scene.start('Title'), { w: 260, h: 74 });
      });
    });
  }
}
