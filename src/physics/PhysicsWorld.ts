import { Vector2 } from '../core/Vector2'

/**
 * 质点（Joint / Particle）
 * - 使用 Verlet 积分：pos, oldPos；通过两帧位置差获取速度
 * - invMass 用于约束加权；固定点 invMass = 0
 */
export class Particle {
  pos: Vector2
  oldPos: Vector2
  accel: Vector2
  isPinned: boolean
  mass: number
  invMass: number

  constructor(pos: Vector2, mass = 1, isPinned = false) {
    this.pos = pos.clone()
    this.oldPos = pos.clone()
    this.accel = new Vector2(0, 0)
    this.isPinned = isPinned
    const m = Math.max(1e-6, mass)
    this.mass = m
    this.invMass = isPinned ? 0 : 1 / m
  }

  applyForce(force: Vector2) {
    // a += F * invMass（累积到加速度，稍后在积分时使用）
    this.accel.addScaled(force, this.invMass)
  }
}

/**
 * 距离约束（Beam / Constraint）
 * - restLength：初始长度
 * - stiffness：约束刚度（0..1），用于迭代松弛量
 * - breakingThreshold：最大允许应变（|ΔL|/L0）超限则断裂
 */
export class Constraint {
  p1: Particle
  p2: Particle
  restLength: number
  stiffness: number
  breakingThreshold: number
  broken: boolean

  constructor(p1: Particle, p2: Particle, stiffness = 1, breakingThreshold = 0.2) {
    this.p1 = p1
    this.p2 = p2
    this.restLength = Vector2.sub(p2.pos, p1.pos).length()
    this.stiffness = Math.min(1, Math.max(0, stiffness))
    this.breakingThreshold = Math.max(0, breakingThreshold)
    this.broken = false
  }

  getStrain(): number {
    if (this.broken) return 0
    const current = Vector2.sub(this.p2.pos, this.p1.pos).length()
    const L0 = Math.max(1e-6, this.restLength)
    return (current - L0) / L0
  }
}

/**
 * 物理世界核心
 * - Verlet 积分：x_{t+dt} = x_t + (x_t - x_{t-dt}) * damping + a * dt^2
 * - 约束解算：迭代松弛，将距离误差沿连接方向分配到两端质点
 */
export class PhysicsWorld {
  particles: Particle[] = []
  constraints: Constraint[] = []
  gravity: Vector2 = new Vector2(0, 1200) // px/s^2（屏幕坐标）
  damping = 0.995 // 速度阻尼（空气/数值稳定）
  iterations = 8 // 约束解算迭代次数

  addParticle(pos: Vector2, mass = 1, isPinned = false): Particle {
    const p = new Particle(pos, mass, isPinned)
    this.particles.push(p)
    return p
  }

  addConstraint(c: Constraint): Constraint {
    this.constraints.push(c)
    return c
  }

  step(dt: number) {
    this.integrate(dt)
    this.solveConstraints()
  }

  private integrate(dt: number) {
    const dt2 = dt * dt
    for (const p of this.particles) {
      if (p.isPinned) {
        p.accel.zero()
        p.oldPos.copy(p.pos)
        continue
      }

      // 取速度 v ≈ pos - oldPos，并施加阻尼
      const vx = (p.pos.x - p.oldPos.x) * this.damping
      const vy = (p.pos.y - p.oldPos.y) * this.damping

      // 累加重力到加速度（F = m*g → a = g，因为 accel 已乘 invMass）
      p.accel.add(this.gravity)

      // Verlet 位置更新
      const nx = p.pos.x + vx + p.accel.x * dt2
      const ny = p.pos.y + vy + p.accel.y * dt2

      // 准备下一帧
      p.oldPos.copy(p.pos)
      p.pos.set(nx, ny)
      p.accel.zero()
    }
  }

  private solveConstraints() {
    for (let iter = 0; iter < this.iterations; iter++) {
      for (const c of this.constraints) {
        if (c.broken) continue

        const dx = c.p2.pos.x - c.p1.pos.x
        const dy = c.p2.pos.y - c.p1.pos.y
        const dist = Math.hypot(dx, dy)
        if (dist < 1e-6) continue

        // 基于当前长度与初始长度的应变，超过 20% 则断裂并标记移除
        const strain = (dist - c.restLength) / Math.max(1e-6, c.restLength)
        if (Math.abs(strain) > 0.2) {
          c.broken = true
          continue
        }

        // 归一化误差：正值表示受拉，负值表示受压
        const diff = (dist - c.restLength) / dist

        const im1 = c.p1.invMass
        const im2 = c.p2.invMass
        const invSum = im1 + im2
        if (invSum === 0) continue

        const k = c.stiffness
        const corrX = dx * diff * k
        const corrY = dy * diff * k

        if (!c.p1.isPinned) {
          const w1 = im1 / invSum
          c.p1.pos.x += corrX * w1
          c.p1.pos.y += corrY * w1
        }
        if (!c.p2.isPinned) {
          const w2 = im2 / invSum
          c.p2.pos.x -= corrX * w2
          c.p2.pos.y -= corrY * w2
        }
      }
    }

    // 移除已断裂的约束
    if (this.constraints.some(c => c.broken)) {
      this.constraints = this.constraints.filter(c => !c.broken)
    }
  }
}
