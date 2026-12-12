import { COLORS, HEIGHT, WIDTH, textStyle } from '../config.js';
import { K } from '../manifest.js';
import { LEVELS } from '../levels.js';
import { addMenuBackground, bindConfirmKeys, makeButton } from '../ui.js';
export class LevelCompleteScene extends Phaser.Scene {
    constructor() {
        super('LevelCompleteScene');
        this.leaving = false;
    }
    create(data) {
        this.leaving = false;
        addMenuBackground(this);
        this.add.rectangle(WIDTH / 2, HEIGHT / 2, 760, 520, 0xffffff, 0.88).setStrokeStyle(6, 0x0d0d09);
        this.cameras.main.fadeIn(300, 247, 247, 247);
        const level = LEVELS[data.level - 1];
        const stamp = this.add.image(WIDTH / 2, 170, K.stamp).setScale(0.4).setAngle(-8);
        this.tweens.add({ targets: stamp, scale: { from: 1.2, to: 0.4 }, angle: { from: -30, to: -8 }, duration: 380, ease: 'Back.Out' });
        this.add.text(WIDTH / 2, 268, `${level.name.toUpperCase()} COMPLETADO`, textStyle(34, COLORS.blue, { stroke: COLORS.ink, strokeThickness: 7 })).setOrigin(0.5);
        const before = this.registry.get('score');
        const after = before + data.timeBonus;
        this.registry.set('score', after);
        const lines = [
            `Tiempo restante: ${data.timeLeft}s`,
            `Bonus de tiempo: +${data.timeBonus.toLocaleString('es')}`,
        ];
        this.add.text(WIDTH / 2, 330, lines.join('\n'), textStyle(28, COLORS.ink, { align: 'center', lineSpacing: 8 })).setOrigin(0.5, 0);
        const total = this.add.text(WIDTH / 2, 430, `PUNTOS: ${before.toLocaleString('es')}`, textStyle(42, COLORS.greenDark, { stroke: COLORS.ink, strokeThickness: 6 })).setOrigin(0.5, 0);
        this.tweens.addCounter({
            from: before,
            to: after,
            duration: 900,
            delay: 300,
            onUpdate: (tw) => total.setText(`PUNTOS: ${Math.round(tw.getValue() ?? after).toLocaleString('es')}`),
        });
        const otter = this.add.sprite(WIDTH / 2 - 300, 560, K.otterVictory).setOrigin(0.5, 1).setScale(0.5);
        otter.play(K.otterVictory);
        const last = data.level >= LEVELS.length;
        const next = () => {
            if (this.leaving)
                return;
            this.leaving = true;
            this.cameras.main.fadeOut(300, 247, 247, 247);
            this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
                if (last)
                    this.scene.start('WinScene');
                else
                    this.scene.start('GameScene', { level: data.level + 1 });
            });
        };
        makeButton(this, WIDTH / 2 + 60, 556, last ? 'FINAL' : 'SIGUIENTE SPRINT', next, 0.56, last ? 40 : 30);
        this.time.delayedCall(400, () => bindConfirmKeys(this, next));
    }
}
//# sourceMappingURL=LevelCompleteScene.js.map