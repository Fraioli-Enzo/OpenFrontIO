import { Execution, Game, Unit } from "../game/Game";

export class ChloeExecution implements Execution {
  private mg: Game;
  private active: boolean = true;

  constructor(private structure: Unit) {}

  init(mg: Game, _ticks: number): void {
    this.mg = mg;
  }

  tick(_ticks: number): void {
    if (!this.structure.isActive()) {
      this.active = false;
      return;
    }
    if (this.structure.isUnderConstruction()) {
      return;
    }
  }

  isActive(): boolean {
    return this.active;
  }

  activeDuringSpawnPhase(): boolean {
    return false;
  }
}
