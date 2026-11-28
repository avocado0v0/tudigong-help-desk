import Phaser from 'phaser';
import { W, H } from './ui.js';
import { Save } from './state.js';
import Boot from './scenes/Boot.js';
import Title from './scenes/Title.js';
import Intro from './scenes/Intro.js';
import Shift from './scenes/Shift.js';
import Ending from './scenes/Ending.js';
import Codex from './scenes/Codex.js';
import Dream from './minigames/Dream.js';
import Cloud from './minigames/Cloud.js';
import Cat from './minigames/Cat.js';
import Packet from './minigames/Packet.js';
import Wheel from './minigames/Wheel.js';

Save.load();

async function start() {
  // 等中文字型載入，避免 Phaser 先用預設字體畫字
  try {
    await Promise.race([
      Promise.all([document.fonts.load('900 30px "Noto Sans TC"'), document.fonts.load('500 30px "Noto Sans TC"')]),
      new Promise(r => setTimeout(r, 2500))
    ]);
  } catch (e) { /* 沒網路就用系統字體 */ }
  document.getElementById('loading')?.remove();
  window.__game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: W, height: H,
    backgroundColor: '#2B2118',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'arcade', arcade: { debug: false } },
    scene: [Boot, Title, Intro, Shift, Ending, Codex, Dream, Cloud, Cat, Packet, Wheel]
  });
}
start();
