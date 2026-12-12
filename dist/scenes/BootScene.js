import { COLORS, FONT, HEIGHT, HEX, WIDTH, textStyle } from '../config.js';
import { keyFromPath } from '../manifest.js';
/**
 * Loads manifest.json first, then queues every asset it lists: spritesheets with their
 * frameWidth/frameHeight and plain images otherwise. Animations are created from the
 * manifest's fps / loop values (anim key == texture key).
 */
export class BootScene extends Phaser.Scene {
    constructor() {
        super('BootScene');
    }
    preload() {
        const g = this.add.graphics();
        const title = this.add.text(WIDTH / 2, HEIGHT / 2 - 70, 'DEVIN OTTER: SHIP IT!', textStyle(44, COLORS.ink)).setOrigin(0.5);
        const pct = this.add.text(WIDTH / 2, HEIGHT / 2 + 60, 'Cargando… 0%', textStyle(24, COLORS.blueDark)).setOrigin(0.5);
        const barW = 640;
        const draw = (p) => {
            g.clear();
            g.fillStyle(HEX.ink, 1).fillRoundedRect(WIDTH / 2 - barW / 2 - 6, HEIGHT / 2 - 6, barW + 12, 40, 20);
            g.fillStyle(0xffffff, 1).fillRoundedRect(WIDTH / 2 - barW / 2, HEIGHT / 2, barW, 28, 14);
            const c = Phaser.Display.Color.Interpolate.ColorWithColor(Phaser.Display.Color.ValueToColor(HEX.blue), Phaser.Display.Color.ValueToColor(HEX.green), 100, p * 100);
            if (p > 0.02)
                g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1).fillRoundedRect(WIDTH / 2 - barW / 2, HEIGHT / 2, barW * p, 28, 14);
            pct.setText(`Cargando… ${Math.round(p * 100)}%`);
        };
        draw(0);
        this.load.on(Phaser.Loader.Events.PROGRESS, draw);
        void title;
        this.load.json('manifest', 'manifest.json');
        this.load.once('filecomplete-json-manifest', (_key, _type, data) => {
            // Spritesheets own the short key (otter_run_sheet.png → otter_run); a still image that would
            // collide with one (item_coffee.png vs item_coffee_sheet.png) gets a `_still` suffix.
            const sheetKeys = new Set(data.files.filter((f) => f.spritesheet).map((f) => keyFromPath(f.path)));
            for (const f of data.files) {
                let key = keyFromPath(f.path);
                if (!f.spritesheet && sheetKeys.has(key))
                    key = `${key}_still`;
                if (f.spritesheet) {
                    this.load.spritesheet(key, f.path, {
                        frameWidth: f.spritesheet.frameWidth,
                        frameHeight: f.spritesheet.frameHeight,
                        endFrame: f.spritesheet.frames - 1,
                    });
                }
                else if (/\.png$/i.test(f.path)) {
                    this.load.image(key, f.path);
                }
            }
        });
    }
    create() {
        const manifest = this.cache.json.get('manifest');
        for (const f of manifest.files) {
            const s = f.spritesheet;
            if (!s)
                continue;
            const key = keyFromPath(f.path);
            if (this.anims.exists(key))
                continue;
            this.anims.create({
                key,
                frames: this.anims.generateFrameNumbers(key, { start: 0, end: s.frames - 1 }),
                frameRate: s.fps,
                repeat: s.loop ? -1 : 0,
            });
        }
        // Make sure the HUD font is ready before any text is drawn with it.
        const go = () => this.scene.start('TitleScene');
        if (document.fonts?.load) {
            Promise.race([
                document.fonts.load(`40px ${FONT}`),
                new Promise((r) => setTimeout(r, 2500)),
            ]).then(go, go);
        }
        else
            go();
    }
}
//# sourceMappingURL=BootScene.js.map