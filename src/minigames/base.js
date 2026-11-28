import Phaser from 'phaser';
import { W, H, C, txt, panel, sfx, bigShout } from '../ui.js';

// 所有施法小遊戲的共用流程：說明 → 倒數 → 遊戲 → 判定（perfect / normal / fail）→ 回到 Shift
export class MiniGame extends Phaser.Scene {
  init(data) {
    this.day = data?.day || 1;
    this.dev = data?.dev;
    this.finished = false;
  }

  showIntro(title, desc, onStart) {
    const L = this.add.container(0, 0).setDepth(2000);
    L.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.55));
    L.add(panel(this, W / 2 - 330, H / 2 - 170, 660, 300));
    L.add(txt(this, W / 2, H / 2 - 130, title, 40, '#6b1414', { origin: [0.5, 0] }));
    L.add(txt(this, W / 2, H / 2 - 60, desc, 26, '#2B2118', { origin: [0.5, 0], align: 'center', wrap: 580, lineSpacing: 10 }));
    const cd = txt(this, W / 2, H / 2 + 80, '3', 54, '#D7263D', { origin: 0.5 });
    L.add(cd);
    let n = 3;
    sfx('click');
    this.time.addEvent({ delay: 900, repeat: 3, callback: () => {
      n--;
      if (n > 0) { cd.setText(String(n)); sfx('click'); }
      else if (n === 0) { cd.setText('開始！'); sfx('clang'); }
      else { L.destroy(true); onStart(); }
    } });
  }

  finish(q, note) {
    if (this.finished) return;
    this.finished = true;
    const label = { perfect: ['完美施法！', '#F4B400'], normal: ['勉強成功', '#ffffff'], fail: ['施法失敗……', '#ff6b6b'] }[q];
    if (note) txt(this, W / 2, H / 2 + 110, note, 30, '#FFF4E0', { origin: 0.5, stroke: '#2B2118', strokeW: 7 }).setDepth(1500);
    bigShout(this, label[0], label[1]);
    sfx(q === 'fail' ? 'bad' : 'good');
    this.time.delayedCall(1500, () => {
      const sh = this.scene.get('Shift');
      this.scene.stop();
      sh.scene.resume();
      sh.events.emit('mgdone', q);
    });
  }
}
