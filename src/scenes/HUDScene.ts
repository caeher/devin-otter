import { COLORS, HEIGHT, HEX, START_LIVES, WIDTH, textStyle } from '../config.js';
import { K } from '../manifest.js';
import { sfx } from '../audio.js';
import { isTouchDevice, touch } from '../input.js';
import { makeButton } from '../ui.js';

const BAR_W = 220;
const BAR_H = 22;

export class HUDScene extends Phaser.Scene {
  private hearts: Phaser.GameObjects.Image[] = [];
  private scoreText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private timeText!: Phaser.GameObjects.Text;
  private sprintText!: Phaser.GameObjects.Text;
  private focusBar!: Phaser.GameObjects.Graphics;
  private focusLabel!: Phaser.GameObjects.Text;
  private bossBar!: Phaser.GameObjects.Graphics;
  private bossLabel!: Phaser.GameObjects.Text;
  private muteText!: Phaser.GameObjects.Text;
  private pauseLayer!: Phaser.GameObjects.Container;
  private lastLives = START_LIVES;
  private lastCombo = 1;
  private shownScore = 0;

  constructor() {
    super('HUDScene');
  }

  create(): void {
    this.hearts = [];
    for (let i = 0; i < START_LIVES; i++) {
      this.hearts.push(this.add.image(44 + i * 54, 42, K.heartFull).setScale(0.52));
    }
    this.lastLives = this.registry.get('lives') as number;
    this.lastCombo = 1;
    this.shownScore = this.registry.get('score') as number;

    // Focus bar
    this.focusLabel = this.add.text(20, 78, 'FOCUS', textStyle(20, COLORS.ink, { stroke: '#FFFFFF', strokeThickness: 5 }));
    this.focusBar = this.add.graphics();

    this.scoreText = this.add
      .text(WIDTH - 24, 18, '0', textStyle(40, '#FFFFFF', { stroke: COLORS.ink, strokeThickness: 8 }))
      .setOrigin(1, 0);
    this.comboText = this.add
      .text(WIDTH - 24, 68, '', textStyle(28, COLORS.orange, { stroke: COLORS.ink, strokeThickness: 6 }))
      .setOrigin(1, 0);

    this.timeText = this.add
      .text(WIDTH / 2, 14, '90', textStyle(40, '#FFFFFF', { stroke: COLORS.ink, strokeThickness: 8 }))
      .setOrigin(0.5, 0);
    this.sprintText = this.add
      .text(WIDTH / 2, 62, '', textStyle(20, COLORS.blueDark, { stroke: '#FFFFFF', strokeThickness: 5 }))
      .setOrigin(0.5, 0);

    this.bossBar = this.add.graphics();
    this.bossLabel = this.add
      .text(WIDTH / 2, 124, 'LEGACY MONOLITH', textStyle(22, '#FFFFFF', { stroke: COLORS.ink, strokeThickness: 6 }))
      .setOrigin(0.5, 1)
      .setVisible(false);

    this.muteText = this.add
      .text(WIDTH - 24, HEIGHT - 16, '', textStyle(18, COLORS.ink, { stroke: '#FFFFFF', strokeThickness: 4 }))
      .setOrigin(1, 1);

    this.createPauseLayer();
    if (isTouchDevice(this.game)) this.createTouchControls();

    const kb = this.input.keyboard!;
    kb.on('keydown-P', () => this.togglePause());
    kb.on('keydown-ESC', () => this.togglePause());
  }

  private togglePause(): void {
    const game = this.scene.get('GameScene');
    if (!game || !this.scene.isActive('GameScene') && !this.scene.isPaused('GameScene')) return;
    if (this.scene.isPaused('GameScene')) {
      this.scene.resume('GameScene');
      this.pauseLayer.setVisible(false);
    } else {
      this.scene.pause('GameScene');
      touch.reset();
      this.pauseLayer.setVisible(true);
    }
    sfx.click();
  }

  private createPauseLayer(): void {
    const dim = this.add.rectangle(0, 0, WIDTH, HEIGHT, HEX.ink, 0.6).setOrigin(0).setInteractive();
    const title = this.add
      .text(WIDTH / 2, 230, 'PAUSA', textStyle(84, '#FFFFFF', { stroke: COLORS.blue, strokeThickness: 12 }))
      .setOrigin(0.5);
    const hint = this.add
      .text(WIDTH / 2, 310, 'P / Esc para continuar · M silencio', textStyle(24, '#FFFFFF'))
      .setOrigin(0.5);
    const resume = makeButton(this, WIDTH / 2, 410, 'CONTINUAR', () => this.togglePause(), 0.6, 38);
    const menu = makeButton(
      this,
      WIDTH / 2,
      520,
      'MENÚ',
      () => {
        this.scene.stop('GameScene');
        this.scene.start('TitleScene');
      },
      0.5,
      34,
    );
    this.pauseLayer = this.add.container(0, 0, [dim, title, hint, resume, menu]).setDepth(100).setVisible(false);
  }

  private createTouchControls(): void {
    this.input.addPointer(3);
    const mk = (x: number, y: number, label: string, scale: number, onDown: () => void, onUp: () => void) => {
      const img = this.add.image(0, 0, K.btnNormal).setScale(scale).setAlpha(0.85);
      const txt = this.add.text(0, -3, label, textStyle(30, '#FFFFFF', { stroke: COLORS.ink, strokeThickness: 6 })).setOrigin(0.5);
      const c = this.add.container(x, y, [img, txt]).setSize(img.displayWidth, img.displayHeight).setInteractive();
      const down = () => {
        sfx.unlock();
        img.setTexture(K.btnPressed);
        onDown();
      };
      const up = () => {
        img.setTexture(K.btnNormal);
        onUp();
      };
      c.on('pointerdown', down);
      c.on('pointerup', up);
      c.on('pointerout', up);
      return c;
    };
    const y = HEIGHT - 70;
    mk(100, y, '<', 0.34, () => (touch.left = true), () => (touch.left = false));
    mk(270, y, '>', 0.34, () => (touch.right = true), () => (touch.right = false));
    mk(
      WIDTH - 140,
      y - 20,
      'SALTO',
      0.4,
      () => {
        touch.jump = true;
        touch.jumpQueued = true;
      },
      () => (touch.jump = false),
    );
    mk(
      WIDTH - 340,
      y,
      'DEBUG',
      0.34,
      () => {
        touch.attack = true;
        touch.attackQueued = true;
      },
      () => (touch.attack = false),
    );
    const pause = mk(WIDTH / 2 + 190, 40, 'II', 0.16, () => this.togglePause(), () => undefined);
    pause.setDepth(5);
  }

  update(): void {
    const reg = this.registry;
    const lives = reg.get('lives') as number;
    this.hearts.forEach((h, i) => h.setTexture(i < lives ? K.heartFull : K.heartEmpty));
    if (lives < this.lastLives) {
      const h = this.hearts[Math.max(0, lives)];
      if (h) this.tweens.add({ targets: h, scale: 0.8, duration: 120, yoyo: true });
    }
    this.lastLives = lives;

    // score counts up smoothly
    const score = reg.get('score') as number;
    this.shownScore += Math.ceil((score - this.shownScore) * 0.25);
    if (Math.abs(score - this.shownScore) < 2) this.shownScore = score;
    this.scoreText.setText(this.shownScore.toLocaleString('es'));

    const combo = reg.get('combo') as number;
    this.comboText.setText(combo > 1 ? `COMBO x${combo}` : '');
    if (combo > this.lastCombo) {
      this.comboText.setScale(1.4);
      this.tweens.add({ targets: this.comboText, scale: 1, duration: 200, ease: 'Back.Out' });
    }
    this.lastCombo = combo;

    const t = reg.get('time') as number;
    this.timeText.setText(String(Math.ceil(t)));
    this.timeText.setColor(t <= 15 ? COLORS.red : '#FFFFFF');
    this.sprintText.setText(`SPRINT ${reg.get('sprint')}/3`);

    // Focus bar: blue #317CFF → green #00EC7E
    const focus = Phaser.Math.Clamp(reg.get('focus') as number, 0, 100);
    const agent = reg.get('agent') as boolean;
    const blue = Phaser.Display.Color.ValueToColor(HEX.blue);
    const green = Phaser.Display.Color.ValueToColor(HEX.green);
    const c = Phaser.Display.Color.Interpolate.ColorWithColor(blue, green, 100, agent ? 100 : focus);
    const fill = Phaser.Display.Color.GetColor(c.r, c.g, c.b);
    const g = this.focusBar;
    const bx = 102;
    const by = 80;
    g.clear();
    g.fillStyle(HEX.ink, 1).fillRoundedRect(bx - 3, by - 3, BAR_W + 6, BAR_H + 6, 10);
    g.fillStyle(0xffffff, 0.9).fillRoundedRect(bx, by, BAR_W, BAR_H, 8);
    if (focus > 1) g.fillStyle(fill, 1).fillRoundedRect(bx, by, Math.max(16, (BAR_W * focus) / 100), BAR_H, 8);
    this.focusLabel.setText(agent ? 'AGENT' : 'FOCUS');
    this.focusLabel.setColor(agent ? COLORS.greenDark : COLORS.ink);
    if (agent) this.focusLabel.setScale(1 + Math.sin(this.time.now / 90) * 0.06);
    else this.focusLabel.setScale(1);

    // Boss HP bar
    const bossActive = reg.get('bossActive') as boolean;
    this.bossBar.clear();
    this.bossLabel.setVisible(!!bossActive);
    if (bossActive) {
      const hp = reg.get('bossHp') as number;
      const max = (reg.get('bossMax') as number) || 1;
      const w = 520;
      const x = WIDTH / 2 - w / 2;
      const y = 130;
      this.bossBar.fillStyle(HEX.ink, 1).fillRoundedRect(x - 4, y - 4, w + 8, 30, 12);
      this.bossBar.fillStyle(0x3a3a3a, 1).fillRoundedRect(x, y, w, 22, 9);
      if (hp > 0) this.bossBar.fillStyle(HEX.red, 1).fillRoundedRect(x, y, (w * hp) / max, 22, 9);
    }

    this.muteText.setText(sfx.muted ? 'SONIDO: OFF (M)' : '');
  }
}
