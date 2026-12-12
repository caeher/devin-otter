# 🦦 Devin Otter: Ship It!

Plataformas 2D hecho con **Phaser 3.90** (vía CDN) y **TypeScript**. Devin, la nutria, recorre un mundo de código infestado de bugs: corre, salta, aplasta bugs con su llave de debug, junta tests ✅, tokens ⬡ y café ☕ para activar el **Agent Mode**, y derrota al **Legacy Monolith** para llegar al **Merge Gate**.

**URL desplegada:** _pendiente_

## Controles

| Acción | Teclado | Táctil |
|---|---|---|
| Moverse | ← / → o A / D | botones `<` `>` |
| Saltar (doble salto en el aire) | Espacio / ↑ / W | `SALTO` |
| Ataque *debug* | X / J | `DEBUG` |
| Pausa | P / Esc | `II` |
| Silencio | M | — |

El salto tiene *coyote time* (100 ms), *jump buffer* (100 ms) y altura variable (suelta el botón antes para un salto corto).

## Cómo jugar

- **3 vidas** por sprint. Al recibir daño: knockback y 1 s de invencibilidad.
- **Bugs**: salta encima (rebote) o golpéalos con X → +100.
- **Merge Conflicts**: flotan en onda senoidal; solo caen con el ataque → +150.
- **Tests ✅** +50 · **Tokens ⬡** +200 · **Café** +34 % de Focus.
- **Agent Mode** (Focus al 100 %): 6 s con velocidad ×1.5, invencible, y los bugs que tocas mueren solos.
- **Combo**: cada enemigo eliminado sin recibir daño sube el multiplicador (×1…×5).
- **Checkpoint** (laptop): guarda el punto de reaparición.
- **Timer** de 90 s por sprint: cada segundo sobrante vale 20 puntos. Si llega a 0, pierdes una vida y recibes 30 s extra.
- El récord se guarda en `localStorage`.

### Sprints

1. **Local Dev**: tutorial con pistas en pantalla, plataformas sencillas, bugs y tests.
2. **CI Pipeline**: plataformas móviles (horizontales y un ascensor), más Merge Conflicts y huecos.
3. **Production**: arena del jefe **Legacy Monolith** (10 golpes). Alterna *idle* → *carga* (0.8 s de aviso, parpadea en rojo) → *golpe* (onda de choque por el suelo que hay que saltar) y suelta bugs. Al derrotarlo cae el Merge Gate.

## Ejecutar en local

```bash
npm install        # TypeScript + tipos de Phaser (solo para compilar)
npm run build      # compila src/**/*.ts → dist/
npx serve .        # o: npm start (build + serve)
```

Abre la URL que muestra `serve` (por defecto http://localhost:3000). Para desarrollar: `npm run watch` en otra terminal.

Añade `?debug` a la URL para ver los hitboxes de Arcade Physics.

> Phaser se carga desde jsDelivr en `index.html`; el paquete `phaser` de npm solo aporta los tipos. `dist/` se versiona para poder servir el juego como sitio estático sin build en el hosting.

## Estructura

```
index.html            # @font-face Titan One, Phaser por CDN, carga dist/main.js
manifest.json         # dimensiones/frames/fps de cada asset (fuente de verdad del loader)
assets/               # arte, fuente y marca
src/
  main.ts             # configuración del juego (1280×720, FIT, Arcade gravity 1400)
  config.ts           # constantes de gameplay y paleta
  manifest.ts         # tipos del manifest y claves de texturas
  levels.ts           # los 3 sprints como grids de tiles generados en código
  audio.ts            # efectos de sonido sintetizados con WebAudio
  input.ts            # estado de los controles táctiles
  ui.ts               # botones (ui_button_*), récord, fondo de menús
  objects/Boss.ts     # Legacy Monolith (máquina de estados)
  scenes/             # Boot, Title, Game, HUD, LevelComplete, GameOver, Win
```

`BootScene` lee `manifest.json` y carga cada spritesheet con su `frameWidth`/`frameHeight`. Luego crea una animación por spritesheet con el `fps` del manifest y `repeat: loop ? -1 : 0`.

## Créditos

Arte y marca incluidos en `assets/` (Devin / Cognition). Fuente Titan One (SIL OFL).
