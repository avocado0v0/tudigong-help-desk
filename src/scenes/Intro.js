import Phaser from 'phaser';
import { W, H, txt, panel, button, sfx, C } from '../ui.js';
import { Save, Run } from '../state.js';
import { INTRO_FULL, NOTE_TEXT, REPLAY_LINES, PROGRESS_NOTES } from '../data.js';

export default class Intro extends Phaser.Scene {
  constructor() { super('Intro'); }
  create() {
    Run.start();
    const s = Run.s;
    if (s.trueRoute) {
      this.pages = [
        { type: 'black', text: '今天的廟，好像特別安靜。' },
        { type: 'line', lines: ['……', '今天有一位很特別的信徒，請您親自接待。'] },
        { type: 'door', text: '風鈴響了一下。\n廟門口站著一個小小的身影。' }
      ];
    } else if (Save.data.runs === 0) {
      this.pages = INTRO_FULL;
    } else {
      const last = Save.data.lastEnding;
      const lines = ['您好，因前次考核結果，您再度被派駐「巷口福德宮」。'];
      lines.push(REPLAY_LINES[last] || '試用期三天，請好自為之。');
      this.pages = [{ type: 'line', lines, quick: true }];
    }
    this.i = 0;
    this.layer = null;
    this.showPage();
  }

  clearLayer() {
    // 換頁時取消上一頁還沒跑完的打字機與延遲事件
    this.time.removeAllEvents();
    this.input.removeAllListeners('pointerdown');
    if (this.layer) this.layer.destroy(true);
    this.layer = this.add.container(0, 0);
  }

  next() { this.i++; if (this.i >= this.pages.length) this.go(); else this.showPage(); }
  go() { this.cameras.main.fadeOut(300); this.time.delayedCall(320, () => this.scene.start('Shift')); }

  showPage() {
    this.clearLayer();
    const p = this.pages[this.i];
    const L = this.layer;
    this.input.removeAllListeners('pointerdown');
    if (p.type === 'black') {
      L.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000));
      const t = txt(this, W / 2, H / 2, '', 38, '#FFF4E0', { origin: 0.5, align: 'center' });
      L.add(t);
      this.typewrite(t, p.text);
      this.clickToNext(L);
    } else if (p.type === 'line') {
      L.add(this.add.image(W / 2, H / 2, 'bg1').setDisplaySize(W, H));
      L.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.55));
      // 手機
      const px = W / 2 - 230, py = 40, pw = 460, ph = 640;
      const g = this.add.graphics();
      g.fillStyle(0x111111).fillRoundedRect(px - 14, py - 14, pw + 28, ph + 28, 40);
      g.fillStyle(0x8ca4c4).fillRoundedRect(px, py, pw, ph, 28);
      g.fillStyle(0x2b3a4a).fillRoundedRect(px, py, pw, 70, { tl: 28, tr: 28, bl: 0, br: 0 });
      L.add(g);
      L.add(txt(this, W / 2, py + 35, '天庭人事處', 26, '#ffffff', { origin: 0.5 }));
      let y = py + 100;
      p.lines.forEach((line, k) => {
        this.time.delayedCall(400 + k * 900, () => {
          sfx('line');
          const t = txt(this, px + 90, y + 14, line, 23, '#111', { wrap: 320, bold: false });
          const bh = t.height + 28;
          const b = this.add.graphics();
          b.fillStyle(0xffffff).fillRoundedRect(px + 74, y, t.width + 32, bh, 18);
          b.fillStyle(0xF4B400).fillCircle(px + 40, y + 24, 24);
          const av = txt(this, px + 40, y + 24, '天', 24, '#6b1414', { origin: 0.5 });
          L.add([b, av]); L.add(t);
          t.setPosition(px + 90, y + 14);
          y += bh + 22;
          b.setScale(0.2); this.tweens.add({ targets: b, scale: 1, duration: 200, ease: 'Back.easeOut' });
        });
      });
      const after = 400 + p.lines.length * 900;
      this.time.delayedCall(after, () => {
        if (p.quick) {
          const pct = Save.progress();
          const pn = PROGRESS_NOTES.find(n => pct >= n.at);
          L.add(button(this, W / 2 + 470, H - 200, '看便條', () => this.showNote(pn?.text), { w: 240, h: 76 }));
          L.add(button(this, W / 2 + 470, H - 100, '開始上班', () => this.go(), { w: 240, h: 76 }));
        } else {
          L.add(txt(this, W - 30, H - 30, '點擊繼續 ▶', 24, '#FFF4E0', { origin: [1, 1] }));
          this.clickToNext(L);
        }
      });
    } else if (p.type === 'note') {
      this.showNote();
    } else if (p.type === 'door') {
      L.add(this.add.image(W / 2, H / 2, 'bg2').setDisplaySize(W, H));
      L.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.4));
      L.add(panel(this, 190, 170, 900, 330));
      const t = txt(this, W / 2, 335, '', 30, '#2B2118', { origin: 0.5, align: 'center', lineSpacing: 12 });
      L.add(t);
      this.typewrite(t, p.text, () => {
        L.add(button(this, W / 2, 600, '開始上班', () => this.go(), { w: 340, h: 96, size: 36 }));
      });
    }
  }

  showNote(extra) {
    this.clearLayer();
    const L = this.layer;
    L.add(this.add.image(W / 2, H / 2, 'bg1').setDisplaySize(W, H));
    L.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.35));
    const note = this.add.image(W / 2 - 60, H / 2, 'note').setDisplaySize(640, 600).setAngle(-2);
    L.add(note);
    const body = extra ? `菜鳥：\n${extra}\n\n——前任土地公 留` : NOTE_TEXT;
    L.add(txt(this, W / 2 - 300, 150, body, 25, '#3a2a10', { wrap: 470, lineSpacing: 12 }).setAngle(-2));
    const former = this.add.image(W - 190, H - 10, 'former').setOrigin(0.5, 1).setScale(0.55);
    L.add(former);
    this.tweens.add({ targets: former, angle: 3, duration: 500, yoyo: true, repeat: -1 });
    if (extra !== undefined) {
      L.add(button(this, W - 190, 100, '開始上班', () => this.go(), { w: 260, h: 80 }));
    } else {
      L.add(txt(this, W - 30, H - 30, '點擊繼續 ▶', 24, '#FFF4E0', { origin: [1, 1], stroke: '#2B2118' }));
      this.clickToNext(L);
    }
  }

  clickToNext() {
    this.time.delayedCall(300, () => {
      this.input.once('pointerdown', () => { sfx('click'); this.next(); });
    });
  }

  typewrite(t, full, done) {
    let n = 0;
    const ev = this.time.addEvent({
      delay: 45, repeat: full.length - 1, callback: () => {
        if (!t.active) return;
        n++; t.setText(full.slice(0, n));
        if (n >= full.length) done && done();
      }
    });
    return ev;
  }
}
