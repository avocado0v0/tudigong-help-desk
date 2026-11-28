import Phaser from 'phaser';
import { W, H, C, txt, sfx, timerBar, floatText } from '../ui.js';
import { MiniGame } from './base.js';

// 托夢：把夢境碎片拼回去，不要用到惡夢碎片
export default class Dream extends MiniGame {
  constructor() { super('Dream'); }
  create() {
    this.add.image(W / 2, H / 2, 'bg3').setDisplaySize(W, H);
    const src = 'bg2';
    const tex = this.textures.get(src);
    const sw = tex.source[0].width, sh = tex.source[0].height;
    const cols = 3, rows = 2, pw = 200, ph = 140;
    const ox = W / 2 - (cols * pw) / 2, oy = 90;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const fname = `dream_${r}_${c}`;
      if (!tex.has(fname)) tex.add(fname, 0, (c * sw) / cols, (r * sh) / rows, sw / cols, sh / rows);
    }
    // 拼圖框 + 淡淡的提示
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.35).fillRoundedRect(ox - 12, oy - 12, cols * pw + 24, rows * ph + 24, 16);
    this.add.image(ox + (cols * pw) / 2, oy + (rows * ph) / 2, src).setDisplaySize(cols * pw, rows * ph).setAlpha(0.18);
    g.lineStyle(3, 0x7B2CBF, 0.8);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) g.strokeRect(ox + c * pw, oy + r * ph, pw, ph);
    txt(this, W / 2, oy + rows * ph + 22, `把夢境碎片拼回去，幫${this.dev?.name || '信徒'}托一個好夢`, 24, '#4b2a7a', { origin: [0.5, 0], stroke: '#fff', strokeW: 5 });

    this.pieces = [];
    this.nightmareUsed = false;
    const slots = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) slots.push({ r, c, x: ox + c * pw + pw / 2, y: oy + r * ph + ph / 2 });
    const order = Phaser.Utils.Array.Shuffle(slots.slice());
    const nightmares = this.day >= 2 ? 2 : 1;
    const total = order.length + nightmares;
    const trayY = [530, 650];
    const placeAt = (i) => ({ x: 150 + (i % 5) * 245, y: trayY[Math.floor(i / 5)] });
    const traySlots = Phaser.Utils.Array.Shuffle([...Array(total).keys()]);
    order.forEach((sl, i) => {
      const p = this.add.image(0, 0, src, `dream_${sl.r}_${sl.c}`).setDisplaySize(pw * 0.8, ph * 0.8);
      const pos = placeAt(traySlots[i]);
      p.setPosition(pos.x, pos.y).setAngle(Phaser.Math.Between(-10, 10));
      p.slot = sl; p.home = pos;
      this.makeDraggable(p, pw, ph);
      this.pieces.push(p);
    });
    for (let k = 0; k < nightmares; k++) {
      const pos = placeAt(traySlots[order.length + k]);
      const n = this.add.image(pos.x, pos.y, 'nightmare_piece').setScale(0.38);
      n.nightmare = true; n.home = pos;
      this.makeDraggable(n, pw, ph);
    }
    this.area = { x: ox, y: oy, w: cols * pw, h: rows * ph };
    this.input.enabled = false;
    this.showIntro('💤 托夢・夢境拼圖', '把碎片拖回正確位置\n小心！黑色的是「惡夢碎片」，放進去夢會變調', () => {
      this.input.enabled = true;
      this.timer = timerBar(this, this.day >= 3 ? 20 : 24, () => this.finish('fail', '夢還沒拼完，信徒就醒了'));
    });
  }

  makeDraggable(p, pw, ph) {
    p.setInteractive({ useHandCursor: true, draggable: true });
    this.input.setDraggable(p);
    p.on('dragstart', () => { p.setDepth(10); p.setAngle(0); });
    p.on('drag', (ptr, x, y) => { p.x = x; p.y = y; });
    p.on('dragend', () => {
      if (this.finished) return;
      const a = this.area;
      const inArea = p.x > a.x && p.x < a.x + a.w && p.y > a.y && p.y < a.y + a.h;
      if (p.nightmare && inArea) {
        this.nightmareUsed = true;
        sfx('bad'); this.cameras.main.flash(300, 120, 0, 60);
        floatText(this, p.x, p.y, '惡夢！夢變調了', '#ff6b6b', 30);
        p.disableInteractive(); this.tweens.add({ targets: p, scale: 0, angle: 360, duration: 400 });
        return;
      }
      if (!p.nightmare && Phaser.Math.Distance.Between(p.x, p.y, p.slot.x, p.slot.y) < 75) {
        sfx('pop');
        p.disableInteractive();
        this.tweens.add({ targets: p, x: p.slot.x, y: p.slot.y, displayWidth: pw, displayHeight: ph, duration: 120 });
        p.placed = true;
        if (this.pieces.every(q => q.placed)) {
          this.timer.destroy();
          this.time.delayedCall(250, () => this.finish(this.nightmareUsed ? 'normal' : 'perfect',
            this.nightmareUsed ? '夢拼好了，但混進了一點惡夢' : '好夢一場'));
        }
      } else {
        this.tweens.add({ targets: p, x: p.home.x, y: p.home.y, duration: 160 });
      }
    });
  }
}
