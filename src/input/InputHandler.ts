import { PhysicsWorld, Particle, Constraint } from '../physics/PhysicsWorld'
import { Vector2 } from '../core/Vector2'
import { GameManager } from '../game/GameManager'

/**
 * 交互输入：鼠标/指针拖拽节点
 * - 拾取最近的非固定节点
 * - 拖拽期间将节点设为固定（isPinned=true，invMass=0）并跟随指针位置
 * - 松开后恢复受重力影响（isPinned=false，invMass=1/mass）
 */
export class InputHandler {
  private world: PhysicsWorld
  private canvas: HTMLCanvasElement
  private gm: GameManager
  private pickRadius = 18
  private dragging = false
  private selected: Particle | null = null
  private pointer: Vector2 = new Vector2()
  private firstSelection: Particle | null = null

  constructor(world: PhysicsWorld, canvas: HTMLCanvasElement, gm: GameManager) {
    this.world = world
    this.canvas = canvas
    this.gm = gm
    this.attach()
  }

  private down = (e: PointerEvent) => {
    this.updatePointer(e)
    const hit = this.pickParticle(this.pointer.x, this.pointer.y)
    if (this.gm.isEdit()) {
      if (e.shiftKey && hit) {
        this.world.constraints = this.world.constraints.filter(c => c.p1 !== hit && c.p2 !== hit)
        return
      }
      if (!this.firstSelection && hit) {
        this.firstSelection = hit
        this.gm.setConnectionStart(hit)
        return
      }
      if (this.firstSelection && hit && this.firstSelection !== hit) {
        this.world.addConstraint(new Constraint(this.firstSelection, hit, 0.9, 0.25))
        this.firstSelection = null
        this.gm.clearConnectionStart()
        return
      }
      return
    } else {
      if (!hit) return
      if (hit.isPinned) return
      this.selected = hit
      this.dragging = true
      hit.isPinned = true
      hit.invMass = 0
      hit.pos.set(this.pointer.x, this.pointer.y)
      hit.oldPos.copy(hit.pos)
      this.canvas.style.cursor = 'grabbing'
    }
  }

  private move = (e: PointerEvent) => {
    this.updatePointer(e)
    if (this.gm.isEdit()) {
      const hit = this.pickParticle(this.pointer.x, this.pointer.y)
      this.gm.setHoverTarget(hit)
      if (this.firstSelection && hit && this.firstSelection !== hit) {
        this.world.addConstraint(new Constraint(this.firstSelection, hit, 0.9, 0.25))
        this.firstSelection = null
        this.gm.clearConnectionStart()
      }
    }
    if (this.dragging && this.selected) {
      this.selected.pos.set(this.pointer.x, this.pointer.y)
      this.selected.oldPos.copy(this.selected.pos)
    }
  }

  private up = (_e: PointerEvent) => {
    if (this.dragging && this.selected) {
      const p = this.selected
      p.isPinned = false
      p.invMass = 1 / p.mass
      p.oldPos.copy(p.pos)
    }
    this.dragging = false
    this.selected = null
    this.canvas.style.cursor = 'default'
  }

  private attach() {
    this.canvas.addEventListener('pointerdown', this.down)
    window.addEventListener('pointermove', this.move)
    window.addEventListener('pointerup', this.up)
    window.addEventListener('pointerleave', this.up)
    this.canvas.addEventListener('dblclick', this.dblclick)
    window.addEventListener('keydown', this.keydown)
  }

  private updatePointer(e: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect()
    const x = (e.clientX - rect.left) * (this.canvas.width / rect.width)
    const y = (e.clientY - rect.top) * (this.canvas.height / rect.height)
    if (this.gm.isEdit()) {
      const gs = this.gm.gridSize
      const sx = Math.round(x / gs) * gs
      const sy = Math.round(y / gs) * gs
      this.pointer.set(sx, sy)
      this.gm.setPointer(sx, sy)
    } else {
      this.pointer.set(x, y)
      this.gm.setPointer(x, y)
    }
  }

  private pickParticle(x: number, y: number): Particle | null {
    let best: Particle | null = null
    let bestDist = this.pickRadius
    for (const p of this.world.particles) {
      const d = Math.hypot(p.pos.x - x, p.pos.y - y)
      if (d <= bestDist) {
        best = p
        bestDist = d
      }
    }
    return best
  }

  private dblclick = (e: MouseEvent) => {
    const rect = this.canvas.getBoundingClientRect()
    const x = (e.clientX - rect.left) * (this.canvas.width / rect.width)
    const y = (e.clientY - rect.top) * (this.canvas.height / rect.height)
    const gs = this.gm.gridSize
    const sx = Math.round(x / gs) * gs
    const sy = Math.round(y / gs) * gs
    const hit = this.pickParticle(sx, sy)
    if (hit) {
      hit.isPinned = !hit.isPinned
      hit.invMass = hit.isPinned ? 0 : 1 / hit.mass
      hit.oldPos.copy(hit.pos)
    } else if (this.gm.isEdit()) {
      this.world.addParticle(new Vector2(sx, sy), 1, true)
    }
  }

  private keydown = (e: KeyboardEvent) => {
    if (e.code === 'Space') {
      e.preventDefault()
      this.gm.toggleMode()
      this.dragging = false
      this.selected = null
      this.firstSelection = null
      this.gm.clearConnectionStart()
      this.gm.clearHoverTarget()
      this.canvas.style.cursor = 'default'
    }
  }

  destroy() {
    this.canvas.removeEventListener('pointerdown', this.down)
    window.removeEventListener('pointermove', this.move)
    window.removeEventListener('pointerup', this.up)
    window.removeEventListener('pointerleave', this.up)
    this.canvas.removeEventListener('dblclick', this.dblclick)
    window.removeEventListener('keydown', this.keydown)
    this.dragging = false
    this.selected = null
    this.gm.clearConnectionStart()
    this.gm.clearHoverTarget()
    this.canvas.style.cursor = 'default'
  }
}
