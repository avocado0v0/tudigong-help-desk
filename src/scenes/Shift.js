import Phaser from 'phaser';
import { W, H, C, HEX, txt, panel, button, floatText, bigShout, devoteeSprite, emote, sfx, timerBar } from '../ui.js';
import { Save, Run } from '../state.js';
import { findDevotee, MINIGAMES, OFFERINGS, MAZU_MSGS } from '../data.js';

const MG_SCENE = { dream: 'Dream', cloud: 'Cloud', cat: 'Cat', packet: 'Packet', wheel: 'Wheel' };
const DEV_X = 1050, DEV_Y = 640;

export default class Shift extends Phaser.Scene {
  constructor() { super('Shift'); }

  create() {
    this.s = Run.s;
    this.cameras.main.fadeIn(300);
    this.add.image(W / 2, H / 2, 'bg1').setDisplaySize(W, H);
    this.dim = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0).setDepth(5);
    this.tdg = this.add.image(150, H + 6, 'tdg_smile').setOrigin(0.5, 1).setScale(0.52).setDepth(20);
    this.tweens.add({ targets: this.tdg, scaleY: 0.53, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.hud = this.add.container(0, 0).setDepth(700);
    this.stage = this.add.container(0, 0).setDepth(100);
    this.devLayer = this.add.container(0, 0).setDepth(60);
    this.makeFridge();
    this.startDay();
  }

  // ---------------- 共用 ----------------
  face(k) { this.tdg.setTexture({ smile: 'tdg_smile', shock: 'tdg_shock', cry: 'tdg_cry' }[k]); }
  clearStage() { this.stage.removeAll(true); }
  later(ms, fn) { this.time.delayedCall(ms, fn); }

  change(field, amount, x = 640, y = 120) {
    if (!amount) return;
    if (field === 'incense' && amount < 0 && this.s.apple) amount = Math.round(amount / 2);
    this.s[field] += amount;
    Run.clamp();
    const name = field === 'incense' ? '香火' : '天庭評價';
    floatText(this, x, y, `${name} ${amount > 0 ? '+' : ''}${amount}`, amount > 0 ? '#F4B400' : '#ff6b6b', 30);
    this.drawHUD();
  }

  drawHUD() {
    const s = this.s, L = this.hud;
    L.removeAll(true);
    const g = this.add.graphics();
    g.fillStyle(C.ink, 0.85).fillRoundedRect(10, 8, W - 20, 62, 18);
    L.add(g);
    L.add(txt(this, 34, 39, `第 ${s.day} 天／3`, 28, '#F4B400', { origin: [0, 0.5] }));
    // 香火
    L.add(this.add.image(232, 39, 'incense').setDisplaySize(30, 42));
    L.add(txt(this, 254, 39, '香火', 22, '#FFF4E0', { origin: [0, 0.5] }));
    const bar = (x, v, col) => {
      g.fillStyle(0x000000, 0.5).fillRoundedRect(x, 28, 180, 22, 11);
      g.fillStyle(col, 1).fillRoundedRect(x + 3, 31, 174 * v / 100, 16, 8);
    };
    bar(308, s.incense, C.gold);
    // 法力
    L.add(txt(this, 520, 39, '法力', 22, '#FFF4E0', { origin: [0, 0.5] }));
    for (let i = 0; i < s.manaMax; i++) {
      const lamp = this.add.image(590 + i * 34, 39, 'lamp').setDisplaySize(28, 44);
      if (i >= s.mana) lamp.setTint(0x333333).setAlpha(0.6);
      L.add(lamp);
    }
    // 天庭評價
    L.add(this.add.image(840, 39, 'form').setDisplaySize(40, 42));
    L.add(txt(this, 864, 39, '天庭評價', 22, '#FFF4E0', { origin: [0, 0.5] }));
    bar(960, s.heaven, 0x8fd0ff);
    const back = txt(this, W - 32, 39, '✖', 26, '#FFF4E0', { origin: [1, 0.5] }).setInteractive({ useHandCursor: true });
    back.on('pointerdown', () => { if (this.confirmQuit) this.scene.start('Title'); else { this.confirmQuit = true; floatText(this, W - 120, 90, '再按一次回標題', '#fff', 22); } });
    L.add(back);
  }

  say(text, who = 'dev', opts = {}) {
    // 信徒說話泡泡（右上），土地公泡泡（左下）
    if (this.bubble) this.bubble.destroy(true);
    const ct = this.add.container(0, 0).setDepth(400);
    let x, y, w = 540;
    if (who === 'dev') { x = 700; y = 86; }
    else { x = 40; y = 300; w = 460; }
    const t = txt(this, x + 24, y + 18, text, 26, opts.inner ? '#0b3d6b' : '#2B2118', { wrap: w - 48, bold: !opts.inner });
    const h = t.height + 36;
    const g = this.add.graphics();
    const fill = opts.inner ? 0xd9ecff : C.paper;
    g.fillStyle(0x000000, 0.2).fillRoundedRect(x + 5, y + 6, w, h, 18);
    g.fillStyle(fill, 1).fillRoundedRect(x, y, w, h, 18);
    g.lineStyle(4, opts.inner ? C.blue : C.ink).strokeRoundedRect(x, y, w, h, 18);
    if (who === 'dev') g.fillStyle(fill, 1).fillTriangle(x + w - 160, y + h - 2, x + w - 110, y + h - 2, x + w - 120, y + h + 36);
    ct.add([g, t]);
    if (opts.inner) ct.add(txt(this, x + w - 16, y - 14, '💭 讀心', 22, '#1A73E8', { origin: [1, 0], stroke: '#fff', strokeW: 5 }));
    ct.setScale(0.9).setAlpha(0);
    this.tweens.add({ targets: ct, scale: 1, alpha: 1, duration: 160 });
    this.bubble = ct;
    return ct;
  }

  heading(s) {
    const t = txt(this, 410, 92, s, 28, '#FFF4E0', { origin: [0.5, 0], align: 'center', wrap: 520, stroke: '#2B2118', strokeW: 7 });
    this.stage.add(t);
    return t;
  }

  // ---------------- 一天開始 ----------------
  startDay() {
    const s = this.s;
    s.day++;
    s.manaMax = 5;
    s.mana = 5;
    s.apple = false;
    this.confirmQuit = false;
    this.devId = s.lineup[s.day - 1];
    if (s.day === 3 && !s.trueRoute && s.heaven < 35 && !this.devId.startsWith('s')) this.devId = 's04';
    this.drawHUD();
    this.face('smile');
    this.banner(`第 ${s.day} 天`, () => this.stepOffering());
  }

  banner(text, next) {
    const r = this.add.rectangle(W / 2, H / 2, W, 160, C.red, 0.95).setDepth(950);
    const t = txt(this, W / 2, H / 2, text, 80, '#F4B400', { origin: 0.5, stroke: '#2B2118', strokeW: 10 }).setDepth(951);
    r.scaleY = 0; this.tweens.add({ targets: r, scaleY: 1, duration: 220 });
    t.x = -300; this.tweens.add({ targets: t, x: W / 2, duration: 380, ease: 'Back.easeOut' });
    sfx('clang');
    this.later(1300, () => this.tweens.add({ targets: [r, t], alpha: 0, duration: 250, onComplete: () => { r.destroy(); t.destroy(); next(); } }));
  }

  // ---------------- 1. 擺供桌 ----------------
  stepOffering() {
    this.clearStage();
    const s = this.s;
    this.dim.setAlpha(0.35);
    this.heading('開店準備：把供品拖到盤子上（最多 3 樣）').setX(640).setWordWrapWidth(900);
    const plateX = 640, plateY = 300;
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1).fillEllipse(plateX, plateY + 20, 460, 150);
    g.lineStyle(6, C.ink).strokeEllipse(plateX, plateY + 20, 460, 150);
    g.lineStyle(3, C.gold).strokeEllipse(plateX, plateY + 20, 400, 115);
    this.stage.add(g);
    const slots = [plateX - 130, plateX, plateX + 130].map(x => ({ x, y: plateY, item: null }));
    const info = txt(this, 640, 420, '滑鼠移到供品上可以看效果', 24, '#FFF4E0', { origin: 0.5, stroke: '#2B2118' });
    this.stage.add(info);
    const shelf = this.add.graphics();
    shelf.fillStyle(0x6b3a1e, 1).fillRoundedRect(330, 560, 620, 30, 10);
    this.stage.add(shelf);
    OFFERINGS.forEach((o, i) => {
      const hx = 390 + i * 125, hy = 520;
      const img = this.add.image(hx, hy, o.id).setInteractive({ useHandCursor: true, draggable: true });
      img.setScale(100 / Math.max(img.width, img.height));
      img.home = { x: hx, y: hy }; img.slot = null; img.offer = o;
      this.input.setDraggable(img);
      img.on('pointerover', () => info.setText(`${o.name}（${o.meaning}）：${o.effect}`));
      img.on('drag', (p, x, y) => { img.x = x; img.y = y; });
      img.on('dragstart', () => { if (img.slot) { img.slot.item = null; img.slot = null; } img.setDepth(10); });
      img.on('dragend', () => {
        const free = slots.filter(sl => !sl.item).sort((a, b) => Phaser.Math.Distance.Between(img.x, img.y, a.x, a.y) - Phaser.Math.Distance.Between(img.x, img.y, b.x, b.y))[0];
        if (free && Phaser.Math.Distance.Between(img.x, img.y, plateX, plateY) < 260 && img.y < 420) {
          free.item = img; img.slot = free; sfx('pop');
          this.tweens.add({ targets: img, x: free.x, y: free.y, duration: 120 });
        } else {
          this.tweens.add({ targets: img, x: img.home.x, y: img.home.y, duration: 160 });
        }
      });
      this.stage.add(img);
    });
    const go = button(this, 640, 650, '開門營業', () => {
      const chosen = slots.filter(sl => sl.item).map(sl => sl.item.offer.id);
      s.offering = chosen;
      if (chosen.includes('pineapple')) { s.manaMax = 6; s.mana = 6; floatText(this, 640, 220, '旺來！法力上限 +1'); }
      if (chosen.includes('apple')) { s.apple = true; floatText(this, 640, 260, '平安！失敗懲罰減半', '#9cff9c'); }
      const combo = ['banana', 'plum', 'pear'].every(f => chosen.includes(f));
      if (combo && !s.ghostCalled && this.devId !== 's06') {
        s.ghostCalled = true;
        this.devId = 's03';
        this.cameras.main.flash(500, 120, 180, 255);
        floatText(this, 640, 300, '香蕉、李子、梨……招、你、來？', '#bfe3ff', 32);
      }
      this.drawHUD();
      this.later(700, () => this.stepArrive());
    }, { w: 300, h: 80 });
    this.stage.add(go);
  }

  // ---------------- 2. 信徒登場 ----------------
  stepArrive() {
    this.clearStage();
    this.dim.setAlpha(0);
    const dev = findDevotee(this.devId);
    this.dev = dev;
    this.devState = { patience: 3, reads: 0, revealed: false };
    Save.markSeen(dev.id);
    this.devLayer.removeAll(true);
    const sp = devoteeSprite(this, dev, W + 200, DEV_Y, 400);
    this.devSprite = sp;
    this.devLayer.add(sp);
    sfx('whoosh');
    this.tweens.add({ targets: sp, x: DEV_X, duration: 700, ease: 'Quad.easeOut' });
    this.tweens.add({ targets: sp, y: DEV_Y - 12, duration: 120, yoyo: true, repeat: 5 });
    this.nameTag = this.add.container(0, 0).setDepth(300);
    this.drawNameTag();
    this.setupMindRead(sp);
    this.later(800, () => {
      this.say(dev.hello);
      this.later(1400, () => this.maybeQTE(0, () => this.stepJiaobei()));
    });
  }

  drawNameTag() {
    const L = this.nameTag; L.removeAll(true);
    const g = this.add.graphics();
    g.fillStyle(C.ink, 0.85).fillRoundedRect(DEV_X - 150, DEV_Y + 10, 300, 62, 14);
    L.add(g);
    L.add(txt(this, DEV_X, DEV_Y + 26, this.dev.name, 24, '#F4B400', { origin: [0.5, 0] }));
    L.add(txt(this, DEV_X, DEV_Y + 52, '耐心 ' + '❤️'.repeat(this.devState.patience) + '🖤'.repeat(3 - this.devState.patience), 16, '#fff', { origin: [0.5, 0.5] }).setY(DEV_Y + 58));
  }

  losePatience(n = 1) {
    this.devState.patience = Math.max(0, this.devState.patience - n);
    this.drawNameTag();
    emote(this, this.devSprite, '💢');
    this.devSprite.mouthSet('sad');
    sfx('bad');
    return this.devState.patience <= 0;
  }

  // ---------------- 讀心（長按信徒） ----------------
  setupMindRead(sp) {
    const zone = this.add.zone(DEV_X, DEV_Y - 200, 280, 420).setInteractive({ useHandCursor: true }).setDepth(70);
    this.devLayer.add(zone);
    this.canRead = false;
    let ring = null, holdEv = null;
    const cancel = () => { if (holdEv) holdEv.remove(); holdEv = null; if (ring) ring.destroy(); ring = null; };
    zone.on('pointerdown', () => {
      if (!this.canRead) return;
      const st = this.devState;
      if (st.reads >= 2) { floatText(this, DEV_X, 200, '已經看不到更多了', '#bfe3ff', 26); return; }
      if (this.s.mana < 1) { floatText(this, DEV_X, 200, '法力不夠！', '#ff6b6b', 26); sfx('bad'); return; }
      const t0 = this.time.now;
      ring = this.add.graphics().setDepth(600);
      holdEv = this.time.addEvent({
        delay: 16, loop: true, callback: () => {
          const p = (this.time.now - t0) / 900;
          ring.clear().lineStyle(10, C.blue, 1).beginPath();
          ring.arc(DEV_X, DEV_Y - 220, 70, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, p)); ring.strokePath();
          if (p >= 1) { cancel(); this.doMindRead(); }
        }
      });
    });
    zone.on('pointerup', cancel);
    zone.on('pointerout', cancel);
  }

  doMindRead() {
    const st = this.devState, s = this.s;
    s.mana -= 1; s.manaSpent += 1; s.readCount += 1; st.reads += 1;
    if (!st.revealed) { st.revealed = true; this.hiddenJustRevealed = true; }
    this.drawHUD();
    sfx('magic');
    this.cameras.main.flash(300, 120, 180, 255);
    const line = this.dev.inner[st.reads - 1] || this.dev.inner[0];
    this.say(line, 'dev', { inner: true });
    floatText(this, DEV_X, 180, st.reads === 1 ? '解鎖隱藏曲解！' : '讀到更深的心事', '#8fd0ff', 28);
    if (this.onRead) this.onRead();
  }

  // ---------------- 3. 擲筊 ----------------
  stepJiaobei() {
    this.clearStage();
    this.face('smile');
    this.say('（雙手合十）土地公，您願意幫我嗎？');
    this.heading('擲筊：按住蓄力，在金色區間放開！');
    const bx = 560;
    const cups = this.add.image(bx, 330, 'jiaobei').setScale(0.6);
    this.stage.add(cups);
    // 力道條
    const g = this.add.graphics();
    this.stage.add(g);
    const drawMeter = (v) => {
      g.clear();
      g.fillStyle(C.ink, 0.85).fillRoundedRect(bx - 230, 430, 460, 40, 16);
      g.fillStyle(0x6b6b6b, 1).fillRect(bx - 222, 438, 444, 24);
      g.fillStyle(C.gold, 1).fillRect(bx - 222 + 444 * 0.55, 438, 444 * 0.25, 24);
      g.fillStyle(C.red, 1).fillRect(bx - 222 + 444 * 0.92, 438, 444 * 0.08, 24);
      g.fillStyle(0xffffff, 1).fillRect(bx - 222 + 444 * v - 4, 432, 8, 36);
    };
    drawMeter(0);
    let power = 0, dir = 1, charging = false, thrown = false;
    const tick = this.time.addEvent({ delay: 16, loop: true, callback: () => {
      if (!charging) return;
      power += dir * 0.022; if (power >= 1) { power = 1; dir = -1; } if (power <= 0) { power = 0; dir = 1; }
      drawMeter(power);
    } });
    const hold = button(this, bx, 540, '按住蓄力', null, { w: 300, h: 84 });
    this.stage.add(hold);
    const startCharge = () => { if (thrown) return; charging = true; power = 0; dir = 1; hold.label.setText('放開擲出！'); };
    const release = () => {
      if (!charging || thrown) return;
      charging = false; thrown = true; tick.remove();
      this.throwCups(cups, power);
    };
    hold.on('pointerdown', startCharge);
    hold.on('pointerup', release);
    hold.on('pointerout', release);
    const key = this.input.keyboard.addKey('SPACE');
    key.on('down', startCharge); key.on('up', release);
    this.events.once('stepchange', () => { key.removeAllListeners(); tick.remove(); });
    const refuse = txt(this, bx, 620, '（偷偷翻成陰筊，不想接這位）', 22, '#FFF4E0', { origin: 0.5, stroke: '#2B2118' }).setInteractive({ useHandCursor: true });
    refuse.on('pointerdown', () => { if (thrown) return; thrown = true; charging = false; tick.remove(); this.showCupResult(cups, 'yin', true); });
    this.stage.add(refuse);
  }

  throwCups(cups, power) {
    sfx('whoosh');
    let pr;
    if (power >= 0.92) {
      // 太用力，打到信徒
      this.tweens.add({ targets: cups, x: DEV_X, y: 220, angle: 1080, duration: 450, onComplete: () => {
        this.cameras.main.shake(200, 0.01);
        floatText(this, DEV_X, 200, '太用力打到人了！', '#ff6b6b');
        const gone = this.losePatience(1);
        this.tweens.add({ targets: cups, x: 560, y: 330, angle: 0, duration: 400, onComplete: () => {
          if (gone) return this.devLeaves('angry');
          this.later(300, () => { this.events.emit('stepchange'); this.stepJiaobei(); });
        } });
      } });
      return;
    }
    if (power >= 0.55 && power < 0.8) pr = [0.72, 0.2, 0.08];
    else if (power >= 0.8) pr = [0.45, 0.3, 0.25];
    else pr = [0.4, 0.4, 0.2];
    const r = Math.random();
    const result = r < pr[0] ? 'sheng' : r < pr[0] + pr[1] ? 'xiao' : 'yin';
    const h = 120 + power * 200;
    this.tweens.add({ targets: cups, y: 330 - h, angle: 720 * (0.5 + power), duration: 380, ease: 'Quad.easeOut', yoyo: true, onComplete: () => {
      sfx('drop'); this.cameras.main.shake(120, 0.006);
      this.showCupResult(cups, result, false);
    } });
  }

  showCupResult(cups, result, onPurpose) {
    this.events.emit('stepchange');
    cups.setVisible(false);
    // 用圖形畫出兩片筊的正反面
    const g = this.add.graphics();
    const draw = (x, flatUp) => {
      g.fillStyle(0x9e1b1b, 1);
      if (flatUp) {
        g.fillEllipse(x, 330, 150, 70); g.fillStyle(0xe8c9a0, 1).fillEllipse(x, 326, 126, 48);
      } else {
        g.fillStyle(C.red, 1).fillEllipse(x, 330, 150, 70); g.fillStyle(0xff7a7a, 0.7).fillEllipse(x - 20, 318, 60, 18);
      }
      g.lineStyle(5, C.ink).strokeEllipse(x, 330, 150, 70);
    };
    const faces = { sheng: [true, false], xiao: [true, true], yin: [false, false] }[result];
    draw(470, faces[0]); draw(650, faces[1]);
    this.stage.add(g);
    const label = { sheng: '聖筊！', xiao: '笑筊……', yin: '陰筊' }[result];
    const col = { sheng: '#F4B400', xiao: '#ffffff', yin: '#8fa3b8' }[result];
    const t = txt(this, 560, 410, label, 56, col, { origin: 0.5, stroke: '#2B2118', strokeW: 9 });
    this.stage.add(t); t.setScale(0); this.tweens.add({ targets: t, scale: 1, duration: 260, ease: 'Back.easeOut' });
    if (result === 'sheng') {
      sfx('good');
      this.devSprite.mouthSet('happy'); emote(this, this.devSprite, '🙏');
      this.later(1300, () => this.stepConsult());
    } else if (result === 'xiao') {
      sfx('pop');
      this.say('……土地公在笑我嗎？再擲一次。');
      this.later(1200, () => {
        if (this.losePatience(1)) return this.devLeaves('angry');
        this.stepJiaobei();
      });
    } else {
      sfx('bad');
      this.later(900, () => this.devLeaves('yin', onPurpose));
    }
  }

  devLeaves(reason, onPurpose) {
    const s = this.s;
    this.canRead = false;
    if (reason === 'yin') {
      s.yinCount++;
      s.outcomes.push('none');
      this.say(onPurpose ? '……陰筊？好吧，我去別間拜。' : '陰筊……土地公不要我……（哭著跑走）');
      this.face('shock');
      this.change('incense', -8);
      this.tweens.add({ targets: this.devSprite, x: W + 300, duration: 900, delay: 900, onComplete: () => this.endDay() });
    } else {
      // 耐心歸零：氣跑 → 算出包
      this.say('你這神明到底有沒有在聽啊！（氣跑）');
      this.face('cry');
      this.tweens.add({ targets: this.devSprite, x: W + 300, duration: 700, delay: 900, onComplete: () => this.showResult('fail', 'normal', true) });
    }
  }

  // ---------------- 4. 問診 ----------------
  stepConsult() {
    this.clearStage();
    this.canRead = true;
    this.qIndex = 0;
    this.askQuestion();
    if (!this.readHintShown) {
      this.readHintShown = true;
    }
    this.fridgeOn(true);
  }

  askQuestion() {
    this.clearStage();
    const dev = this.dev;
    const q = dev.questions[this.qIndex];
    this.heading(`問診 ${this.qIndex + 1}/2：你想問什麼？`);
    this.stage.add(txt(this, 560, 140, '💡 長按信徒 1 秒可以讀心（消耗 1 法力）', 22, '#bfe3ff', { origin: [0.5, 0], stroke: '#2B2118', strokeW: 6 }));
    const opts = Phaser.Utils.Array.Shuffle(q.opts.slice());
    opts.forEach((o, i) => {
      const b = button(this, 560, 250 + i * 112, o.t, () => this.answer(o), { w: 620, h: 92, flat: true, size: 25 });
      this.stage.add(b);
    });
  }

  answer(o) {
    this.clearStage();
    this.say(o.r);
    if (o.reveal && !this.devState.revealed) {
      this.devState.revealed = true;
      this.later(600, () => floatText(this, DEV_X, 180, '好像聽出了什麼……解鎖隱藏曲解！', '#8fd0ff', 26));
    }
    let gone = false;
    if (o.v > 0) { this.devSprite.mouthSet('happy'); emote(this, this.devSprite, '😊'); sfx('good'); }
    else if (o.v < 0) gone = this.losePatience(1);
    else { this.devSprite.mouthSet('neutral'); emote(this, this.devSprite, '😐'); }
    this.later(1700, () => {
      if (gone) return this.devLeaves('angry');
      this.qIndex++;
      if (this.qIndex < this.dev.questions.length) this.askQuestion();
      else this.stepTwist();
    });
  }

  // ---------------- 5. 點字曲解 ----------------
  stepTwist() {
    this.clearStage();
    const dev = this.dev, st = this.devState, s = this.s;
    this.say('那……我的願望就拜託您了！');
    this.heading('點字曲解：點發亮的字，切換不同解讀');
    const L = this.stage;
    L.add(panel(this, 250, 150, 620, 430));
    const interps = dev.interps;
    let idx = 0;
    const content = this.add.container(0, 0);
    L.add(content);
    const render = () => {
      content.removeAll(true);
      const it = interps[idx];
      const locked = it.hidden && !st.revealed;
      // 願望句子
      const pre = txt(this, 0, 0, dev.wish[0], 34, '#2B2118');
      const keyLabel = locked ? '🔒？？？' : it.key;
      const key = txt(this, 0, 0, keyLabel, 34, '#ffffff');
      const post = txt(this, 0, 0, dev.wish[2], 34, '#2B2118');
      const total = pre.width + key.width + 36 + post.width;
      let x = 560 - total / 2, y = 190;
      pre.setPosition(x, y); x += pre.width + 18;
      const kg = this.add.graphics();
      kg.fillStyle(locked ? 0x777777 : (it.hidden ? C.purple : C.red), 1).fillRoundedRect(x - 12, y - 6, key.width + 24, key.height + 12, 12);
      kg.lineStyle(4, C.gold).strokeRoundedRect(x - 12, y - 6, key.width + 24, key.height + 12, 12);
      key.setPosition(x, y); x += key.width + 18;
      post.setPosition(x, y);
      const hit = this.add.zone(key.x + key.width / 2, y + key.height / 2, key.width + 30, key.height + 20).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => { sfx('pop'); idx = (idx + 1) % interps.length; render(); });
      content.add([kg, pre, key, post, hit]);
      this.tweens.add({ targets: kg, alpha: 0.7, duration: 500, yoyo: true, repeat: -1 });
      // 頁碼
      content.add(txt(this, 560, 262, interps.map((_, i) => i === idx ? '●' : '○').join(' ') + '　（點紅字切換）', 20, '#7a5a2a', { origin: [0.5, 0] }));
      if (locked) {
        content.add(txt(this, 560, 330, '這裡好像還有別的解讀……\n讀心，或問對問題就能解鎖。', 26, '#555', { origin: [0.5, 0], align: 'center' }));
      } else {
        content.add(txt(this, 290, 310, '解讀：' + it.desc, 26, '#2B2118', { wrap: 540 }));
        content.add(txt(this, 290, 370, `施法方式：${MINIGAMES[it.mg].icon} ${MINIGAMES[it.mg].name}`, 24, '#6b1414'));
        content.add(txt(this, 290, 412, '消耗法力：', 24, '#2B2118'));
        for (let i = 0; i < it.cost; i++) content.add(this.add.image(420 + i * 32, 426, 'lamp').setDisplaySize(26, 40));
        content.add(txt(this, 290, 456, '信徒可能的反應：' + it.react, 24, '#2B2118'));
      }
      const can = !locked && s.mana >= it.cost;
      const go = button(this, 560, 535, can ? '施法！' : (locked ? '尚未解鎖' : '法力不夠'), () => this.cast(it), { w: 260, h: 72, size: 30 });
      go.setEnabled(can);
      content.add(go);
    };
    render();
    this.onRead = () => render();
    const lazy = txt(this, 560, 610, '（隨便應付一下，不花法力）', 22, '#FFF4E0', { origin: 0.5, stroke: '#2B2118' }).setInteractive({ useHandCursor: true });
    lazy.on('pointerdown', () => { this.onRead = null; this.canRead = false; this.showResult('fail', 'normal'); });
    L.add(lazy);
  }

  cast(it) {
    const s = this.s;
    this.onRead = null;
    this.canRead = false;
    this.fridgeOn(false);
    s.mana -= it.cost; s.manaSpent += it.cost;
    this.drawHUD();
    this.chosen = it;
    sfx('magic');
    this.clearStage();
    // 廉價神蹟特效
    const flash = txt(this, W / 2, H / 2, '靈', 260, '#F4B400', { origin: 0.5, stroke: '#D7263D', strokeW: 16 }).setDepth(900).setScale(0.2);
    this.tweens.add({ targets: flash, scale: 1.4, angle: 360, alpha: 0, duration: 900, onComplete: () => flash.destroy() });
    this.later(900, () => {
      this.events.once('mgdone', (q) => this.showResult(it.kind, q));
      this.scene.launch(MG_SCENE[it.mg], { day: s.day, dev: this.dev });
      this.scene.pause();
    });
  }

  // ---------------- 6. 結果 ----------------
  showResult(kind, quality, left = false) {
    const s = this.s, dev = this.dev;
    this.clearStage();
    this.canRead = false;
    const outcome = quality === 'fail' ? 'fail' : kind;
    this.outcome = outcome;
    s.outcomes.push(outcome);
    if (dev.special === 'young') s.specialOutcome.young = true;
    else if (dev.special) s.specialOutcome[dev.special] = outcome;
    if (dev.special !== 'young') Save.markResult(dev.id, outcome);

    const shout = { perfect: ['靈驗！', '#F4B400'], fail: ['出包啦！', '#D7263D'], twist: ['神曲解！', '#c58bff'] }[outcome];
    if (dev.special === 'young') { shout[0] = '……'; }
    bigShout(this, shout[0], shout[1]);
    this.face(outcome === 'perfect' ? 'smile' : outcome === 'fail' ? 'cry' : 'shock');
    if (!left) { this.devSprite.mouthSet(outcome === 'fail' ? 'sad' : 'happy'); }

    this.later(1200, () => {
      this.dim.setAlpha(0.45);
      const L = this.stage;
      L.add(panel(this, 270, 120, 740, 450));
      const type = { perfect: '📝 信徒評論', fail: '📰 社會新聞', twist: '📒 土地公工作日誌' }[outcome];
      L.add(txt(this, 310, 150, `${dev.emoji} ${dev.name}　${type}`, 28, '#6b1414'));
      let body = dev.results[outcome] || '';
      if (left) body = `（信徒氣跑了）\n${body}`;
      if (quality === 'normal' && outcome !== 'fail') body += '\n\n（施法有點小失誤，效果打了折扣）';
      L.add(txt(this, 310, 210, body, 30, '#2B2118', { wrap: 660, lineSpacing: 12 }));
      // 蓋章
      const stampKey = { perfect: 'stamp_gold', fail: 'stamp_red', twist: 'stamp_purple' }[outcome];
      const stampWord = { perfect: '靈驗', fail: '出包', twist: '神曲解' }[outcome];
      const st = this.add.container(880, 470);
      const si = this.add.image(0, 0, stampKey).setDisplaySize(170, 170);
      const sw = txt(this, 0, 0, stampWord, stampWord.length > 2 ? 34 : 44, HEX({ perfect: 0xa77400, fail: C.red, twist: C.purple }[outcome]), { origin: 0.5 });
      st.add([si, sw]); st.setAngle(-14).setScale(3).setAlpha(0);
      L.add(st);
      this.tweens.add({ targets: st, scale: 1, alpha: 1, duration: 220, delay: 500, ease: 'Quad.easeIn', onComplete: () => { sfx('stamp'); this.cameras.main.shake(150, 0.01); } });

      // 數值
      const bonus = quality === 'perfect' ? 5 : 0;
      this.later(900, () => {
        if (outcome === 'perfect') { this.change('incense', 15 + bonus, 640, 600); this.change('heaven', 5, 900, 600); }
        if (outcome === 'twist') { this.change('incense', 18 + bonus, 640, 600); this.change('heaven', -8, 900, 600); }
        if (outcome === 'fail') { this.change('incense', -12, 640, 600); this.change('heaven', -6, 900, 600); }
      });
      L.add(button(this, 640, 640, '繼續', () => {
        this.dim.setAlpha(0);
        if (dev.special === 'young' || left) this.endDay();
        else this.stepReview(outcome);
      }, { w: 240, h: 72 }));
    });
  }

  // ---------------- 7. 售後評論 ----------------
  stepReview(outcome) {
    const dev = this.dev, s = this.s;
    this.clearStage();
    this.heading('售後服務：信徒留下了 Google 評論');
    const L = this.stage;
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1).fillRoundedRect(290, 150, 560, 300, 20);
    g.lineStyle(4, C.ink).strokeRoundedRect(290, 150, 560, 300, 20);
    L.add(g);
    L.add(txt(this, 320, 170, 'G  巷口福德宮', 24, '#1A73E8'));
    const stars = { perfect: 5, twist: 3, fail: 1 }[outcome];
    L.add(txt(this, 320, 214, `${dev.emoji} ${dev.name}`, 26, '#2B2118'));
    L.add(txt(this, 320, 254, '★'.repeat(stars) + '☆'.repeat(5 - stars), 34, '#F4B400'));
    const text = outcome === 'perfect' ? dev.results.perfect.replace(/^⭐+/, '') : '「' + dev.reviews[outcome] + '」';
    L.add(txt(this, 320, 304, text, 24, '#333', { wrap: 500, bold: false }));
    L.add(txt(this, 570, 470, '要怎麼回覆？', 26, '#FFF4E0', { origin: [0.5, 0], stroke: '#2B2118' }));
    const reply = (kind) => {
      s.reviewCount++;
      this.clearStage();
      if (kind === 'sorry') { this.say('土地公回覆：「感謝您的回饋，我們會持續改進 🙏」', 'tdg'); this.change('heaven', 4); }
      if (kind === 'roast') {
        s.roastCount++;
        const lines = ['「願望寫清楚一點好嗎？」', '「一星？你香才插一支欸。」', '「靈不靈你心裡有數。」'];
        this.say('土地公回覆：' + Phaser.Utils.Array.GetRandom(lines), 'tdg');
        this.face('shock'); this.change('heaven', -6); this.change('incense', 3, 640, 160);
      }
      if (kind === 'ignore') { this.say('（土地公已讀不回）', 'tdg'); }
      this.later(1800, () => {
        this.tweens.add({ targets: this.devSprite, x: W + 300, duration: 800, onComplete: () => this.maybeQTE(1, () => this.endDay()) });
      });
    };
    L.add(button(this, 370, 560, '🙏 道歉', () => reply('sorry'), { w: 200, h: 76, flat: true }));
    L.add(button(this, 580, 560, '😤 嗆回去', () => reply('roast'), { w: 200, h: 76, flat: true }));
    L.add(button(this, 790, 560, '👀 已讀不回', () => reply('ignore'), { w: 200, h: 76, flat: true }));
  }

  // ---------------- 8. 一天結束 ----------------
  endDay() {
    const s = this.s;
    if (this.bubble) { this.bubble.destroy(true); this.bubble = null; }
    this.nameTag?.removeAll(true);
    this.devLayer.removeAll(true);
    this.fridgeOn(false);
    this.clearStage();
    if (s.mana <= 0) s.exhaustedDays++;
    if (s.day >= 3) {
      const id = Run.decideEnding();
      this.cameras.main.fadeOut(600, 0, 0, 0);
      this.later(650, () => this.scene.start('Ending', { id }));
      return;
    }
    this.banner('下班！', () => this.startDay());
  }

  // ---------------- 冰箱珍奶（彩蛋） ----------------
  makeFridge() {
    const fx = 990, fy = 370;
    this.fridgeGlow = this.add.rectangle(fx, fy, 90, 140, 0x9fe3ff, 0).setDepth(30).setInteractive({ useHandCursor: true });
    this.fridgeActive = false;
    this.fridgeEv = this.time.addEvent({ delay: 500, loop: true, callback: () => {
      if (!this.fridgeActive) { this.fridgeGlow.setFillStyle(0x9fe3ff, 0); return; }
      this.fridgeGlow.setFillStyle(0x9fe3ff, this.fridgeGlow.fillAlpha > 0 ? 0 : 0.35);
    } });
    this.fridgeGlow.on('pointerdown', () => {
      if (!this.fridgeActive) return;
      this.fridgeActive = false;
      const s = this.s;
      s.teaCount++;
      s.mana = Math.min(s.manaMax, s.mana + 1);
      sfx('pop');
      const tea = this.add.image(fx, fy, 'bubbletea').setScale(0.35).setDepth(800);
      this.tweens.add({ targets: tea, x: 180, y: 420, duration: 500, onComplete: () => tea.destroy() });
      this.face('smile');
      floatText(this, 300, 380, '偷喝前任的珍奶：法力 +1', '#9cff9c', 26);
      this.later(500, () => { floatText(this, 300, 430, '（前任的便條：記你一筆）', '#ffb3b3', 22); this.change('heaven', -3, 300, 480); });
      this.drawHUD();
    });
  }
  fridgeOn(v) { this.fridgeActive = v && Math.random() < 0.6; }

  // ---------------- 突發事件 QTE ----------------
  maybeQTE(slot, next) {
    const s = this.s;
    let kind = null;
    if (slot === 0) {
      if (s.day === 1) kind = 'mazu';
      else kind = Phaser.Utils.Array.GetRandom(['mazu', 'fire', 'inspect', 'mazu']);
    } else if (Math.random() < 0.45) {
      kind = Phaser.Utils.Array.GetRandom(['fire', 'inspect', 'mazu']);
    }
    if (!kind) return next();
    this.canRead = false;
    if (this.bubble) this.bubble.setVisible(false);
    const layer = this.add.container(0, 0).setDepth(850);
    this.qteLayer = layer;
    const done = () => { layer.destroy(true); this.later(400, next); };
    if (kind === 'fire') this.qteFire(done);
    if (kind === 'mazu') this.qteMazu(done);
    if (kind === 'inspect') this.qteInspect(done);
  }

  qteAlert(L, text) {
    const r = this.add.rectangle(W / 2, 110, W, 70, C.red, 0.95);
    const t = txt(this, W / 2, 110, text, 32, '#FFF4E0', { origin: 0.5, stroke: '#2B2118' });
    L.add([r, t]);
    sfx('clang');
    this.tweens.add({ targets: t, scale: 1.06, duration: 200, yoyo: true, repeat: 3 });
  }

  qteFire(done) {
    const L = this.qteLayer;
    this.face('shock');
    this.qteAlert(L, '🔥 突發狀況：香爐著火了！快點火焰撲滅！');
    let hits = 0, finished = false;
    const need = 10;
    const fires = [];
    [[560, 400], [640, 360], [720, 400]].forEach(([x, y]) => {
      const f = this.add.image(x, y, 'fire').setScale(0.4).setInteractive({ useHandCursor: true });
      this.tweens.add({ targets: f, scaleY: 0.46, duration: 160, yoyo: true, repeat: -1 });
      f.on('pointerdown', () => {
        if (finished) return;
        hits++; sfx('pop');
        f.setScale(f.scaleX * 0.88);
        floatText(this, f.x, f.y - 40, '噗！', '#9fe3ff', 26);
        if (hits >= need) end(true);
      });
      fires.push(f); L.add(f);
    });
    const tb = timerBar(this, 5, () => end(false), 150);
    const end = (ok) => {
      if (finished) return; finished = true; tb.destroy();
      fires.forEach(f => this.tweens.add({ targets: f, scale: 0, duration: 200 }));
      if (ok) { sfx('good'); floatText(this, 640, 300, '撲滅成功！', '#9cff9c'); this.change('heaven', 3); this.face('smile'); }
      else { sfx('bad'); floatText(this, 640, 300, '香爐燒焦了……', '#ff6b6b'); this.change('incense', -5); this.face('cry'); }
      this.later(1000, done);
    };
  }

  qteMazu(done) {
    const L = this.qteLayer, s = this.s;
    const msg = Phaser.Utils.Array.GetRandom(MAZU_MSGS);
    sfx('line');
    this.qteAlert(L, '📱 媽祖傳 LINE 來了！');
    const px = 760, py = 170, pw = 420, ph = 480;
    const g = this.add.graphics();
    g.fillStyle(0x111111).fillRoundedRect(px - 12, py - 12, pw + 24, ph + 24, 34);
    g.fillStyle(0xc5d6ea).fillRoundedRect(px, py, pw, ph, 24);
    g.fillStyle(C.line).fillRoundedRect(px, py, pw, 56, { tl: 24, tr: 24, bl: 0, br: 0 });
    L.add(g);
    L.add(txt(this, px + pw / 2, py + 28, '媽祖 👑', 24, '#ffffff', { origin: 0.5 }));
    L.add(this.add.image(px + 44, py + 110, 'mazu').setDisplaySize(64, 64));
    const mt = txt(this, px + 100, py + 90, msg.m, 22, '#111', { wrap: 290, bold: false });
    const bg = this.add.graphics().fillStyle(0xffffff).fillRoundedRect(px + 86, py + 80, mt.width + 28, mt.height + 22, 16);
    L.add([bg, mt]);
    let finished = false;
    const end = (choice) => {
      if (finished) return; finished = true; tb.destroy();
      if (choice === null) { s.mazuIgnored++; sfx('bad'); floatText(this, px + pw / 2, py + 300, '已讀不回……媽祖不開心', '#ff6b6b', 26); this.change('heaven', -6); }
      else if (choice === msg.ok) { sfx('good'); floatText(this, px + pw / 2, py + 300, '媽祖：「乖～」', '#9cff9c', 28); this.change('heaven', 6); }
      else { sfx('bad'); floatText(this, px + pw / 2, py + 300, '媽祖：「？」', '#ffb3b3', 28); this.change('heaven', -2); }
      this.later(1100, done);
    };
    msg.opts.forEach((o, i) => L.add(button(this, px + pw / 2, py + 250 + i * 66, o, () => end(i), { w: 340, h: 56, flat: true, size: 22 })));
    L.add(button(this, px + pw / 2, py + 450, '已讀不回', () => end(null), { w: 200, h: 46, flat: true, size: 20, fill: 0xdddddd }));
    const tb = timerBar(this, 7, () => end(null), 150);
  }

  qteInspect(done) {
    const L = this.qteLayer, s = this.s;
    this.face('shock');
    this.qteAlert(L, '⚠️ 天庭稽查員要來了！把東西拖進抽屜藏好！');
    const drawer = this.add.graphics();
    drawer.fillStyle(0x6b3a1e).fillRoundedRect(520, 520, 300, 130, 14).lineStyle(5, C.ink).strokeRoundedRect(520, 520, 300, 130, 14);
    drawer.fillStyle(C.gold).fillRect(650, 575, 40, 14);
    L.add(drawer);
    L.add(txt(this, 670, 600, '抽屜', 26, '#FFF4E0', { origin: 0.5 }));
    const items = [];
    const mk = (x, y, obj) => {
      obj.setPosition(x, y).setInteractive({ useHandCursor: true, draggable: true });
      this.input.setDraggable(obj);
      obj.on('drag', (p, dx, dy) => { obj.x = dx; obj.y = dy; });
      obj.on('dragend', () => {
        if (obj.x > 520 && obj.x < 820 && obj.y > 500) {
          obj.hidden = true; sfx('pop'); this.tweens.add({ targets: obj, scale: 0, duration: 150 });
          if (items.every(i => i.hidden)) end(true);
        }
      });
      items.push(obj); L.add(obj);
    };
    mk(430, 330, this.add.image(0, 0, 'bubbletea').setScale(0.4));
    mk(640, 300, txt(this, 0, 0, '📱', 80, '#000', { origin: 0.5 }));
    mk(850, 330, txt(this, 0, 0, '📕', 80, '#000', { origin: 0.5 }));
    let finished = false;
    const tb = timerBar(this, 6, () => end(false), 150);
    const end = (ok) => {
      if (finished) return; finished = true; tb.destroy();
      const insp = this.add.image(W + 200, H, 'inspector').setOrigin(0.5, 1).setScale(0.6);
      L.add(insp);
      this.tweens.add({ targets: insp, x: 1000, duration: 500, onComplete: () => {
        if (ok) { sfx('good'); floatText(this, 1000, 260, '稽查員：「嗯，很乾淨。」', '#9cff9c', 26); this.change('heaven', 5); this.face('smile'); }
        else { sfx('bad'); floatText(this, 1000, 260, '稽查員：「上班喝珍奶？記點！」', '#ff6b6b', 26); this.change('heaven', -10); this.face('cry'); }
        this.later(1300, () => this.tweens.add({ targets: insp, x: W + 200, duration: 400, onComplete: done }));
      } });
    };
  }
}
