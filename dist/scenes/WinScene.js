import { COLORS, HEIGHT, HEX, WIDTH, textStyle } from '../config.js';
import { K } from '../manifest.js';
import { sfx } from '../audio.js';
import { addMenuBackground, getHiscore, makeButton, saveHiscore } from '../ui.js';
export class WinScene extends Phaser.Scene {
    constructor() {
        super('WinScene');
    }
    create() {
        addMenuBackground(this);
        this.cameras.main.fadeIn(400, 247, 247, 247);
        const score = this.registry.get('score');
        const record = saveHiscore(score);
        sfx.merge();
        const emblem = this.add.image(WIDTH / 2, 150, K.emblem).setScale(0.32);
        this.tweens.add({ targets: emblem, angle: 360, duration: 9000, repeat: -1 });
        this.add.text(WIDTH / 2, 290, '¡SHIPPED TO PRODUCTION!', textStyle(56, COLORS.green, { stroke: COLORS.ink, strokeThickness: 10 })).setOrigin(0.5);
        this.add.text(WIDTH / 2, 352, 'El Legacy Monolith fue refactorizado. Devin lo hizo de nuevo.', textStyle(24, COLORS.ink, { stroke: '#FFFFFF', strokeThickness: 5 })).setOrigin(0.5);
        this.add.text(WIDTH / 2, 400, `PUNTOS: ${score.toLocaleString('es')}`, textStyle(48, '#FFFFFF', { stroke: COLORS.ink, strokeThickness: 9 })).setOrigin(0.5, 0);
        this.add
            .text(WIDTH / 2, 462, record ? '¡NUEVO RÉCORD!' : `RÉCORD: ${getHiscore().toLocaleString('es')}`, textStyle(28, record ? COLORS.orange : COLORS.blueDark, { stroke: '#FFFFFF', strokeThickness: 6 }))
            .setOrigin(0.5, 0);
        const otter = this.add.sprite(250, HEIGHT - 20, K.otterVictory).setOrigin(0.5, 1).setScale(0.9);
        otter.play(K.otterVictory);
        const stamp = this.add.image(WIDTH - 260, HEIGHT - 120, K.stamp).setScale(3).setAngle(-40).setAlpha(0);
        this.tweens.add({
            targets: stamp,
            scale: 0.36,
            angle: -10,
            alpha: 1,
            duration: 450,
            delay: 500,
            ease: 'Back.Out',
            onComplete: () => this.cameras.main.shake(250, 0.01),
        });
        const emitter = this.add.particles(0, -20, K.sparkle, {
            frame: [2, 3, 4, 5],
            x: { min: 0, max: WIDTH },
            speedY: { min: 100, max: 300 },
            speedX: { min: -80, max: 80 },
            gravityY: 200,
            lifespan: 3500,
            scale: { start: 0.6, end: 0.2 },
            tint: [HEX.blue, HEX.green, HEX.red, HEX.orange, HEX.purple],
            frequency: 90,
            quantity: 2,
        });
        emitter.setDepth(5);
        makeButton(this, WIDTH / 2, 590, 'JUGAR DE NUEVO', () => this.scene.start('TitleScene'), 0.56, 30);
        this.add.image(WIDTH / 2 - 60, HEIGHT - 22, K.devinSymbol).setOrigin(0.5, 1).setScale(0.18);
        this.add.image(WIDTH / 2 + 60, HEIGHT - 22, K.cognitionSymbol).setOrigin(0.5, 1).setScale(0.16);
    }
}
//# sourceMappingURL=WinScene.js.map