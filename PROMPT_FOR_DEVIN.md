# 🦦 Prompt para Devin — "DEVIN OTTER: SHIP IT!"

Construye un juego web 2D **jugable y pulido** llamado **"Devin Otter: Ship It!"** usando **Phaser 3** (vía CDN, sin build step) en un solo proyecto estático (`index.html` + `src/*.js`). Usa **exclusivamente** los assets incluidos en este ZIP (`assets/`) y lee dimensiones/frames desde `manifest.json`. Al terminar, despliega el juego (Netlify / GitHub Pages / Vercel) y compárteme la URL.

## 1. Concepto
Devin, la nutria mascota de Cognition, recorre un mundo de código infestado de bugs. Corre, salta y aplasta bugs con su **llave de debug**, recoge tests en verde ✅, tokens hexagonales de Devin y café ☕ para activar el **Agent Mode**, esquiva *merge conflicts* y derrota al jefe **Legacy Monolith** para llegar al **Merge Gate** y ver el sello **"MERGED ♥"**.

## 2. Especificaciones técnicas
- Resolución lógica **1280×720**, `Phaser.Scale.FIT` + `CENTER_BOTH`, física **Arcade** (gravedad Y ≈ 1400).
- `pixelArt: false`, `antialias: true` (el arte es ilustrado HD).
- Carga **todos** los spritesheets con `this.load.spritesheet(key, path, { frameWidth, frameHeight })` usando los valores de `manifest.json` (campo `spritesheet`: `frameWidth`, `frameHeight`, `cols`, `rows`, `frames`, `fps`, `loop`). Crea las animaciones con esos `fps` y `repeat: loop ? -1 : 0`.
- Los personajes miran a la **derecha** (`enemy_bug` y `boss_monolith` miran a la **izquierda**). Usa `setFlipX` para girarlos.
- Los frames del héroe están anclados abajo-centro: `setOrigin(0.5, 1)`. Escala la nutria a ~0.5 (≈128 px de alto en pantalla) y ajusta el hitbox del body al torso (no a toda la celda de 256 px).
- Fuente HUD: `assets/fonts/TitanOne-Regular.ttf` (cárgala con `@font-face`).

## 3. Assets (rutas exactas)
| Uso | Archivo | Frames / fps |
|---|---|---|
| Nutria idle | `assets/sprites/otter_idle_sheet.png` | 4 frames 256×256, 8 fps, loop |
| Nutria correr | `assets/sprites/otter_run_sheet.png` | 6 frames 256×256, 12 fps, loop |
| Nutria salto | `assets/sprites/otter_jump_sheet.png` | 3 frames (0 despegue, 1 subida, 2 caída), 8 fps |
| Nutria ataque | `assets/sprites/otter_attack_sheet.png` | 4 frames, 14 fps (hitbox activo en frames 1–2) |
| Nutria daño | `assets/sprites/otter_hurt_sheet.png` | 2 frames, 8 fps |
| Nutria victoria | `assets/sprites/otter_victory_sheet.png` | 4 frames, 8 fps, loop |
| Bug (enemigo) | `assets/sprites/enemy_bug_sheet.png` | 4 frames 192×192, 10 fps, loop |
| Merge Conflict (peligro flotante) | `assets/sprites/enemy_conflict_sheet.png` | 4 frames 192×192, 10 fps, loop |
| Jefe Legacy Monolith | `assets/sprites/boss_monolith_sheet.png` | 4 frames 320×320 (0 idle, 1 carga, 2 golpe, 3 daño), 8 fps |
| Café (Agent Mode) | `assets/items/item_coffee_sheet.png` | 8 frames 128×128 (4×2), 12 fps, loop |
| Test verde ✅ | `assets/items/item_test_pass_sheet.png` | 8 frames 128×128, 12 fps, loop |
| Token Devin ⬡ | `assets/items/item_devin_token_sheet.png` | 8 frames 128×128, 12 fps, loop |
| Meta | `assets/props/prop_merge_gate.png` | 256×256 |
| Checkpoint | `assets/props/prop_laptop_checkpoint.png` | 192×192 |
| Cielo (parallax lejano) | `assets/backgrounds/bg_sky_grid.png` | 1920×1088, scrollFactor 0.1 |
| Oficina (parallax medio) | `assets/backgrounds/bg_mid_office.png` | 1536×1024 transparente, scrollFactor 0.4, TileSprite horizontal |
| Suelo | `assets/tiles/tile_ground.png` | 256×256 seamless horizontal (escala a 64–96 px) |
| Plataforma | `assets/tiles/tile_platform.png` | 256×128 (plataformas one-way) |
| Botones | `assets/ui/ui_button_{normal,pressed,disabled}.png` | texto encima con Titan One |
| Vidas | `assets/ui/ui_heart_full.png`, `ui_heart_empty.png` | 96×96 |
| Logo | `assets/ui/title_logo.png`, `assets/ui/logo_emblem.png` | pantalla de título |
| FX aplastar | `assets/fx/fx_squash_poof_sheet.png` | 8 frames 128×128, 12 fps, una vez |
| FX recoger | `assets/fx/fx_pickup_sparkle_sheet.png` | 8 frames 128×128, 12 fps, una vez |
| FX Agent Mode | `assets/fx/fx_agent_aura_sheet.png` | 8 frames 128×128, 12 fps, loop (sigue a la nutria, blendMode ADD) |
| Sello final | `assets/fx/fx_merged_stamp.png` | tween: escala 3→1 + rotación + shake de cámara |
| Marca | `assets/brand/Devin_Symbol.png`, `Cognition_Symbol.png`, `Devin_Primary_Logo.png` | créditos / title screen |

## 4. Controles
- **← / →** o **A / D**: moverse · **Espacio / ↑ / W**: saltar (con **doble salto**) · **X / J**: ataque *debug* · **P / Esc**: pausa · **M**: mute.
- Soporte táctil en móvil: botones en pantalla usando `ui_button_*`.
- *Coyote time* (100 ms) y *jump buffer* (100 ms) para que se sienta bien.

## 5. Gameplay
- **3 vidas** (corazones en HUD). Al recibir daño: anim `hurt`, knockback, 1 s de invencibilidad parpadeando.
- **Bugs**: patrullan plataformas. Mueren si les saltas encima (rebote) o con el ataque → `fx_squash_poof` + **+100**.
- **Merge Conflicts**: flotan en onda senoidal; solo se destruyen con el ataque (+150); tocarlos hace daño.
- **Tests ✅** = +50 · **Tokens ⬡** = +200 · **Café** llena la barra *Focus* un 34 %.
- **Agent Mode** (Focus al 100 %): 6 s con velocidad ×1.5, invencible, `fx_agent_aura` encima y los bugs que tocas mueren solos.
- **Combo**: cada enemigo eliminado sin recibir daño sube el multiplicador (×1…×5), se muestra en el HUD.
- **Checkpoint** con la laptop: al tocarla guarda el punto de reaparición (sparkle + pequeño tween).
- **Temporizador** de 90 s por sprint; el tiempo sobrante suma puntos.

## 6. Niveles (3 *sprints*, generados con arrays de tiles en código)
1. **Sprint 1 – Local Dev**: tutorial suave, plataformas sencillas, bugs y tests.
2. **Sprint 2 – CI Pipeline**: plataformas móviles, más Merge Conflicts y huecos.
3. **Sprint 3 – Production**: arena del jefe **Legacy Monolith** (10 golpes de ataque): alterna *idle* → *carga* (frame 1, 0.8 s de aviso) → *golpe* (frame 2, onda de choque en el suelo que hay que saltar) y suelta bugs. Al derrotarlo aparece el **Merge Gate**.
- Cada sprint termina en el **Merge Gate** → la nutria pasa a `victory` y cae el sello **MERGED ♥** con confeti (partículas de `fx_pickup_sparkle`).

## 7. Escenas y UI
- `BootScene` (barra de carga) → `TitleScene` (`bg_sky_grid` + `title_logo` con tween flotante + la nutria en idle + botón **JUGAR**) → `GameScene` + `HUDScene` en paralelo → `LevelCompleteScene` → `GameOverScene` / `WinScene` (puntuación final + récord en `localStorage`).
- HUD: corazones, puntuación, combo, barra Focus (azul #317CFF → verde #00EC7E), timer y "Sprint N/3".
- Paleta: tinta #0D0D09, azul #317CFF / #005FCC, verde #00EC7E / #00A558, rojo #F53B3A, fondo #F7F7F7.
- Sonido opcional: efectos sencillos con WebAudio (beeps sintetizados) para saltar, aplastar, recoger y merge.

## 8. Criterios de aceptación
- Corre a 60 fps en Chrome desktop y móvil; sin errores en consola.
- Todas las animaciones listadas se usan y se ven a su fps correcto; el héroe no "flota" (origin abajo-centro).
- El juego se puede completar de principio a fin (3 sprints + jefe) en ~4–5 minutos.
- README con controles, cómo correrlo en local (`npx serve .`) y la URL desplegada.
- Haz commits pequeños y claros y abre un PR con capturas/GIF del gameplay.
