import { COLORS, FONT, GRAVITY, HEIGHT, WIDTH } from './config.js';
import { sfx } from './audio.js';
import { BootScene } from './scenes/BootScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { GameScene } from './scenes/GameScene.js';
import { HUDScene } from './scenes/HUDScene.js';
import { LevelCompleteScene } from './scenes/LevelCompleteScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';
import { WinScene } from './scenes/WinScene.js';
const config = {
    type: Phaser.AUTO,
    parent: 'game',
    width: WIDTH,
    height: HEIGHT,
    backgroundColor: COLORS.bg,
    pixelArt: false,
    antialias: true,
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
        default: 'arcade',
        arcade: { gravity: { x: 0, y: GRAVITY }, debug: new URLSearchParams(location.search).has('debug') },
    },
    input: { activePointers: 4 },
    fps: { target: 60 },
    scene: [BootScene, TitleScene, GameScene, HUDScene, LevelCompleteScene, GameOverScene, WinScene],
};
// Global: M toggles mute in every scene; any gesture unlocks WebAudio.
window.addEventListener('keydown', (e) => {
    sfx.unlock();
    if (e.code === 'KeyM' && !e.repeat)
        sfx.toggleMute();
});
window.addEventListener('pointerdown', () => sfx.unlock());
async function start() {
    try {
        await Promise.race([document.fonts.load(`40px ${FONT}`), new Promise((r) => setTimeout(r, 2000))]);
    }
    catch {
        /* font fallback is fine */
    }
    const game = new Phaser.Game(config);
    window.__game = game;
}
void start();
//# sourceMappingURL=main.js.map