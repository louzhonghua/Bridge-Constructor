/**
 * 高性能二维向量类，用于物理与渲染计算。
 * 设计要点：
 * - 默认采用可变（mutable）实例以减少 GC 压力
 * - 常用运算提供链式调用与静态方法两套接口
 */
export class Vector2 {
  x: number
  y: number

  constructor(x = 0, y = 0) {
    this.x = x
    this.y = y
  }

  set(x: number, y: number): this {
    this.x = x
    this.y = y
    return this
  }

  copy(v: Vector2): this {
    this.x = v.x
    this.y = v.y
    return this
  }

  clone(): Vector2 {
    return new Vector2(this.x, this.y)
  }

  add(v: Vector2): this {
    this.x += v.x
    this.y += v.y
    return this
  }

  sub(v: Vector2): this {
    this.x -= v.x
    this.y -= v.y
    return this
  }

  scale(s: number): this {
    this.x *= s
    this.y *= s
    return this
  }

  addScaled(v: Vector2, s: number): this {
    this.x += v.x * s
    this.y += v.y * s
    return this
  }

  dot(v: Vector2): number {
    return this.x * v.x + this.y * v.y
  }

  length(): number {
    return Math.hypot(this.x, this.y)
  }

  lengthSq(): number {
    return this.x * this.x + this.y * this.y
  }

  normalize(): this {
    const len = this.length()
    if (len > 0) {
      this.x /= len
      this.y /= len
    }
    return this
  }

  distanceTo(v: Vector2): number {
    return Math.hypot(this.x - v.x, this.y - v.y)
  }

  distanceSqTo(v: Vector2): number {
    const dx = this.x - v.x
    const dy = this.y - v.y
    return dx * dx + dy * dy
  }

  perp(): this {
    // 原地旋转 90°（用于某些几何辅助）
    const x = this.x
    this.x = -this.y
    this.y = x
    return this
  }

  zero(): this {
    this.x = 0
    this.y = 0
    return this
  }

  static add(a: Vector2, b: Vector2): Vector2 {
    return new Vector2(a.x + b.x, a.y + b.y)
  }

  static sub(a: Vector2, b: Vector2): Vector2 {
    return new Vector2(a.x - b.x, a.y - b.y)
  }

  static scale(v: Vector2, s: number): Vector2 {
    return new Vector2(v.x * s, v.y * s)
  }

  static lerp(a: Vector2, b: Vector2, t: number): Vector2 {
    return new Vector2(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)
  }
}

