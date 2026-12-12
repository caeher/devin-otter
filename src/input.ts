/** Shared on-screen (touch) controller state, written by HUDScene and read by GameScene. */
export const touch = {
  left: false,
  right: false,
  jump: false,
  attack: false,
  /** Edge-triggered presses, consumed by GameScene. */
  jumpQueued: false,
  attackQueued: false,
  reset(): void {
    this.left = this.right = this.jump = this.attack = false;
    this.jumpQueued = this.attackQueued = false;
  },
};

export function isTouchDevice(game: Phaser.Game): boolean {
  return game.device.input.touch && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window);
}
