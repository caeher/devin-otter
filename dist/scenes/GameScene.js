import { AGENT_MODE_MS, AGENT_SPEED_MULT, COFFEE_FOCUS, COLORS, HEIGHT, HEX, MAX_COMBO, PLAYER, ROWS, SCORE, SPRINT_SECONDS, START_LIVES, TILE, TIME_BONUS_PER_SEC, WIDTH, textStyle, } from '../config.js';
import { K } from '../manifest.js';
import { LEVELS } from '../levels.js';
import { sfx } from '../audio.js';
import { isTouchDevice, touch } from '../input.js';
import { Boss } from '../objects/Boss.js';
const GROUND_TOP_ROW = 8;
const PLATFORM_SCALE = 0.6;
/** tile_platform.png opaque rows: y 32–94 of 128 → the walkable surface is 32 px below the image top. */
const PLATFORM_SURFACE = 32;
export class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
        this.worldW = 0;
        this.movers = [];
        this.bossStarted = false;
        // player state
        this.facing = 1;
        this.jumpQueued = false;
        this.attackQueued = false;
        this.jumpsUsed = 0;
        this.lastGroundedAt = -Infinity;
        this.jumpBufferedAt = -Infinity;
        this.takeoffAt = -Infinity;
        this.jumpCut = false;
        this.attacking = false;
        this.attackHits = new Set();
        this.hurtUntil = 0;
        this.invulnUntil = 0;
        this.agentUntil = 0;
        this.respawn = new Phaser.Math.Vector2();
        this.done = false;
        this.dead = false;
        this.timeLeft = SPRINT_SECONDS;
    }
    init(data) {
        this.level = LEVELS[(data.level ?? 1) - 1];
        this.worldW = this.level.grid[0].length * TILE;
        this.movers = [];
        this.player = undefined; // scene instances are reused between sprints
        this.facing = 1;
        this.jumpQueued = this.attackQueued = false;
        this.jumpsUsed = 0;
        this.attacking = false;
        this.hurtUntil = this.invulnUntil = this.agentUntil = 0;
        this.done = this.dead = false;
        this.bossStarted = false;
        this.boss = undefined;
        this.gate = undefined;
        this.timeLeft = SPRINT_SECONDS;
        touch.reset();
        const reg = this.registry;
        reg.set('sprint', this.level.index);
        reg.set('levelName', this.level.name);
        reg.set('lives', START_LIVES);
        reg.set('combo', 1);
        reg.set('focus', 0);
        reg.set('agent', false);
        reg.set('time', SPRINT_SECONDS);
        reg.set('bossActive', false);
        reg.set('bossHp', 0);
        reg.set('sprintStartScore', reg.get('score') ?? 0);
        if (reg.get('score') === undefined)
            reg.set('score', 0);
    }
    create() {
        this.physics.world.setBounds(0, -400, this.worldW, HEIGHT + 800);
        this.physics.world.setBoundsCollision(true, true, false, false);
        this.createBackground();
        this.groundGroup = this.physics.add.staticGroup();
        this.platformGroup = this.physics.add.staticGroup();
        this.moverGroup = this.physics.add.group({ allowGravity: false, immovable: true });
        this.bugs = this.physics.add.group();
        this.conflicts = this.physics.add.group({ allowGravity: false });
        this.items = this.physics.add.group({ allowGravity: false });
        this.checkpoints = this.physics.add.staticGroup();
        this.shockwaves = this.physics.add.group({ allowGravity: false });
        if (!this.anims.exists('shockwave')) {
            // ground shockwave: first frames of fx_squash_poof looped (tinted orange)
            this.anims.create({ key: 'shockwave', frames: this.anims.generateFrameNumbers(K.poof, { start: 0, end: 3 }), frameRate: 16, repeat: -1 });
        }
        this.buildTiles();
        this.level.movers.forEach((m) => this.createMover(m));
        this.spawnEntities();
        const touchUi = isTouchDevice(this.game);
        for (const h of this.level.hints) {
            const text = touchUi
                ? h.text.replace('← → / A D para moverte · ESPACIO para saltar', '< > para moverte · SALTO para saltar').replace(/\bX\b/g, 'DEBUG')
                : h.text;
            this.add
                .text(h.col * TILE, h.row * TILE, text, textStyle(24, COLORS.blueDark, { stroke: '#FFFFFF', strokeThickness: 6 }))
                .setOrigin(0.5)
                .setDepth(4);
        }
        this.createPlayer();
        this.createColliders();
        this.createInput();
        const cam = this.cameras.main;
        cam.setBounds(0, 0, this.worldW, HEIGHT);
        cam.startFollow(this.player, true, 0.12, 0.12, 0, 0);
        cam.setDeadzone(160, 200);
        cam.setBackgroundColor(COLORS.bg);
        cam.fadeIn(350, 247, 247, 247);
        this.showBanner();
        if (!this.scene.isActive('HUDScene'))
            this.scene.launch('HUDScene');
        this.scene.bringToTop('HUDScene');
        this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.syncMovers, this);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.syncMovers, this);
        });
    }
    /* ───────────────────────────── World building ───────────────────────────── */
    createBackground() {
        // Far parallax (scrollFactor 0.1): scale the sky so it covers the whole scroll range.
        const skyTex = this.textures.get(K.sky).getSourceImage();
        const needW = WIDTH + 0.1 * (this.worldW - WIDTH) + 8;
        const skyScale = Math.max(needW / skyTex.width, HEIGHT / skyTex.height);
        this.add.image(0, HEIGHT + 30, K.sky).setOrigin(0, 1).setScale(skyScale).setScrollFactor(0.1, 0).setDepth(0);
        // Mid parallax (scrollFactor 0.4): horizontal TileSprite; office floor line (y=748 of 1024) on the ground.
        const k = 0.6;
        const officeH = 1024 * k;
        const groundY = GROUND_TOP_ROW * TILE;
        const w = WIDTH + 0.4 * (this.worldW - WIDTH) + 64;
        this.add
            .tileSprite(0, groundY - 748 * k + 6, w, officeH, K.office)
            .setOrigin(0, 0)
            .setTileScale(k)
            .setScrollFactor(0.4, 0)
            .setTint(0xdfe8f7)
            .setAlpha(0.72)
            .setDepth(1);
    }
    cell(c, r) {
        if (r < 0 || r >= ROWS || c < 0)
            return '.';
        return this.level.grid[r][c] ?? '.';
    }
    isSolidAt(worldX, worldY) {
        const ch = this.cell(Math.floor(worldX / TILE), Math.floor(worldY / TILE));
        return ch === '#' || ch === '=';
    }
    buildTiles() {
        const cols = this.level.grid[0].length;
        for (let r = 0; r < ROWS; r++) {
            let c = 0;
            while (c < cols) {
                const ch = this.cell(c, r);
                if (ch !== '#' && ch !== '=') {
                    c++;
                    continue;
                }
                let end = c;
                while (end + 1 < cols && this.cell(end + 1, r) === ch)
                    end++;
                const len = end - c + 1;
                if (ch === '#')
                    this.addGroundRun(c, r, len);
                else
                    this.addPlatformRun(c, r, len);
                c = end + 1;
            }
        }
    }
    addGroundRun(c, r, len) {
        const x = c * TILE;
        const y = r * TILE;
        const isTop = this.cell(c, r - 1) !== '#';
        const ts = this.add.tileSprite(x, y, len * TILE, TILE, K.ground).setOrigin(0, 0).setTileScale(TILE / 256).setDepth(5);
        if (!isTop)
            ts.setTint(0xb8c4dc);
        const z = this.add.zone(x + (len * TILE) / 2, y + TILE / 2, len * TILE, TILE);
        this.groundGroup.add(z);
        if (isTop) {
            // ink outline on the top edge for readability
            this.add.rectangle(x, y, len * TILE, 4, HEX.ink).setOrigin(0, 0).setDepth(5).setAlpha(0.8);
        }
    }
    makePlatformVisual(x, surfaceY, width) {
        const texW = width / PLATFORM_SCALE;
        const y = surfaceY - PLATFORM_SURFACE * PLATFORM_SCALE;
        if (this.game.renderer.type === Phaser.WEBGL) {
            return this.add
                .nineslice(x, y, K.platform, undefined, texW, 128, 56, 56, 0, 0)
                .setOrigin(0, 0)
                .setScale(PLATFORM_SCALE)
                .setDepth(6);
        }
        return this.add.image(x, y, K.platform).setOrigin(0, 0).setDisplaySize(width, 128 * PLATFORM_SCALE).setDepth(6);
    }
    oneWay(body) {
        body.checkCollision.down = false;
        body.checkCollision.left = false;
        body.checkCollision.right = false;
    }
    addPlatformRun(c, r, len) {
        const x = c * TILE;
        const y = r * TILE;
        this.makePlatformVisual(x, y, len * TILE);
        const z = this.add.zone(x + (len * TILE) / 2, y + 10, len * TILE - 8, 20);
        this.platformGroup.add(z);
        this.oneWay(z.body);
    }
    createMover(def) {
        const w = def.len * TILE;
        const a = new Phaser.Math.Vector2(def.col * TILE + w / 2, def.row * TILE + 10);
        const b = new Phaser.Math.Vector2(a.x + (def.dx ?? 0) * TILE, a.y + (def.dy ?? 0) * TILE);
        const zone = this.add.zone(a.x, a.y, w - 8, 20);
        this.moverGroup.add(zone);
        const body = zone.body;
        body.setAllowGravity(false).setImmovable(true);
        body.friction.set(1, 1);
        this.oneWay(body);
        const visual = this.makePlatformVisual(def.col * TILE, def.row * TILE, w);
        const speed = a.distance(b) / def.period;
        this.movers.push({ zone, body, visual, def, a, b, speed, dir: 1 });
    }
    updateMovers() {
        for (const m of this.movers) {
            const target = m.dir > 0 ? m.b : m.a;
            const pos = new Phaser.Math.Vector2(m.zone.x, m.zone.y);
            if (pos.distance(target) < 4) {
                m.dir *= -1;
            }
            const t2 = m.dir > 0 ? m.b : m.a;
            const v = t2.clone().subtract(pos).normalize().scale(m.speed);
            m.body.setVelocity(v.x, v.y);
        }
    }
    syncMovers() {
        for (const m of this.movers) {
            const w = m.def.len * TILE;
            m.visual.setPosition(m.zone.x - w / 2, m.zone.y - 10 - PLATFORM_SURFACE * PLATFORM_SCALE);
        }
        if (this.aura?.visible)
            this.aura.setPosition(this.player.x, this.player.y - 62);
    }
    spawnEntities() {
        const g = this.level.grid;
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < g[r].length; c++) {
                const ch = g[r][c];
                const cx = c * TILE + TILE / 2;
                const cy = r * TILE + TILE / 2;
                const bottom = (r + 1) * TILE;
                switch (ch) {
                    case 'P':
                        this.respawn.set(cx, bottom);
                        break;
                    case 'B':
                        this.spawnBug(cx, bottom);
                        break;
                    case 'C':
                        this.spawnConflict(cx, cy);
                        break;
                    case 't':
                        this.spawnItem(K.test, cx, cy);
                        break;
                    case 'o':
                        this.spawnItem(K.token, cx, cy);
                        break;
                    case 'c':
                        this.spawnItem(K.coffee, cx, cy);
                        break;
                    case 'K': {
                        // laptop: opaque y 50–188 of 192
                        const cp = this.checkpoints.create(cx, bottom, K.checkpoint);
                        cp.setOrigin(0.5, 188 / 192).setScale(0.5).setDepth(7);
                        cp.refreshBody();
                        break;
                    }
                    case 'G':
                        this.spawnGate(cx, bottom);
                        break;
                    default:
                        break;
                }
            }
        }
    }
    spawnBug(x, bottom, fromSky = false) {
        const bug = this.bugs.create(x, bottom, K.bug);
        // enemy_bug opaque: x 8–182, y 70–188 of 192 → feet at 188
        bug.setOrigin(0.5, 188 / 192).setScale(0.5).setDepth(9);
        bug.play(K.bug);
        const body = bug.body;
        body.setSize(120, 84).setOffset(36, 104);
        bug.setData('dir', -1);
        bug.setData('speed', Phaser.Math.Between(70, 95));
        if (fromSky) {
            bug.setY(-60);
            bug.setData('dir', Math.random() < 0.5 ? -1 : 1);
        }
        return bug;
    }
    spawnConflict(x, y) {
        const cf = this.conflicts.create(x, y, K.conflict);
        cf.setScale(0.45).setDepth(9);
        cf.play({ key: K.conflict, startFrame: Phaser.Math.Between(0, 3) });
        cf.body.setCircle(55, 41, 40);
        cf.setData('baseX', x).setData('baseY', y).setData('phase', Math.random() * Math.PI * 2);
    }
    spawnItem(key, x, y) {
        const it = this.items.create(x, y, key);
        it.setScale(key === K.coffee ? 0.5 : 0.45).setDepth(8);
        it.play({ key, startFrame: Phaser.Math.Between(0, 7) });
        it.body.setCircle(42, 22, 22);
        it.setData('kind', key);
        this.tweens.add({ targets: it, y: y - 8, duration: 700 + Math.random() * 300, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    spawnGate(x, bottom, drop = false) {
        const gate = this.physics.add.sprite(x, bottom, K.gate);
        // opaque y 20–252 of 256
        gate.setOrigin(0.5, 252 / 256).setScale(0.75).setDepth(7);
        gate.body.setAllowGravity(false).setImmovable(true).setSize(120, 200).setOffset(68, 50);
        this.gate = gate;
        this.tweens.add({ targets: gate, scaleX: 0.78, scaleY: 0.73, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        if (drop) {
            gate.y = -200;
            this.tweens.add({ targets: gate, y: bottom, duration: 900, ease: 'Bounce.Out' });
        }
        if (this.player)
            this.physics.add.overlap(this.player, gate, () => this.completeSprint());
    }
    /* ───────────────────────────── Player ───────────────────────────── */
    createPlayer() {
        const p = this.physics.add.sprite(this.respawn.x, this.respawn.y, K.otterIdle, 0);
        p.setOrigin(0.5, 1).setScale(PLAYER.scale).setDepth(10);
        // Hitbox on the torso only (cell is 256×256; opaque body ≈ x 34–220, y 16–252, tail on the left).
        p.body.setSize(88, 150).setOffset(84, 102);
        p.setCollideWorldBounds(true);
        p.body.setMaxVelocity(1000, 1400);
        p.play(K.otterIdle);
        this.player = p;
        this.aura = this.add.sprite(p.x, p.y, K.aura).setScale(1.7).setBlendMode(Phaser.BlendModes.ADD).setDepth(11).setVisible(false);
        p.on(Phaser.Animations.Events.ANIMATION_COMPLETE_KEY + K.otterAttack, () => {
            this.attacking = false;
        });
    }
    createColliders() {
        const solids = [this.groundGroup, this.platformGroup, this.moverGroup];
        solids.forEach((s) => this.physics.add.collider(this.player, s));
        this.physics.add.collider(this.bugs, this.groundGroup);
        this.physics.add.collider(this.bugs, this.platformGroup);
        this.physics.add.overlap(this.player, this.bugs, (_p, b) => this.onBugTouch(b));
        this.physics.add.overlap(this.player, this.conflicts, (_p, c) => this.onConflictTouch(c));
        this.physics.add.overlap(this.player, this.items, (_p, i) => this.collect(i));
        this.physics.add.overlap(this.player, this.checkpoints, (_p, c) => this.activateCheckpoint(c));
        this.physics.add.overlap(this.player, this.shockwaves, (_p, s) => this.damage(s.x));
        if (this.gate)
            this.physics.add.overlap(this.player, this.gate, () => this.completeSprint());
    }
    createInput() {
        const kb = this.input.keyboard;
        const k = (code) => kb.addKey(code);
        const C = Phaser.Input.Keyboard.KeyCodes;
        this.keys = {
            left: [k(C.LEFT), k(C.A)],
            right: [k(C.RIGHT), k(C.D)],
            jump: [k(C.SPACE), k(C.UP), k(C.W)],
        };
        kb.addCapture([C.SPACE, C.UP, C.DOWN, C.LEFT, C.RIGHT]);
        // Queue presses from DOM events: Key.JustDown misses taps released within the same frame.
        const jumpCodes = new Set([C.SPACE, C.UP, C.W]);
        const attackCodes = new Set([C.X, C.J]);
        kb.on('keydown', (e) => {
            if (e.repeat)
                return;
            if (jumpCodes.has(e.keyCode))
                this.jumpQueued = true;
            if (attackCodes.has(e.keyCode))
                this.attackQueued = true;
        });
    }
    anyDown(list) {
        return list.some((key) => key.isDown);
    }
    get agent() {
        return this.time.now < this.agentUntil;
    }
    updatePlayer(time, dt) {
        const p = this.player;
        const body = p.body;
        const onGround = body.blocked.down || body.touching.down;
        const left = this.anyDown(this.keys.left) || touch.left;
        const right = this.anyDown(this.keys.right) || touch.right;
        const jumpHeld = this.anyDown(this.keys.jump) || touch.jump;
        const jumpPressed = this.jumpQueued || touch.jumpQueued;
        const attackPressed = this.attackQueued || touch.attackQueued;
        this.jumpQueued = this.attackQueued = false;
        touch.jumpQueued = touch.attackQueued = false;
        const locked = time < this.hurtUntil;
        const mult = this.agent ? AGENT_SPEED_MULT : 1;
        // horizontal movement with acceleration
        const dir = locked ? 0 : (right ? 1 : 0) - (left ? 1 : 0);
        if (!locked) {
            const target = dir * PLAYER.speed * mult;
            const accel = (onGround ? PLAYER.accel : PLAYER.airAccel) * mult * (dt / 1000);
            const vx = body.velocity.x;
            body.setVelocityX(vx < target ? Math.min(vx + accel, target) : Math.max(vx - accel, target));
            if (dir !== 0)
                this.facing = dir;
        }
        p.setFlipX(this.facing < 0);
        // jumping: coyote time + jump buffer + double jump
        if (onGround) {
            this.lastGroundedAt = time;
            if (body.velocity.y >= 0)
                this.jumpsUsed = 0;
        }
        if (jumpPressed && !locked)
            this.jumpBufferedAt = time;
        if (!locked && time - this.jumpBufferedAt <= PLAYER.bufferMs) {
            const canGroundJump = this.jumpsUsed === 0 && (onGround || time - this.lastGroundedAt <= PLAYER.coyoteMs);
            if (canGroundJump) {
                body.setVelocityY(-PLAYER.jumpVelocity);
                this.jumpsUsed = 1;
                this.afterJump(time);
                sfx.jump();
            }
            else if (!onGround && this.jumpsUsed < 2) {
                body.setVelocityY(-PLAYER.doubleJumpVelocity);
                this.jumpsUsed = 2;
                this.afterJump(time);
                this.puff(p.x, p.y, 0.35);
                sfx.doubleJump();
            }
        }
        // variable jump height
        if (!jumpHeld && !this.jumpCut && body.velocity.y < -320 && this.jumpsUsed > 0) {
            body.setVelocityY(-320);
            this.jumpCut = true;
        }
        // attack
        if (attackPressed && !this.attacking && !locked) {
            this.attacking = true;
            this.attackHits.clear();
            p.play(K.otterAttack);
            sfx.attack();
        }
        if (this.attacking) {
            const f = Number(p.anims.currentFrame?.textureFrame ?? 0);
            if (f === 1 || f === 2)
                this.checkAttackHits();
        }
        // animation
        if (locked) {
            if (p.anims.currentAnim?.key !== K.otterHurt)
                p.play(K.otterHurt);
        }
        else if (!this.attacking) {
            if (onGround) {
                if (Math.abs(body.velocity.x) > 30)
                    p.play(K.otterRun, true);
                else
                    p.play(K.otterIdle, true);
                p.anims.timeScale = this.agent ? 1.5 : 1;
            }
            else {
                // otter_jump frames: 0 take-off, 1 rising, 2 falling
                const f = time - this.takeoffAt < 110 ? 0 : body.velocity.y < 0 ? 1 : 2;
                if (p.anims.isPlaying)
                    p.anims.stop();
                if (p.texture.key !== K.otterJump || Number(p.frame.name) !== f)
                    p.setTexture(K.otterJump, f);
            }
        }
        // invulnerability flicker
        if (time < this.invulnUntil && !this.agent)
            p.setAlpha(Math.floor(time / 70) % 2 ? 0.35 : 1);
        else
            p.setAlpha(1);
        // fell into a pit
        if (p.y > HEIGHT + 120)
            this.fellInPit();
    }
    afterJump(time) {
        this.jumpBufferedAt = -Infinity;
        this.lastGroundedAt = -Infinity;
        this.takeoffAt = time;
        this.jumpCut = false;
    }
    attackRect() {
        const p = this.player;
        const w = 96;
        const x = this.facing > 0 ? p.x + 6 : p.x - 6 - w;
        return new Phaser.Geom.Rectangle(x, p.y - 112, w, 100);
    }
    checkAttackHits() {
        const r = this.attackRect();
        const hits = (obj) => {
            const b = obj.body;
            return b && b.enable && Phaser.Geom.Intersects.RectangleToRectangle(r, new Phaser.Geom.Rectangle(b.x, b.y, b.width, b.height));
        };
        for (const bug of this.bugs.getChildren()) {
            if (!this.attackHits.has(bug) && hits(bug)) {
                this.attackHits.add(bug);
                this.killEnemy(bug, SCORE.bug);
            }
        }
        for (const cf of this.conflicts.getChildren()) {
            if (!this.attackHits.has(cf) && hits(cf)) {
                this.attackHits.add(cf);
                this.killEnemy(cf, SCORE.conflict);
            }
        }
        if (this.boss && this.boss.alive && !this.attackHits.has(this.boss) && hits(this.boss)) {
            this.attackHits.add(this.boss);
            if (this.boss.hit(this.time.now, this.player.x)) {
                this.registry.set('bossHp', this.boss.hp);
                this.addScore(100, this.boss.x, this.boss.y - 260, false);
                this.cameras.main.shake(90, 0.004);
                this.puff(this.boss.x - (this.boss.x - this.player.x) * 0.4, this.player.y - 60, 0.6, HEX.green);
            }
        }
    }
    /* ───────────────────────────── Interactions ───────────────────────────── */
    onBugTouch(bug) {
        if (this.done || this.dead || !bug.active)
            return;
        const pb = this.player.body;
        const bb = bug.body;
        if (this.agent) {
            this.killEnemy(bug, SCORE.bug);
            return;
        }
        const stomp = pb.velocity.y > 40 && pb.bottom - bb.top < 26;
        if (stomp) {
            this.killEnemy(bug, SCORE.bug);
            pb.setVelocityY(-PLAYER.stompBounce);
            this.jumpsUsed = 1;
            this.jumpCut = true;
            this.takeoffAt = this.time.now;
            sfx.stomp();
            return;
        }
        this.damage(bug.x);
    }
    onConflictTouch(cf) {
        if (this.agent || !cf.active)
            return; // invincible in Agent Mode
        this.damage(cf.x);
    }
    killEnemy(enemy, points) {
        if (!enemy.active)
            return;
        const combo = this.registry.get('combo');
        this.addScore(points * combo, enemy.x, enemy.y - 50, true);
        this.registry.set('combo', Math.min(MAX_COMBO, combo + 1));
        this.poof(enemy.x, enemy.getCenter().y ?? enemy.y);
        sfx.stomp();
        enemy.destroy();
    }
    collect(item) {
        if (!item.active)
            return;
        const kind = item.getData('kind');
        this.sparkle(item.x, item.y);
        if (kind === K.test) {
            this.addScore(SCORE.test, item.x, item.y - 30, false);
            sfx.pickup();
        }
        else if (kind === K.token) {
            this.addScore(SCORE.token, item.x, item.y - 30, false);
            sfx.token();
        }
        else if (kind === K.coffee) {
            sfx.coffee();
            this.floatText(item.x, item.y - 30, '+FOCUS', COLORS.blue);
            if (!this.agent) {
                const focus = Math.min(100, this.registry.get('focus') + COFFEE_FOCUS);
                this.registry.set('focus', focus);
                if (focus >= 100)
                    this.startAgentMode();
            }
        }
        this.tweens.killTweensOf(item);
        item.destroy();
    }
    startAgentMode() {
        this.agentUntil = this.time.now + AGENT_MODE_MS;
        this.registry.set('agent', true);
        this.aura.setVisible(true).play(K.aura);
        this.player.setTint(0xd8ffec);
        sfx.agent();
        this.floatText(this.player.x, this.player.y - 160, 'AGENT MODE!', COLORS.green, 40);
        this.cameras.main.flash(200, 0, 236, 126);
    }
    updateAgentMode(time) {
        if (!this.registry.get('agent'))
            return;
        const left = this.agentUntil - time;
        if (left <= 0) {
            this.registry.set('agent', false);
            this.registry.set('focus', 0);
            this.aura.setVisible(false).stop();
            this.player.clearTint();
        }
        else {
            this.registry.set('focus', (left / AGENT_MODE_MS) * 100);
        }
    }
    activateCheckpoint(cp) {
        if (cp.getData('on'))
            return;
        cp.setData('on', true);
        this.respawn.set(cp.x, cp.y - 4);
        this.sparkle(cp.x, cp.y - 50, 1.4);
        sfx.checkpoint();
        this.tweens.add({ targets: cp, scaleX: 0.6, scaleY: 0.42, duration: 120, yoyo: true, ease: 'Quad.Out' });
        this.floatText(cp.x, cp.y - 110, 'CHECKPOINT!', COLORS.greenDark, 30);
    }
    damage(fromX, force = false) {
        const now = this.time.now;
        if (this.done || this.dead)
            return;
        if (!force && (now < this.invulnUntil || this.agent))
            return;
        const lives = this.registry.get('lives') - 1;
        this.registry.set('lives', lives);
        this.registry.set('combo', 1);
        sfx.hurt();
        this.cameras.main.shake(160, 0.008);
        this.attacking = false;
        this.hurtUntil = now + PLAYER.hurtLockMs;
        this.invulnUntil = now + PLAYER.invulnMs;
        const kx = Math.sign(this.player.x - fromX) || -this.facing;
        this.player.setVelocity(kx * 280, -380);
        this.player.play(K.otterHurt);
        if (lives <= 0)
            this.gameOver();
    }
    fellInPit() {
        if (this.dead || this.done)
            return;
        const lives = this.registry.get('lives') - 1;
        this.registry.set('lives', lives);
        this.registry.set('combo', 1);
        sfx.hurt();
        if (lives <= 0) {
            this.gameOver();
            return;
        }
        this.respawnPlayer();
    }
    respawnPlayer() {
        const p = this.player;
        p.setPosition(this.respawn.x, this.respawn.y - 2);
        p.setVelocity(0, 0);
        this.invulnUntil = this.time.now + 1500;
        this.hurtUntil = 0;
        this.cameras.main.flash(250, 247, 247, 247);
        this.sparkle(p.x, p.y - 60, 1.2);
    }
    gameOver() {
        if (this.dead)
            return;
        this.dead = true;
        this.physics.pause();
        this.player.setTint(0x888888);
        sfx.gameOver();
        this.cameras.main.fadeOut(900, 13, 13, 9);
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
            this.scene.stop('HUDScene');
            this.scene.start('GameOverScene', { level: this.level.index });
        });
    }
    completeSprint() {
        if (this.done || this.dead)
            return;
        this.done = true;
        const p = this.player;
        const body = p.body;
        body.setVelocityX(0);
        body.setAccelerationX(0);
        this.attacking = false;
        this.agentUntil = 0;
        this.updateAgentMode(this.time.now);
        p.clearTint().setAlpha(1).setFlipX(false);
        p.play(K.otterVictory);
        p.anims.timeScale = 1;
        sfx.merge();
        // Clear remaining hazards so nothing interrupts the celebration.
        this.conflicts.getChildren().slice().forEach((c) => this.poof(c.x, c.y));
        this.conflicts.clear(true, true);
        this.shockwaves.clear(true, true);
        const timeBonus = Math.ceil(this.timeLeft) * TIME_BONUS_PER_SEC;
        // MERGED ♥ stamp: scale 3 → 1 + rotation + camera shake
        const stamp = this.add.image(WIDTH / 2, HEIGHT / 2 - 40, K.stamp).setScrollFactor(0).setDepth(100).setScale(3).setAngle(-40).setAlpha(0);
        this.tweens.add({
            targets: stamp,
            scale: 0.7,
            angle: -8,
            alpha: 1,
            duration: 420,
            ease: 'Back.Out',
            delay: 350,
            onComplete: () => {
                this.cameras.main.shake(260, 0.012);
                this.confetti();
            },
        });
        this.time.delayedCall(3200, () => {
            this.cameras.main.fadeOut(400, 247, 247, 247);
            this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
                this.scene.stop('HUDScene');
                this.scene.start('LevelCompleteScene', { level: this.level.index, timeBonus, timeLeft: Math.ceil(this.timeLeft) });
            });
        });
    }
    confetti() {
        const emitter = this.add.particles(0, -20, K.sparkle, {
            frame: [2, 3, 4, 5],
            x: { min: 0, max: WIDTH },
            speedY: { min: 120, max: 380 },
            speedX: { min: -120, max: 120 },
            gravityY: 260,
            lifespan: 2600,
            scale: { start: 0.7, end: 0.25 },
            rotate: { min: 0, max: 360 },
            tint: [0xffffff, HEX.green, HEX.blue, 0xffe066],
            quantity: 6,
            frequency: 40,
            emitting: true,
        });
        emitter.setScrollFactor(0).setDepth(99);
        this.time.delayedCall(1200, () => emitter.stop());
    }
    /* ───────────────────────────── Boss (Sprint 3) ───────────────────────────── */
    maybeStartBoss() {
        const arenaCol = this.level.arenaCol;
        if (arenaCol === undefined || this.bossStarted)
            return;
        const arenaX = arenaCol * TILE;
        if (this.player.x < arenaX + TILE * 2.5)
            return;
        this.bossStarted = true;
        // lock the arena
        const wall = this.add.zone(arenaX - 20, HEIGHT / 2, 40, HEIGHT * 2);
        this.physics.add.existing(wall, true);
        this.physics.add.collider(this.player, wall);
        const cam = this.cameras.main;
        cam.stopFollow();
        cam.pan(Math.min(arenaX + WIDTH / 2, this.worldW - WIDTH / 2), HEIGHT / 2, 700, 'Sine.easeInOut');
        cam.once(Phaser.Cameras.Scene2D.Events.PAN_COMPLETE, () => {
            cam.setBounds(arenaX, 0, this.worldW - arenaX, HEIGHT);
            cam.startFollow(this.player, true, 0.12, 0.12);
        });
        const floorY = GROUND_TOP_ROW * TILE;
        const boss = new Boss(this, this.worldW - 230, floorY, arenaX + 160, this.worldW - 140, {
            getPlayerX: () => this.player.x,
            onSlam: (b, count) => this.bossSlam(b, count),
            onDefeated: (b) => this.bossDefeated(b),
        });
        this.boss = boss;
        boss.setAlpha(0);
        boss.y = floorY - 500;
        this.tweens.add({
            targets: boss,
            y: floorY,
            alpha: 1,
            duration: 700,
            ease: 'Quad.In',
            onComplete: () => {
                sfx.slam();
                cam.shake(350, 0.015);
                this.puff(boss.x - 90, floorY, 0.9);
                this.puff(boss.x + 90, floorY, 0.9);
                boss.wake(this.time.now + 600);
            },
        });
        this.physics.add.overlap(this.player, boss, () => boss.alive && boss.phase !== 'dormant' && this.damage(boss.x));
        this.registry.set('bossActive', true);
        this.registry.set('bossHp', boss.hp);
        this.registry.set('bossMax', boss.hp);
        this.floatText(arenaX + WIDTH / 2, 170, 'LEGACY MONOLITH', COLORS.red, 56, true);
    }
    bossSlam(boss, count) {
        const floorY = GROUND_TOP_ROW * TILE;
        this.cameras.main.shake(250, 0.012);
        const dirs = count % 3 === 0 ? [-1, 1] : [Math.sign(this.player.x - boss.x) || -1];
        for (const d of dirs) {
            const sw = this.shockwaves.create(boss.x + d * 110, floorY + 6, K.poof);
            sw.setOrigin(0.5, 0.8).setScale(1, 0.8).setFlipX(d < 0).setTint(HEX.orange).setDepth(9);
            sw.play('shockwave');
            const b = sw.body;
            b.setSize(80, 56).setOffset(24, 46);
            b.setVelocityX(d * (430 + (10 - boss.hp) * 12));
            sw.setData('trail', 0);
        }
        this.puff(boss.x, floorY, 1);
        // drop bugs every other slam
        if (count % 2 === 0 && this.bugs.countActive() < 3) {
            const arenaX = (this.level.arenaCol ?? 0) * TILE;
            const n = boss.hp <= 5 ? 2 : 1;
            for (let i = 0; i < n; i++) {
                const x = Phaser.Math.Between(arenaX + 120, this.worldW - 300);
                this.spawnBug(x, floorY, true);
            }
        }
    }
    bossDefeated(boss) {
        this.registry.set('bossActive', false);
        this.addScore(SCORE.boss, boss.x, boss.y - 300, false);
        this.shockwaves.clear(true, true);
        this.bugs.getChildren().slice().forEach((b) => this.killEnemy(b, SCORE.bug));
        for (let i = 0; i < 8; i++) {
            this.time.delayedCall(i * 140, () => {
                this.poof(boss.x + Phaser.Math.Between(-110, 110), boss.y - Phaser.Math.Between(20, 260), 1.2);
                sfx.stomp();
                this.cameras.main.shake(100, 0.01);
            });
        }
        this.tweens.add({
            targets: boss,
            alpha: 0,
            scaleY: 0.2,
            duration: 1200,
            delay: 500,
            onComplete: () => {
                boss.destroy();
                const floorY = GROUND_TOP_ROW * TILE;
                const gx = Phaser.Math.Clamp(boss.x, (this.level.arenaCol ?? 0) * TILE + 300, this.worldW - 160);
                this.spawnGate(gx, floorY, true);
                this.floatText(gx, floorY - 260, '¡MERGE GATE ABIERTO!', COLORS.greenDark, 34);
            },
        });
    }
    updateShockwaves() {
        for (const sw of this.shockwaves.getChildren()) {
            if (sw.x < -100 || sw.x > this.worldW + 100 || (this.level.arenaCol && sw.x < this.level.arenaCol * TILE - 60)) {
                sw.destroy();
                continue;
            }
            const t = sw.getData('trail') + 1;
            sw.setData('trail', t);
            if (t % 6 === 0)
                this.puff(sw.x, sw.y - 6, 0.45, HEX.red);
        }
    }
    /* ───────────────────────────── Enemies AI ───────────────────────────── */
    updateBugs() {
        for (const bug of this.bugs.getChildren()) {
            const body = bug.body;
            if (bug.y > HEIGHT + 200) {
                bug.destroy();
                continue;
            }
            let dir = bug.getData('dir');
            if (body.blocked.down) {
                if ((dir < 0 && body.blocked.left) || (dir > 0 && body.blocked.right))
                    dir *= -1;
                // edge detection using the tile grid
                const aheadX = dir > 0 ? body.right + 4 : body.left - 4;
                if (!this.isSolidAt(aheadX, body.bottom + 6))
                    dir *= -1;
                // stay off other solid blocks at body height
                if (this.cell(Math.floor(aheadX / TILE), Math.floor((body.bottom - 10) / TILE)) === '#')
                    dir *= -1;
                body.setVelocityX(dir * bug.getData('speed'));
            }
            bug.setData('dir', dir);
            bug.setFlipX(dir > 0); // art faces LEFT
        }
    }
    updateConflicts(time) {
        for (const cf of this.conflicts.getChildren()) {
            const ph = cf.getData('phase');
            const bx = cf.getData('baseX');
            const by = cf.getData('baseY');
            cf.setPosition(bx + Math.sin(time / 1300 + ph) * 40, by + Math.sin(time / 420 + ph) * 46);
            cf.setFlipX(this.player.x < cf.x);
        }
    }
    /* ───────────────────────────── FX & helpers ───────────────────────────── */
    poof(x, y, scale = 0.8, tint) {
        const s = this.add.sprite(x, y, K.poof).setScale(scale).setDepth(12);
        if (tint !== undefined)
            s.setTint(tint);
        s.play(K.poof);
        s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => s.destroy());
    }
    puff(x, y, scale = 0.5, tint) {
        this.poof(x, y - 10, scale, tint);
    }
    sparkle(x, y, scale = 0.9) {
        const s = this.add.sprite(x, y, K.sparkle).setScale(scale).setDepth(12);
        s.play(K.sparkle);
        s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => s.destroy());
    }
    addScore(points, x, y, showCombo) {
        this.registry.set('score', this.registry.get('score') + points);
        const combo = this.registry.get('combo');
        this.floatText(x, y, showCombo && combo > 1 ? `+${points} x${combo}` : `+${points}`, COLORS.ink, 28);
    }
    floatText(x, y, msg, color, size = 28, fixed = false) {
        const t = this.add
            .text(x, y, msg, textStyle(size, color, { stroke: '#FFFFFF', strokeThickness: 6 }))
            .setOrigin(0.5)
            .setDepth(50);
        if (fixed)
            t.setScrollFactor(0).setPosition(WIDTH / 2, y);
        this.tweens.add({
            targets: t,
            y: t.y - (fixed ? 20 : 60),
            alpha: { from: 1, to: 0 },
            duration: fixed ? 2200 : 900,
            ease: fixed ? 'Quad.In' : 'Quad.Out',
            onComplete: () => t.destroy(),
        });
    }
    showBanner() {
        const title = this.add
            .text(WIDTH / 2, HEIGHT / 2 - 70, this.level.name.toUpperCase(), textStyle(56, COLORS.blue, { stroke: COLORS.ink, strokeThickness: 10 }))
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(60);
        const sub = this.add
            .text(WIDTH / 2, HEIGHT / 2, this.level.subtitle, textStyle(30, '#FFFFFF', { stroke: COLORS.ink, strokeThickness: 7 }))
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(60);
        [title, sub].forEach((o, i) => {
            o.setScale(0.6).setAlpha(0);
            this.tweens.add({ targets: o, scale: 1, alpha: 1, duration: 400, delay: 150 + i * 120, ease: 'Back.Out' });
            this.tweens.add({ targets: o, alpha: 0, y: o.y - 30, duration: 500, delay: 2300 + i * 80, onComplete: () => o.destroy() });
        });
    }
    /* ───────────────────────────── Main loop ───────────────────────────── */
    update(_time, delta) {
        if (this.dead)
            return;
        // Use the scene clock everywhere (timers, invulnerability, Agent Mode all compare against it).
        const time = this.time.now;
        const dt = Math.min(delta, 50);
        this.updateMovers();
        if (this.done) {
            // let the otter settle on the ground during the victory celebration
            const body = this.player.body;
            body.setVelocityX(body.velocity.x * 0.85);
            return;
        }
        this.updatePlayer(time, dt);
        this.updateAgentMode(time);
        this.updateBugs();
        this.updateConflicts(time);
        this.updateShockwaves();
        this.maybeStartBoss();
        this.boss?.tick(time);
        // sprint timer: on timeout lose a life and get 30 extra seconds
        this.timeLeft -= dt / 1000;
        if (this.timeLeft <= 0) {
            this.timeLeft = 30;
            this.floatText(WIDTH / 2, 200, '¡DEADLINE! -1 VIDA', COLORS.red, 44, true);
            this.damage(this.player.x - this.facing, true);
        }
        this.registry.set('time', Math.max(0, this.timeLeft));
    }
}
//# sourceMappingURL=GameScene.js.map