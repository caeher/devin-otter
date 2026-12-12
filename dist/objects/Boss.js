import { BOSS_HP, HEX } from '../config.js';
import { K } from '../manifest.js';
import { sfx } from '../audio.js';
/** Frames of boss_monolith_sheet: 0 idle, 1 charge, 2 slam, 3 hurt. */
const FRAME = { idle: 0, charge: 1, slam: 2 };
/**
 * Legacy Monolith: alternates idle → charge (0.8 s warning) → slam (ground shockwave), drops bugs.
 * Has no gravity: it walks on the arena floor at a fixed y.
 */
export class Boss extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, floorY, minX, maxX, hooks) {
        super(scene, x, floorY, K.boss, 0);
        this.minX = minX;
        this.maxX = maxX;
        this.hooks = hooks;
        this.hp = BOSS_HP;
        this.phase = 'dormant';
        this.stateUntil = 0;
        this.hurtUntil = 0;
        this.hitCooldownUntil = 0;
        this.slamCount = 0;
        scene.add.existing(this);
        scene.physics.add.existing(this);
        // Opaque pixels of each 320×320 cell: x 22–296, y 8–316 → feet at y=316.
        this.setOrigin(0.5, 316 / 320).setScale(0.9).setDepth(9);
        this.body.setAllowGravity(false).setImmovable(true);
        this.body.setSize(170, 250).setOffset(75, 66);
    }
    get alive() {
        return this.phase !== 'dead';
    }
    wake(time) {
        this.phase = 'idle';
        this.stateUntil = time + 1200;
    }
    /** Returns true if the hit counted. */
    hit(time, fromX) {
        if (!this.alive || this.phase === 'dormant' || time < this.hitCooldownUntil)
            return false;
        this.hp--;
        this.hitCooldownUntil = time + 380;
        this.hurtUntil = time + 260;
        sfx.bossHit();
        this.setTintFill(0xffffff);
        this.scene.time.delayedCall(70, () => this.alive && this.clearTint());
        // small knock back away from the hit
        const dir = Math.sign(this.x - fromX) || 1;
        this.x = Phaser.Math.Clamp(this.x + dir * 18, this.minX, this.maxX);
        if (this.hp <= 0)
            this.die();
        return true;
    }
    die() {
        this.phase = 'dead';
        this.body.enable = false;
        this.setVelocity(0, 0);
        this.setFrame(3);
        this.hooks.onDefeated(this);
    }
    enter(phase, time) {
        this.phase = phase;
        const rage = BOSS_HP - this.hp; // gets faster as it takes damage
        switch (phase) {
            case 'idle':
                this.stateUntil = time + Math.max(700, 1500 - rage * 80);
                this.clearTint();
                break;
            case 'charge':
                this.stateUntil = time + 800; // spec: 0.8 s warning
                this.setVelocityX(0);
                sfx.charge();
                break;
            case 'slam':
                this.stateUntil = time + 600;
                this.setVelocityX(0);
                this.clearTint();
                this.slamCount++;
                sfx.slam();
                this.hooks.onSlam(this, this.slamCount);
                break;
            default:
                break;
        }
    }
    tick(time) {
        if (this.phase === 'dormant' || this.phase === 'dead')
            return;
        if (time >= this.stateUntil) {
            if (this.phase === 'idle')
                this.enter('charge', time);
            else if (this.phase === 'charge')
                this.enter('slam', time);
            else
                this.enter('idle', time);
        }
        const px = this.hooks.getPlayerX();
        this.setFlipX(px > this.x); // art faces LEFT
        if (this.phase === 'idle') {
            const dist = px - this.x;
            const speed = 55 + (BOSS_HP - this.hp) * 6;
            if (Math.abs(dist) > 260)
                this.setVelocityX(Math.sign(dist) * speed);
            else
                this.setVelocityX(0);
        }
        if (this.phase === 'charge') {
            // warning: shake + red flash
            this.setTint(Math.floor(time / 90) % 2 ? HEX.red : 0xffffff);
        }
        if (this.x < this.minX || this.x > this.maxX) {
            this.x = Phaser.Math.Clamp(this.x, this.minX, this.maxX);
            this.setVelocityX(0);
        }
        const base = time < this.hurtUntil ? 3 : FRAME[this.phase];
        if (Number(this.frame.name) !== base)
            this.setFrame(base);
        // subtle breathing / charge jitter
        this.setScale(0.9, 0.9 + (this.phase === 'idle' ? Math.sin(time / 260) * 0.008 : 0));
        if (this.phase === 'charge')
            this.x += Math.sin(time / 20) * 1.5;
    }
}
//# sourceMappingURL=Boss.js.map