import Phaser from 'phaser';

export const W = 1280, H = 720;
export const FONT = '"Noto Sans TC", "Microsoft JhengHei", "PingFang TC", sans-serif';
export const C = {
  red: 0xD7263D, gold: 0xF4B400, ink: 0x2B2118, paper: 0xFFF4E0,
  line: 0x06C755, blue: 0x1A73E8, purple: 0x7B2CBF
};
export const HEX = (n) => '#' + n.toString(16).padStart(6, '0');

export function txt(scene, x, y, s, size = 26, color = '#2B2118', opts = {}) {
  const t = scene.add.text(x, y, s, {
    fontFamily: FONT, fontSize: size + 'px', color, fontStyle: opts.bold === false ? '500' : '900',
    align: opts.align || 'left', lineSpacing: opts.lineSpacing ?? 8,
    wordWrap: opts.wrap ? { width: opts.wrap, useAdvancedWrap: true } : undefined,
    stroke: opts.stroke, strokeThickness: opts.stroke ? (opts.strokeW || 6) : 0
  });
  if (opts.origin !== undefined) t.setOrigin(...[].concat(opts.origin));
  return t;
}

// 米色對話框（籤詩紙風）
export function panel(scene, x, y, w, h, fill = C.paper, alpha = 0.97, radius = 18) {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.25).fillRoundedRect(x + 6, y + 8, w, h, radius);
  g.fillStyle(fill, alpha).fillRoundedRect(x, y, w, h, radius);
  g.lineStyle(5, C.ink, 1).strokeRoundedRect(x, y, w, h, radius);
  return g;
}

// 金色匾額按鈕
export function button(scene, x, y, label, onClick, o = {}) {
  const w = o.w || 300, h = o.h || 84;
  const ct = scene.add.container(x, y);
  let bg;
  if (o.flat) {
    bg = scene.add.graphics();
    const fill = o.fill ?? C.paper;
    bg.fillStyle(fill, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 14);
    bg.lineStyle(4, C.ink, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 14);
  } else {
    bg = scene.add.image(0, 0, 'plaque').setDisplaySize(w, h);
  }
  const t = txt(scene, 0, 0, label, o.size || 28, o.color || (o.flat ? '#2B2118' : '#6b1414'),
    { origin: 0.5, align: 'center', wrap: w - 30 });
  ct.add([bg, t]);
  ct.setSize(w, h).setInteractive({ useHandCursor: true });
  ct.label = t;
  ct.enabledFlag = true;
  ct.on('pointerover', () => ct.enabledFlag && scene.tweens.add({ targets: ct, scale: 1.06, duration: 90 }));
  ct.on('pointerout', () => scene.tweens.add({ targets: ct, scale: 1, duration: 90 }));
  ct.on('pointerdown', () => {
    if (!ct.enabledFlag) { sfx('bad'); return; }
    sfx('click');
    scene.tweens.add({ targets: ct, scale: 0.92, duration: 60, yoyo: true, onComplete: () => onClick && onClick() });
  });
  ct.setEnabled = (v) => { ct.enabledFlag = v; ct.setAlpha(v ? 1 : 0.45); return ct; };
  return ct;
}

// 漂浮文字
export function floatText(scene, x, y, s, color = '#F4B400', size = 34) {
  const t = txt(scene, x, y, s, size, color, { origin: 0.5, stroke: '#2B2118', strokeW: 7 }).setDepth(1000);
  scene.tweens.add({ targets: t, y: y - 80, alpha: 0, duration: 1300, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
  return t;
}

// 漫畫集中線大字
export function bigShout(scene, s, color = '#D7263D') {
  const g = scene.add.graphics().setDepth(900);
  g.fillStyle(0xffffff, 0.85);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2, a2 = a + 0.05;
    g.fillTriangle(W / 2, H / 2, W / 2 + Math.cos(a) * 900, H / 2 + Math.sin(a) * 900, W / 2 + Math.cos(a2) * 900, H / 2 + Math.sin(a2) * 900);
  }
  const t = txt(scene, W / 2, H / 2, s, 96, color, { origin: 0.5, stroke: '#2B2118', strokeW: 12 }).setDepth(901).setScale(0.2);
  scene.tweens.add({ targets: t, scale: 1, duration: 300, ease: 'Back.easeOut' });
  scene.cameras.main.shake(250, 0.012);
  scene.time.delayedCall(1000, () => {
    scene.tweens.add({ targets: [g, t], alpha: 0, duration: 250, onComplete: () => { g.destroy(); t.destroy(); } });
  });
}

// 信徒立繪：有圖用圖（public/assets/chars/d01.png…），沒圖就畫 Q 版替身
export function devoteeSprite(scene, dev, x, y, height = 420) {
  const ct = scene.add.container(x, y);
  const key = 'dev_' + dev.id;
  if (scene.textures.exists(key)) {
    const img = scene.add.image(0, 0, key).setOrigin(0.5, 1);
    img.setScale(height / img.height);
    ct.add(img);
    ct.mouthSet = () => {};
  } else {
    const s = height / 420;
    const g = scene.add.graphics();
    const col = dev.color || 0x888888;
    if (dev.special === 'cat') {
      const e = txt(scene, 0, -150 * s, '🐈', 220 * s, '#000', { origin: 0.5 });
      ct.add(e);
      ct.mouthSet = () => {};
    } else {
      // 身體
      g.fillStyle(col, 1).fillRoundedRect(-95 * s, -205 * s, 190 * s, 190 * s, 50 * s);
      g.lineStyle(7 * s, C.ink).strokeRoundedRect(-95 * s, -205 * s, 190 * s, 190 * s, 50 * s);
      // 腳
      g.fillStyle(C.ink).fillEllipse(-45 * s, -12 * s, 60 * s, 26 * s).fillEllipse(45 * s, -12 * s, 60 * s, 26 * s);
      // 頭
      const skin = dev.special === 'ghost' ? 0xdff1ff : 0xffe2c4;
      g.fillStyle(skin, 1).fillCircle(0, -300 * s, 118 * s);
      g.lineStyle(7 * s, C.ink).strokeCircle(0, -300 * s, 118 * s);
      // 眼睛 + 腮紅
      g.fillStyle(C.ink).fillCircle(-40 * s, -305 * s, 13 * s).fillCircle(40 * s, -305 * s, 13 * s);
      g.fillStyle(0xffffff).fillCircle(-36 * s, -310 * s, 5 * s).fillCircle(44 * s, -310 * s, 5 * s);
      g.fillStyle(0xff8f9a, 0.6).fillEllipse(-70 * s, -268 * s, 36 * s, 18 * s).fillEllipse(70 * s, -268 * s, 36 * s, 18 * s);
      ct.add(g);
      const mouth = scene.add.graphics();
      ct.add(mouth);
      ct.mouthSet = (mood = 'neutral') => {
        mouth.clear().lineStyle(7 * s, C.ink);
        if (mood === 'happy') { mouth.beginPath(); mouth.arc(0, -270 * s, 26 * s, 0.15, Math.PI - 0.15); mouth.strokePath(); }
        else if (mood === 'sad') { mouth.beginPath(); mouth.arc(0, -235 * s, 24 * s, Math.PI + 0.3, -0.3); mouth.strokePath(); }
        else mouth.lineBetween(-18 * s, -258 * s, 18 * s, -258 * s);
      };
      ct.mouthSet('neutral');
      const badge = txt(scene, 0, -115 * s, dev.emoji, 92 * s, '#000', { origin: 0.5 });
      ct.add(badge);
      if (dev.special === 'ghost') ct.setAlpha(0.8);
    }
  }
  ct.dev = dev;
  return ct;
}

// 表情泡泡
export function emote(scene, target, s) {
  const t = txt(scene, target.x + 90, target.y - (target.emoteY || 430), s, 64, '#000', { origin: 0.5 }).setDepth(500);
  t.setScale(0);
  scene.tweens.add({ targets: t, scale: 1, duration: 250, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: t, y: t.y - 30, alpha: 0, delay: 1100, duration: 500, onComplete: () => t.destroy() });
}

// ---------- 音效：直接用 WebAudio 合成，不用音檔 ----------
let actx = null;
export function sfx(kind) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const now = actx.currentTime;
    const tone = (freq, dur, type = 'square', vol = 0.06, delay = 0, slide = 0) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, now + delay);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), now + delay + dur);
      g.gain.setValueAtTime(vol, now + delay);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      o.connect(g).connect(actx.destination); o.start(now + delay); o.stop(now + delay + dur + 0.02);
    };
    switch (kind) {
      case 'click': tone(660, 0.06, 'square', 0.04); break;
      case 'good': tone(523, 0.1, 'triangle', 0.08); tone(784, 0.18, 'triangle', 0.08, 0.1); break;
      case 'bad': tone(220, 0.25, 'sawtooth', 0.05, 0, -120); break;
      case 'stamp': tone(90, 0.18, 'square', 0.12, 0, -40); tone(1200, 0.05, 'square', 0.03, 0.02); break;
      case 'clang': tone(1318, 0.5, 'triangle', 0.07); tone(1760, 0.4, 'sine', 0.05, 0.02); break;
      case 'pop': tone(400, 0.08, 'sine', 0.08, 0, 500); break;
      case 'magic': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.06, i * 0.07)); break;
      case 'line': tone(988, 0.08, 'sine', 0.07); tone(1318, 0.12, 'sine', 0.07, 0.09); break;
      case 'whoosh': tone(300, 0.3, 'sawtooth', 0.03, 0, 600); break;
      case 'drop': tone(700, 0.12, 'square', 0.05, 0, -500); tone(500, 0.1, 'square', 0.05, 0.13, -300); break;
    }
  } catch (e) { /* 沒聲音也沒關係 */ }
}

// 計時條
export function timerBar(scene, seconds, onEnd, y = 22) {
  const g = scene.add.graphics().setDepth(800);
  const t0 = scene.time.now;
  const label = txt(scene, W / 2, y + 2, '', 22, '#FFF4E0', { origin: [0.5, 0], stroke: '#2B2118', strokeW: 5 }).setDepth(801);
  let done = false;
  const ev = scene.time.addEvent({
    delay: 50, loop: true, callback: () => {
      const left = Math.max(0, seconds - (scene.time.now - t0) / 1000);
      g.clear();
      g.fillStyle(C.ink, 0.8).fillRoundedRect(W / 2 - 300, y, 600, 30, 14);
      g.fillStyle(left < 4 ? C.red : C.gold, 1).fillRoundedRect(W / 2 - 296, y + 4, 592 * (left / seconds), 22, 11);
      label.setText(left.toFixed(1) + ' 秒');
      if (left <= 0 && !done) { done = true; ev.remove(); onEnd && onEnd(); }
    }
  });
  return { stop: () => { done = true; ev.remove(); }, destroy: () => { ev.remove(); g.destroy(); label.destroy(); } };
}
