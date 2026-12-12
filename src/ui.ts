import { COLORS, HISCORE_KEY, textStyle } from './config.js';
import { K } from './manifest.js';
import { sfx } from './audio.js';

export interface Button extends Phaser.GameObjects.Container {
  setEnabled(enabled: boolean): Button;
}

/** Image button using ui_button_{normal,pressed,disabled} with Titan One text on top. */
export function makeButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  scale = 0.6,
  fontSize = 40,
): Button {
  const img = scene.add.image(0, 0, K.btnNormal).setScale(scale);
  const txt = scene.add
    .text(0, -4 * scale, label, textStyle(fontSize, '#FFFFFF', { stroke: COLORS.ink, strokeThickness: 6 }))
    .setOrigin(0.5);
  const c = scene.add.container(x, y, [img, txt]) as Button;
  c.setSize(img.displayWidth, img.displayHeight);
  let enabled = true;
  c.setInteractive({ useHandCursor: true });
  c.on('pointerover', () => enabled && c.setScale(1.05));
  c.on('pointerout', () => {
    c.setScale(1);
    if (enabled) img.setTexture(K.btnNormal);
  });
  c.on('pointerdown', () => {
    if (!enabled) return;
    sfx.unlock();
    img.setTexture(K.btnPressed);
    txt.setY(2 * scale);
  });
  c.on('pointerup', () => {
    if (!enabled) return;
    img.setTexture(K.btnNormal);
    txt.setY(-4 * scale);
    sfx.click();
    onClick();
  });
  c.setEnabled = (e: boolean) => {
    enabled = e;
    img.setTexture(e ? K.btnNormal : K.btnDisabled);
    txt.setAlpha(e ? 1 : 0.6);
    return c;
  };
  return c;
}

/** Bind keyboard ENTER/SPACE to trigger a callback once (for menu screens). */
export function bindConfirmKeys(scene: Phaser.Scene, cb: () => void): void {
  const kb = scene.input.keyboard;
  if (!kb) return;
  const fire = () => {
    sfx.unlock();
    sfx.click();
    cb();
  };
  kb.once('keydown-ENTER', fire);
  kb.once('keydown-SPACE', fire);
}

export function getHiscore(): number {
  return Number(localStorage.getItem(HISCORE_KEY) ?? 0) || 0;
}

/** Saves the score if it beats the record. Returns true on a new record. */
export function saveHiscore(score: number): boolean {
  if (score > getHiscore()) {
    localStorage.setItem(HISCORE_KEY, String(score));
    return true;
  }
  return false;
}

/** Cover-fit background (bg_sky_grid) for menu screens. */
export function addMenuBackground(scene: Phaser.Scene): void {
  const sky = scene.add.image(640, 360, K.sky);
  sky.setScale(Math.max(1280 / sky.width, 720 / sky.height));
  // bg_mid_office: opaque content spans y 348–748 of 1024 → anchor the floor line at the bottom.
  scene.add.image(640, 720, K.office).setOrigin(0.5, 748 / 1024).setScale(0.85).setAlpha(0.95);
}
