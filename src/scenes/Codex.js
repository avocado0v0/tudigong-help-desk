import Phaser from 'phaser';
import { W, H, C, HEX, txt, button, panel, sfx, devoteeSprite } from '../ui.js';
import { Save } from '../state.js';
import { DEVOTEES, SPECIALS, YOUNG_YOU, ENDINGS } from '../data.js';

const KINDS = [
  { k: 'perfect', name: '靈驗', fmt: '信徒評論', col: 0xa77400, stamp: 'stamp_gold' },
  { k: 'fail', name: '出包', fmt: '社會新聞', col: 0xD7263D, stamp: 'stamp_red' },
  { k: 'twist', name: '神曲解', fmt: '工作日誌', col: 0x7B2CBF, stamp: 'stamp_purple' }
];

export default class Codex extends Phaser.Scene {
  constructor() { super('Codex'); }
  create() {
    this.add.image(W / 2, H / 2, 'bg1').setDisplaySize(W, H);
    this.add.rectangle(W / 2, H / 2, W, H, 0x2B2118, 0.7);
    txt(this, 40, 24, '功德簿・圖鑑', 44, '#F4B400', { stroke: '#D7263D', strokeW: 8 });
    txt(this, 40, 84, `完成度 ${Math.round(Save.progress() * 100)}%`, 24, '#FFF4E0');
    this.tab = 'dev';
    this.tabBtns = [
      button(this, 640, 60, '信徒圖鑑', () => this.show('dev'), { w: 200, h: 64, size: 26 }),
      button(this, 860, 60, '結局圖鑑', () => this.show('end'), { w: 200, h: 64, size: 26 }),
      button(this, 1150, 60, '返回', () => this.scene.start('Title'), { w: 160, h: 64, size: 26, flat: true })
    ];
    this.body = this.add.container(0, 0);
    this.show('dev');
  }

  show(tab) {
    this.tab = tab;
    this.body.removeAll(true);
    this.tabBtns[0].setAlpha(tab === 'dev' ? 1 : 0.55);
    this.tabBtns[1].setAlpha(tab === 'end' ? 1 : 0.55);
    if (tab === 'dev') this.showDevotees(); else this.showEndings();
  }

  showDevotees() {
    const list = [...DEVOTEES, ...SPECIALS, YOUNG_YOU];
    list.forEach((d, i) => {
      const col = i % 5, row = Math.floor(i / 5);
      const x = 140 + col * 250, y = 210 + row * 178;
      const seen = Save.data.seen[d.id];
      const r = Save.data.results[d.id] || {};
      const ct = this.add.container(x, y);
      const g = this.add.graphics();
      g.fillStyle(seen ? C.paper : 0x444444, 1).fillRoundedRect(-110, -78, 220, 160, 16);
      g.lineStyle(5, d.special ? C.purple : C.red).strokeRoundedRect(-110, -78, 220, 160, 16);
      ct.add(g);
      ct.add(txt(this, 0, -40, seen ? d.emoji : '？', 52, seen ? '#000' : '#999', { origin: 0.5 }));
      ct.add(txt(this, 0, 14, seen ? d.name : '？？？', 22, seen ? '#2B2118' : '#bbb', { origin: 0.5 }));
      if (d.special !== 'young') {
        KINDS.forEach((k, j) => {
          const got = r[k.k];
          const dot = this.add.circle(-50 + j * 50, 54, 15, got ? k.col : 0x777777).setStrokeStyle(3, C.ink);
          ct.add(dot);
          ct.add(txt(this, -50 + j * 50, 54, got ? '✓' : '', 18, '#fff', { origin: 0.5 }));
        });
      }
      ct.setSize(220, 160).setInteractive({ useHandCursor: true });
      ct.on('pointerdown', () => { sfx('click'); this.detail(d); });
      this.body.add(ct);
    });
    this.body.add(txt(this, W / 2, 700, '點卡片看詳細內容　｜　● 金＝靈驗　● 紅＝出包　● 紫＝神曲解', 20, '#FFF4E0', { origin: [0.5, 1] }));
  }

  detail(d) {
    const seen = Save.data.seen[d.id];
    const r = Save.data.results[d.id] || {};
    const L = this.add.container(0, 0).setDepth(100);
    L.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.65).setInteractive());
    L.add(panel(this, 80, 70, 1120, 590));
    if (!seen) {
      L.add(txt(this, W / 2, 300, '？？？', 60, '#999', { origin: 0.5 }));
      L.add(txt(this, W / 2, 390, '提示：' + (d.hint || '多上幾次班就會遇到'), 28, '#2B2118', { origin: 0.5 }));
    } else {
      const sp = devoteeSprite(this, d, 230, 560, 380);
      L.add(sp);
      sp.mouthSet && sp.mouthSet('happy');
      L.add(txt(this, 400, 100, `${d.emoji} ${d.name}`, 40, '#6b1414'));
      L.add(txt(this, 400, 156, `特徵：${d.look}　｜　願望：「${d.wish.join('')}」`, 22, '#2B2118', { wrap: 760 }));
      if (d.special === 'young') {
        L.add(txt(this, 400, 240, Save.data.endings[20] ? d.results.perfect : '？？？', 28, '#2B2118', { wrap: 740 }));
      } else {
        KINDS.forEach((k, j) => {
          const y = 210 + j * 140;
          const got = r[k.k];
          const g = this.add.graphics();
          g.fillStyle(got ? 0xffffff : 0xe8dcc6, 1).fillRoundedRect(400, y, 760, 124, 12);
          g.lineStyle(4, k.col).strokeRoundedRect(400, y, 760, 124, 12);
          L.add(g);
          L.add(txt(this, 420, y + 10, `${k.name}｜${k.fmt}`, 22, HEX(k.col)));
          L.add(txt(this, 420, y + 40, got ? d.results[k.k] : '？？？', 18, got ? '#2B2118' : '#999', { wrap: 620, bold: false, lineSpacing: 4 }));
          if (got) {
            const st = this.add.image(1100, y + 64, k.stamp).setDisplaySize(84, 84).setAngle(-12);
            L.add(st);
            L.add(txt(this, 1100, y + 64, k.name, k.name.length > 2 ? 18 : 24, HEX(k.col), { origin: 0.5 }).setAngle(-12));
          }
        });
      }
    }
    L.add(button(this, W / 2, 640, '關閉', () => L.destroy(true), { w: 200, h: 64, flat: true }));
  }

  showEndings() {
    ENDINGS.forEach((e, i) => {
      const col = i % 5, row = Math.floor(i / 5);
      const x = 140 + col * 250, y = 190 + row * 128;
      const got = Save.data.endings[e.id];
      const ct = this.add.container(x, y);
      if (got) {
        ct.add(this.add.image(0, 0, 'end' + e.id).setDisplaySize(224, 112));
      } else {
        const g = this.add.graphics();
        g.fillStyle(0x3a3a3a, 1).fillRect(-112, -56, 224, 112);
        ct.add(g);
        ct.add(txt(this, 0, -14, '？', 40, '#888', { origin: 0.5 }));
      }
      const g2 = this.add.graphics();
      g2.lineStyle(4, got ? C.gold : 0x666666).strokeRect(-112, -56, 224, 112);
      g2.fillStyle(0x000000, 0.65).fillRect(-112, 26, 224, 30);
      ct.add(g2);
      ct.add(txt(this, 0, 41, `${e.id}. ${got ? e.title : '？？？'}`, 18, got ? '#F4B400' : '#aaa', { origin: 0.5 }));
      ct.setSize(224, 112).setInteractive({ useHandCursor: true });
      ct.on('pointerdown', () => { sfx('click'); this.endingDetail(e, got); });
      this.body.add(ct);
    });
    const n = ENDINGS.filter(e => Save.data.endings[e.id]).length;
    this.body.add(txt(this, W / 2, 700, `已解鎖結局 ${n}／20　｜　點擊查看（未解鎖的會顯示提示）`, 20, '#FFF4E0', { origin: [0.5, 1] }));
  }

  endingDetail(e, got) {
    const L = this.add.container(0, 0).setDepth(100);
    L.add(this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.8).setInteractive());
    if (got) {
      L.add(this.add.image(W / 2, 300, 'end' + e.id).setDisplaySize(880, 491));
      L.add(txt(this, W / 2, 570, `結局 ${e.id}｜${e.title}`, 36, '#F4B400', { origin: 0.5, stroke: '#2B2118' }));
      L.add(txt(this, W / 2, 620, e.text, 24, '#FFF4E0', { origin: 0.5, wrap: 900, align: 'center' }));
    } else {
      L.add(txt(this, W / 2, 280, `結局 ${e.id}｜？？？`, 44, '#aaa', { origin: 0.5 }));
      L.add(txt(this, W / 2, 360, '提示：' + e.hint, 30, '#FFF4E0', { origin: 0.5 }));
    }
    L.add(button(this, W - 120, 60, '關閉', () => L.destroy(true), { w: 160, h: 60, flat: true }));
  }
}
