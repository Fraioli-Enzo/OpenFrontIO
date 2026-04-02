import { Cell } from "src/core/game/Game";
import { GameView, UnitView } from "src/core/game/GameView";
import { getSpriteForUnit } from "../SpriteLoader";
import { TransformHandler } from "../TransformHandler";
import { UIElement } from "./UIElement";

/**
 * Renders the Bruno sprite permanently at the explosion location after detonation.
 * Rendered in DynamicUILayer (same layer as nuke telegraph circles) so it is never
 * overwritten by units or terrain passing over it.
 */
export class BrunoMarker implements UIElement {
  public x: number;
  public y: number;

  private readonly targetCell: Cell;
  private sprite: ImageBitmap | null = null;
  private detonated = false;

  constructor(
    private readonly transformHandler: TransformHandler,
    game: GameView,
    private readonly nuke: UnitView,
  ) {
    const tile = nuke.targetTile()!;
    this.x = game.x(tile);
    this.y = game.y(tile);
    this.targetCell = new Cell(this.x + 0.5, this.y + 0.5);
  }

  render(ctx: CanvasRenderingContext2D, _delta: number): boolean {
    if (!this.detonated) {
      if (!this.nuke.isActive()) {
        this.detonated = true;
        this.sprite = getSpriteForUnit(this.nuke);
      } else {
        return true; // still in flight, stay alive but draw nothing
      }
    }

    if (!this.sprite) return true;

    const screenPos = this.transformHandler.worldToCanvasCoordinates(
      this.targetCell,
    );
    const scale = this.transformHandler.scale;
    const w = this.sprite.width * scale;
    const h = this.sprite.height * scale;

    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.drawImage(
      this.sprite,
      Math.round(screenPos.x - w / 2),
      Math.round(screenPos.y - h / 2),
      w,
      h,
    );
    ctx.restore();

    return true; // never removed — stays for the entire game
  }
}
