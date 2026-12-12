export const WIDTH = 1280;
export const HEIGHT = 720;
export const GRAVITY = 1400;

/** Tile size in world pixels. 10 rows × 72 px = 720 px (the whole logical height). */
export const TILE = 72;
export const ROWS = 10;

export const FONT = 'TitanOne';

export const COLORS = {
  ink: '#0D0D09',
  blue: '#317CFF',
  blueDark: '#005FCC',
  green: '#00EC7E',
  greenDark: '#00A558',
  red: '#F53B3A',
  orange: '#F58E3A',
  purple: '#956CDE',
  bg: '#F7F7F7',
} as const;

export const HEX = {
  ink: 0x0d0d09,
  blue: 0x317cff,
  blueDark: 0x005fcc,
  green: 0x00ec7e,
  greenDark: 0x00a558,
  red: 0xf53b3a,
  orange: 0xf58e3a,
  purple: 0x956cde,
  bg: 0xf7f7f7,
} as const;

export const PLAYER = {
  scale: 0.5,
  speed: 320,
  accel: 2600,
  airAccel: 1900,
  jumpVelocity: 700,
  doubleJumpVelocity: 620,
  coyoteMs: 100,
  bufferMs: 100,
  invulnMs: 1000,
  hurtLockMs: 350,
  stompBounce: 520,
};

export const AGENT_MODE_MS = 6000;
export const AGENT_SPEED_MULT = 1.5;
export const COFFEE_FOCUS = 34;
export const SPRINT_SECONDS = 90;
export const TIME_BONUS_PER_SEC = 20;
export const MAX_COMBO = 5;
export const START_LIVES = 3;
export const BOSS_HP = 10;

export const SCORE = {
  bug: 100,
  conflict: 150,
  test: 50,
  token: 200,
  boss: 5000,
};

export const HISCORE_KEY = 'devin-otter-hiscore';
export const MUTE_KEY = 'devin-otter-muted';

/** Shared text style helper using the HUD font. */
export function textStyle(
  size: number,
  color: string = COLORS.ink,
  extra: Phaser.Types.GameObjects.Text.TextStyle = {},
): Phaser.Types.GameObjects.Text.TextStyle {
  return { fontFamily: `${FONT}, Arial Black, sans-serif`, fontSize: `${size}px`, color, ...extra };
}
