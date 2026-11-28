import Phaser from 'phaser';
import { W, H, txt, C } from '../ui.js';
import { ALL_DEVOTEES } from '../data.js';

const PROPS = ['jiaobei', 'pineapple', 'apple', 'banana', 'plum', 'pear', 'stamp_gold', 'stamp_red', 'stamp_purple',
  'incense', 'lamp', 'form', 'note', 'wheel', 'redpacket', 'bubbletea', 'catcan', 'cloud', 'fire', 'plaque',
  'tablet', 'book', 'dream_piece', 'nightmare_piece'];

export default class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    const bar = this.add.graphics();
    const label = txt(this, W / 2, H / 2 - 60, '土地公準備上班中…', 34, '#F4B400', { origin: 0.5 });
    this.load.on('progress', (p) => {
      bar.clear().fillStyle(C.paper, 0.3).fillRoundedRect(W / 2 - 300, H / 2, 600, 26, 13)
        .fillStyle(C.gold, 1).fillRoundedRect(W / 2 - 300, H / 2, 600 * p, 26, 13);
    });
    this.load.on('loaderror', () => { /* 還沒生的信徒圖就用替身 */ });
    const A = 'assets/';
    for (let i = 1; i <= 6; i++) this.load.image('bg' + i, `${A}bg/b${i}.jpg`);
    for (let i = 1; i <= 20; i++) this.load.image('end' + i, `${A}endings/e${i}.jpg`);
    PROPS.forEach(p => this.load.image(p, `${A}props/${p}.png`));
    ['tdg_smile', 'tdg_shock', 'tdg_cry', 'mazu', 'inspector', 'former'].forEach(k => this.load.image(k, `${A}chars/${k}.png`));
    // 信徒立繪：把圖存成 public/assets/chars/d01.png ~ s06.png 就會自動換上
    ALL_DEVOTEES.forEach(d => this.load.image('dev_' + d.id, `${A}chars/${d.id}.png`));
    label.setDepth(1);
  }
  create() { this.scene.start('Title'); }
}
