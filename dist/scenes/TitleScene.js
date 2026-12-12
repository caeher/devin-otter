import { COLORS, HEIGHT, PLAYER, WIDTH, textStyle } from '../config.js';
import { K } from '../manifest.js';
import { sfx } from '../audio.js';
import { addMenuBackground, bindConfirmKeys, getHiscore, makeButton } from '../ui.js';
export class TitleScene extends Phaser.Scene {
    constructor() {
        super('TitleScene');
        this.starting = false;
    }
    create() {
        this.starting = false;
        addMenuBackground(this);
        this.cameras.main.fadeIn(400, 247, 247, 247);
        const logo = this.add.image(WIDTH / 2, 170, K.titleLogo).setScale(0.48);
        this.tweens.add({ targets: logo, y: 186, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        this.tweens.add({ targets: logo, angle: { from: -1.5, to: 1.5 }, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        // ground strip + otter idle
        this.add.tileSprite(0, HEIGHT - 72, WIDTH, 72, K.ground).setOrigin(0).setTileScale(72 / 256);
        const otter = this.add.sprite(330, HEIGHT - 72, K.otterIdle).setOrigin(0.5, 1).setScale(PLAYER.scale * 1.6);
        otter.play(K.otterIdle);
        const bug = this.add.sprite(1010, HEIGHT - 72, K.bug).setOrigin(0.5, 188 / 192).setScale(0.6);
        bug.play(K.bug);
        const token = this.add.sprite(1010, HEIGHT - 260, K.token).setScale(0.6);
        token.play(K.token);
        this.tweens.add({ targets: token, y: HEIGHT - 280, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        makeButton(this, WIDTH / 2, 400, 'JUGAR', () => this.startGame(), 0.62, 46);
        this.add
            .text(WIDTH / 2, 488, '← → / A D mover · Espacio / ↑ / W saltar (doble) · X / J debug · P pausa · M silencio', textStyle(20, COLORS.ink, { stroke: '#FFFFFF', strokeThickness: 5 }))
            .setOrigin(0.5);
        const hi = getHiscore();
        if (hi > 0) {
            this.add
                .text(WIDTH / 2, 526, `RÉCORD: ${hi.toLocaleString('es')}`, textStyle(26, COLORS.blueDark, { stroke: '#FFFFFF', strokeThickness: 6 }))
                .setOrigin(0.5);
        }
        // brand credits
        this.add.image(24, 24, K.devinLogo).setOrigin(0, 0).setScale(0.14).setAlpha(0.85);
        this.add.image(WIDTH - 24, 22, K.cognitionSymbol).setOrigin(1, 0).setScale(0.14).setAlpha(0.85);
        bindConfirmKeys(this, () => this.startGame());
        this.input.keyboard?.on('keydown', () => sfx.unlock());
    }
    startGame() {
        if (this.starting)
            return;
        this.starting = true;
        this.registry.set('score', 0);
        this.cameras.main.fadeOut(300, 247, 247, 247);
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('GameScene', { level: 1 }));
    }
}
//# sourceMappingURL=TitleScene.js.map