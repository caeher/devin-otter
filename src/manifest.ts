export interface SpritesheetInfo {
  frameWidth: number;
  frameHeight: number;
  cols: number;
  rows: number;
  frames: number;
  fps: number;
  loop: boolean;
  order?: string;
  anchor?: string;
}

export interface ManifestFile {
  path: string;
  bytes?: number;
  width?: number;
  height?: number;
  spritesheet?: SpritesheetInfo;
}

export interface Manifest {
  game: string;
  version: string;
  files: ManifestFile[];
}

/**
 * Texture / animation key derived from an asset path:
 * `assets/sprites/otter_run_sheet.png` → `otter_run`, `assets/ui/title_logo.png` → `title_logo`.
 */
export function keyFromPath(path: string): string {
  const file = path.split('/').pop() ?? path;
  return file.replace(/\.[a-z0-9]+$/i, '').replace(/_sheet$/, '');
}

/** Stable keys used throughout the game (must exist in manifest.json). */
export const K = {
  otterIdle: 'otter_idle',
  otterRun: 'otter_run',
  otterJump: 'otter_jump',
  otterAttack: 'otter_attack',
  otterHurt: 'otter_hurt',
  otterVictory: 'otter_victory',
  bug: 'enemy_bug',
  conflict: 'enemy_conflict',
  boss: 'boss_monolith',
  coffee: 'item_coffee',
  test: 'item_test_pass',
  token: 'item_devin_token',
  gate: 'prop_merge_gate',
  checkpoint: 'prop_laptop_checkpoint',
  sky: 'bg_sky_grid',
  office: 'bg_mid_office',
  ground: 'tile_ground',
  platform: 'tile_platform',
  btnNormal: 'ui_button_normal',
  btnPressed: 'ui_button_pressed',
  btnDisabled: 'ui_button_disabled',
  heartFull: 'ui_heart_full',
  heartEmpty: 'ui_heart_empty',
  titleLogo: 'title_logo',
  emblem: 'logo_emblem',
  poof: 'fx_squash_poof',
  sparkle: 'fx_pickup_sparkle',
  aura: 'fx_agent_aura',
  stamp: 'fx_merged_stamp',
  devinSymbol: 'Devin_Symbol',
  cognitionSymbol: 'Cognition_Symbol',
  devinLogo: 'Devin_Primary_Logo',
} as const;
