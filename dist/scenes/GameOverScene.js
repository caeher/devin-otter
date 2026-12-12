import { COLORS, HEIGHT, WIDTH, textStyle } from '../config.js';
import { K } from '../manifest.js';
import { bindConfirmKeys, getHiscore, makeButton, saveHiscore } from '../ui.js';
export class GameOverScene extends Phaser.Scene {
    constructor() {
        super('GameOverScene');
        this.leaving = false;
    }
    create(data) {
        this.leaving = false;
        this.cameras.main.setBackgroundColor(COLORS.ink);
        this.cameras.main.fadeIn(400, 13, 13, 9);
        const score = this.registry.get('score');
        const record = saveHiscore(score);
        this.add.text(WIDTH / 2, 130, 'BUILD FAILED', textStyle(92, COLORS.red, { stroke: '#FFFFFF', strokeThickness: 10 })).setOrigin(0.5);
        this.add.text(WIDTH / 2, 215, `Te quedaste sin vidas en el Sprint ${data.level}/3`, textStyle(28, '#FFFFFF')).setOrigin(0.5);
        const otter = this.add.sprite(WIDTH / 2, 420, K.otterHurt).setOrigin(0.5, 1).setScale(0.7);
        otter.play({ key: K.otterHurt, repeat: -1, repeatDelay: 500 });
        this.add.text(WIDTH / 2, 440, `PUNTOS: ${score.toLocaleString('es')}`, textStyle(40, COLORS.green)).setOrigin(0.5, 0);
        this.add
            .text(WIDTH / 2, 494, record ? '¡NUEVO RÉCORD!' : `RÉCORD: ${getHiscore().toLocaleString('es')}`, textStyle(26, record ? COLORS.orange : '#BBBBBB'))
            .setOrigin(0.5, 0);
        const go = (scene, payload) => {
            if (this.leaving)
                return;
            this.leaving = true;
            this.scene.start(scene, payload);
        };
        const retry = () => {
            this.registry.set('score', this.registry.get('sprintStartScore') ?? 0);
            go('GameScene', { level: data.level });
        };
        makeButton(this, WIDTH / 2 - 170, 610, 'REINTENTAR', retry, 0.5, 32);
        makeButton(this, WIDTH / 2 + 170, 610, 'MENÚ', () => go('TitleScene'), 0.5, 32);
        this.time.delayedCall(500, () => bindConfirmKeys(this, retry));
        void HEIGHT;
    }
}
//# sourceMappingURL=GameOverScene.js.map