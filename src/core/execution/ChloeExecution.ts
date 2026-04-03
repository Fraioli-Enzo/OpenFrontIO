import { Execution, Game, Unit } from "../game/Game";

const LIFESPAN_TICKS = 30; // 3 seconds at 10 ticks/s

export class ChloeExecution implements Execution {
  private mg: Game;
  private active: boolean = true;
  private ticksAlive = 0;
  private deleted = false;

  constructor(private structure: Unit) {}

  init(mg: Game, _ticks: number): void {
    this.mg = mg;
  }

  tick(_ticks: number): void {
    if (!this.structure.isActive()) {
      this.active = false;
      return;
    }
    this.ticksAlive++;
    if (this.ticksAlive >= LIFESPAN_TICKS && !this.deleted) {
      this.deleted = true;
      this.structure.delete(false);
      this.active = false;
    }
  }

  isActive(): boolean {
    return this.active;
  }

  activeDuringSpawnPhase(): boolean {
    return false;
  }
}
