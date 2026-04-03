import { Cell } from "src/core/game/Game";
import { GameView, UnitView } from "src/core/game/GameView";
import { getSpriteForUnit } from "../SpriteLoader";
import { TransformHandler } from "../TransformHandler";
import { UIElement } from "./UIElement";

const ANIMATION_DURATION = 3000; // ms
export const CHLOE_CLEANUP_RADIUS = 100; // world-space tiles

/**
 * Renders the Chloe sprite spinning at its placement position for 3 seconds.
 * On expiry, calls onExpire so DynamicUILayer can clear nearby BrunoMarkers.
 */
export class ChloeMarker implements UIElement {
  public x: number;
  public y: number;

  private readonly centerCell: Cell;
  private readonly sprite: ImageBitmap | null;
  private elapsed = 0;
  private done = false;

  constructor(
    private readonly transformHandler: TransformHandler,
    game: GameView,
    unit: UnitView,
    private readonly onExpire: (x: number, y: number, radius: number) => void,
  ) {
    const tile = unit.tile();
    this.x = game.x(tile);
    this.y = game.y(tile);
    this.centerCell = new Cell(this.x + 0.5, this.y + 0.5);
    this.sprite = getSpriteForUnit(unit);
  }

  render(ctx: CanvasRenderingContext2D, delta: number): boolean {
    if (this.done) return false;

    this.elapsed += delta;
    const t = Math.min(1, this.elapsed / ANIMATION_DURATION);

    if (!this.sprite) {
      if (t >= 1) {
        this.expire();
        return false;
      }
      return true;
    }

    const screenPos = this.transformHandler.worldToCanvasCoordinates(
      this.centerCell,
    );
    const scale = this.transformHandler.scale;
    // Keep the sprite the same apparent size regardless of zoom (like BrunoMarker)
    const w = this.sprite.width * Math.max(1, scale * 0.5);
    const h = this.sprite.height * Math.max(1, scale * 0.5);

    // 3 full rotations over the animation duration
    const angle = t * Math.PI * 6;
    // Fade out in the last 20 %
    const alpha = t > 0.8 ? 1 - (t - 0.8) / 0.2 : 1;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(screenPos.x), Math.round(screenPos.y));
    ctx.rotate(angle);
    ctx.drawImage(this.sprite, -w / 2, -h / 2, w, h);
    ctx.restore();

    if (t >= 1) {
      this.expire();
      return false;
    }

    return true;
  }

  private expire() {
    this.done = true;
    this.onExpire(this.x, this.y, CHLOE_CLEANUP_RADIUS);
  }
}
