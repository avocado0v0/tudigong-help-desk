import Phaser from 'phaser';
import { W, H, txt, button, sfx, C } from '../ui.js';
import { Save } from '../state.js';

export default class Title extends Phaser.Scene {
  constructor() { super('Title'); }
  create() {
    this.add.image(W / 2, H / 2, 'bg1').setDisplaySize(W, H);
    this.add.rectangle(W / 2, H / 2, W, H, 0x2B2118, 0.45);
    // 霓虹招牌感的標題
    const title = txt(this, W / 2, 130, '土地公客服中心', 104, '#F4B400', { origin: 0.5, stroke: '#D7263D', strokeW: 14 });
    this.tweens.add({ targets: title, alpha: 0.82, duration: 120, yoyo: true, repeat: -1, repeatDelay: 2400 });
    txt(this, W / 2, 228, '～ 願望，我們會「好好」處理 ～', 30, '#FFF4E0', { origin: 0.5, stroke: '#2B2118' });

    const tdg = this.add.image(300, H - 10, 'tdg_smile').setOrigin(0.5, 1).setScale(0.78);
    this.tweens.add({ targets: tdg, y: H - 22, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    button(this, W / 2 + 150, 360, '開始上班', () => this.scene.start('Intro'), { w: 380, h: 100, size: 38 });
    button(this, W / 2 + 150, 480, '圖鑑・功德簿', () => this.scene.start('Codex'), { w: 380, h: 100, size: 34 });

    const pct = Math.round(Save.progress() * 100);
    txt(this, W / 2 + 150, 560, `圖鑑完成度 ${pct}%　｜　已上班 ${Save.data.runs} 次`, 24, '#FFF4E0', { origin: 0.5, stroke: '#2B2118' });

    const reset = txt(this, W - 20, H - 16, '重置存檔', 20, '#FFF4E0', { origin: [1, 1] }).setAlpha(0.6).setInteractive({ useHandCursor: true });
    let armed = false;
    reset.on('pointerdown', () => {
      if (!armed) { armed = true; reset.setText('再按一次確認重置'); sfx('bad'); return; }
      Save.reset(); sfx('stamp'); this.scene.restart();
    });
    this.input.once('pointerdown', () => sfx('pop'));
  }
}
