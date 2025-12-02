import { Particle } from '../physics/PhysicsWorld'
import { Vector2 } from '../core/Vector2'

export enum GameMode {
  EDIT_MODE = 'EDIT_MODE',
  SIMULATE_MODE = 'SIMULATE_MODE',
}

export class GameManager {
  mode: GameMode = GameMode.EDIT_MODE
  gridSize = 20

  pointer: Vector2 = new Vector2()
  connectionStart: Particle | null = null
  hoverTarget: Particle | null = null

  setMode(mode: GameMode) {
    this.mode = mode
  }

  toggleMode() {
    this.mode = this.mode === GameMode.EDIT_MODE ? GameMode.SIMULATE_MODE : GameMode.EDIT_MODE
  }

  isEdit() {
    return this.mode === GameMode.EDIT_MODE
  }

  isSimulate() {
    return this.mode === GameMode.SIMULATE_MODE
  }

  setPointer(x: number, y: number) {
    this.pointer.set(x, y)
  }

  setConnectionStart(p: Particle | null) {
    this.connectionStart = p
  }

  clearConnectionStart() {
    this.connectionStart = null
  }

  setHoverTarget(p: Particle | null) {
    this.hoverTarget = p
  }

  clearHoverTarget() {
    this.hoverTarget = null
  }
}
