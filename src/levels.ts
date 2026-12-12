import { ROWS } from './config.js';

/**
 * Tile legend (one char per 72×72 cell, 10 rows):
 *   '#' ground (solid)          '=' one-way platform
 *   'P' player start            'G' merge gate
 *   'B' bug                     'C' merge conflict (floating)
 *   't' test ✅                 'o' Devin token     'c' coffee
 *   'K' laptop checkpoint       '.' empty
 * Moving platforms are declared separately (they are not grid-aligned while moving).
 */
export type TileChar = '#' | '=' | 'P' | 'G' | 'B' | 'C' | 't' | 'o' | 'c' | 'K' | '.';

export interface MoverDef {
  col: number;
  row: number;
  len: number;
  /** Travel distance in tiles (positive = right / down). */
  dx?: number;
  dy?: number;
  /** Seconds for a one-way trip. */
  period: number;
}

export interface HintDef {
  col: number;
  row: number;
  text: string;
}

export interface LevelDef {
  index: number;
  hints: HintDef[];
  name: string;
  subtitle: string;
  grid: string[];
  movers: MoverDef[];
  /** Boss arena start column (Sprint 3). */
  arenaCol?: number;
}

class LevelBuilder {
  readonly cells: TileChar[][];
  readonly movers: MoverDef[] = [];
  readonly hints: HintDef[] = [];

  constructor(readonly cols: number) {
    this.cells = Array.from({ length: ROWS }, () => Array<TileChar>(cols).fill('.'));
  }

  /** Solid ground from column a to b inclusive, surface at `top` row (default 8). */
  ground(a: number, b: number, top = 8): this {
    for (let c = a; c <= b; c++) for (let r = top; r < ROWS; r++) this.cells[r][c] = '#';
    return this;
  }

  plat(col: number, row: number, len: number): this {
    for (let c = col; c < col + len; c++) this.cells[row][c] = '=';
    return this;
  }

  put(ch: TileChar, col: number, row: number): this {
    this.cells[row][col] = ch;
    return this;
  }

  /** Row of collectibles. */
  line(ch: TileChar, col: number, row: number, count: number, step = 1): this {
    for (let i = 0; i < count; i++) this.put(ch, col + i * step, row);
    return this;
  }

  hint(col: number, row: number, text: string): this {
    this.hints.push({ col, row, text });
    return this;
  }

  mover(m: MoverDef): this {
    this.movers.push(m);
    return this;
  }

  build(index: number, name: string, subtitle: string, arenaCol?: number): LevelDef {
    return { index, name, subtitle, grid: this.cells.map((r) => r.join('')), movers: this.movers, hints: this.hints, arenaCol };
  }
}

/* ───────────────────────── Sprint 1 – Local Dev ───────────────────────── */
function sprint1(): LevelDef {
  const L = new LevelBuilder(118);
  L.ground(0, 30)
    .put('P', 3, 7)
    .hint(6, 6, '← → / A D para moverte · ESPACIO para saltar')
    .hint(15, 3, 'Salta encima de los bugs o usa X para depurarlos')
    .hint(23, 2, 'Pulsa salto en el aire: ¡doble salto!')
    .hint(35, 3, 'Café ☕ llena la barra FOCUS → AGENT MODE')
    .hint(58, 3, 'Laptop = checkpoint')
    .hint(64, 2, 'Los Merge Conflicts solo caen con X')
    .line('t', 7, 7, 4)
    .put('B', 15, 7)
    .plat(18, 6, 3)
    .line('t', 18, 5, 3)
    .plat(23, 4, 3)
    .put('o', 24, 3)
    .line('t', 27, 7, 3)
    // first small gap
    .ground(33, 56)
    .put('c', 34, 6)
    .ground(39, 43, 7)
    .line('t', 39, 6, 5)
    .put('B', 47, 7)
    .plat(49, 5, 3)
    .line('o', 49, 4, 1)
    .line('t', 50, 4, 2)
    .put('B', 54, 7)
    .put('K', 58, 7)
    .ground(57, 74)
    .put('C', 64, 5)
    .line('t', 62, 7, 2)
    .line('t', 66, 7, 2)
    .plat(69, 6, 2)
    .plat(72, 4, 3)
    .put('c', 73, 3)
    // second gap (3 tiles)
    .ground(78, 117)
    .put('B', 82, 7)
    .put('B', 88, 7)
    .ground(85, 86, 7)
    .line('t', 90, 7, 3)
    .plat(94, 6, 3)
    .put('o', 95, 5)
    .put('C', 100, 6)
    .line('t', 103, 7, 4)
    .put('c', 106, 5)
    .put('G', 113, 7);
  return L.build(1, 'Sprint 1 – Local Dev', 'Salta, aplasta bugs y llega al Merge Gate');
}

/* ───────────────────────── Sprint 2 – CI Pipeline ───────────────────────── */
function sprint2(): LevelDef {
  const L = new LevelBuilder(140);
  L.ground(0, 18)
    .put('P', 2, 7)
    .line('t', 6, 7, 3)
    .put('C', 12, 5)
    .put('B', 15, 7)
    // gap with a horizontal mover
    .mover({ col: 20, row: 7, len: 2, dx: 4, period: 2.2 })
    .line('t', 22, 5, 3)
    .ground(28, 44)
    .put('B', 32, 7)
    .plat(35, 6, 3)
    .put('c', 36, 5)
    .put('C', 40, 4)
    .put('B', 42, 7)
    // two gaps separated by a pillar
    .ground(48, 49, 6)
    .put('o', 48, 5)
    .mover({ col: 51, row: 6, len: 2, dx: 3, period: 1.8 })
    .ground(57, 74)
    .put('K', 58, 7)
    .put('C', 62, 6)
    .put('C', 66, 4)
    .line('t', 61, 7, 6)
    .put('B', 70, 7)
    // vertical lift up to high road
    .mover({ col: 76, row: 7, len: 2, dy: -3, period: 2.0 })
    .plat(79, 4, 4)
    .line('o', 80, 3, 2)
    .put('C', 84, 3)
    .plat(86, 4, 3)
    .put('c', 87, 3)
    .ground(80, 92)
    .put('B', 84, 7)
    .put('B', 90, 7)
    // long mover gap
    .mover({ col: 94, row: 7, len: 2, dx: 5, period: 2.6 })
    .put('C', 98, 4)
    .ground(102, 139)
    .put('K', 103, 7)
    .put('B', 108, 7)
    .ground(111, 113, 7)
    .put('B', 117, 7)
    .plat(119, 5, 3)
    .line('t', 119, 4, 3)
    .put('C', 124, 6)
    .put('C', 128, 4)
    .line('t', 126, 7, 4)
    .put('o', 131, 6)
    .put('G', 135, 7);
  return L.build(2, 'Sprint 2 – CI Pipeline', 'Plataformas móviles y Merge Conflicts');
}

/* ───────────────────────── Sprint 3 – Production ───────────────────────── */
function sprint3(): LevelDef {
  const arena = 36;
  // arena is 18 tiles (1296 px) so the whole fight fits on one screen
  const L = new LevelBuilder(arena + 18);
  L.ground(0, 13)
    .put('P', 2, 7)
    .put('C', 9, 5)
    .line('t', 5, 7, 3)
    .mover({ col: 15, row: 7, len: 2, dx: 3, period: 1.8 })
    .ground(21, arena + 17)
    .put('B', 24, 7)
    .plat(26, 5, 3)
    .put('c', 27, 4)
    .put('C', 30, 6)
    .put('K', 33, 7)
    .put('c', 34, 7)
    // arena
    .plat(arena + 3, 5, 3)
    .plat(arena + 11, 5, 3)
    .put('o', arena + 4, 4)
    .put('o', arena + 12, 4);
  return L.build(3, 'Sprint 3 – Production', '¡Derrota al Legacy Monolith!', arena);
}

export const LEVELS: LevelDef[] = [sprint1(), sprint2(), sprint3()];
