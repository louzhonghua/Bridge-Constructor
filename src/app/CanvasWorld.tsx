import { useEffect, useRef } from 'react'
import { PhysicsWorld, Constraint } from '../physics/PhysicsWorld'
import { Vector2 } from '../core/Vector2'
import { InputHandler } from '../input/InputHandler'
import { GameManager, GameMode } from '../game/GameManager'

export function CanvasWorld() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const worldRef = useRef<PhysicsWorld | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current!
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight
    const ctx = canvas.getContext('2d')!

    const world = new PhysicsWorld()
    world.gravity = new Vector2(0, 1200)
    world.damping = 0.996
    world.iterations = 10
    worldRef.current = world

    const gm = new GameManager()

    const p1 = world.addParticle(new Vector2(canvas.width * 0.4, canvas.height * 0.2), 1, true)
    const p2 = world.addParticle(new Vector2(p1.pos.x + 70, p1.pos.y + 120), 1, false)
    const p3 = world.addParticle(new Vector2(p2.pos.x + 70, p2.pos.y + 120), 1, false)

    world.addConstraint(new Constraint(p1, p2, 0.9, 0.25))
    world.addConstraint(new Constraint(p2, p3, 0.9, 0.25))
    world.addConstraint(new Constraint(p1, p3, 0.8, 0.25))

    p3.oldPos = p3.pos.clone().sub(new Vector2(60, 0))

    const input = new InputHandler(world, canvas, gm)

    const drawGrid = (spacing = gm.gridSize) => {
      ctx.save()
      ctx.strokeStyle = 'rgba(0,0,0,0.08)'
      ctx.lineWidth = 1
      for (let x = 0; x < canvas.width; x += spacing) {
        ctx.beginPath()
        ctx.moveTo(x + 0.5, 0)
        ctx.lineTo(x + 0.5, canvas.height)
        ctx.stroke()
      }
      for (let y = 0; y < canvas.height; y += spacing) {
        ctx.beginPath()
        ctx.moveTo(0, y + 0.5)
        ctx.lineTo(canvas.width, y + 0.5)
        ctx.stroke()
      }
      ctx.restore()
    }

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      drawGrid(40)

      // 引导线：编辑模式下从首选节点到指针或悬停节点
      if (gm.isEdit() && gm.connectionStart) {
        const start = gm.connectionStart.pos
        const endX = gm.hoverTarget ? gm.hoverTarget.pos.x : gm.pointer.x
        const endY = gm.hoverTarget ? gm.hoverTarget.pos.y : gm.pointer.y
        ctx.save()
        ctx.setLineDash([6, 6])
        ctx.strokeStyle = 'rgba(25,118,210,0.8)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(start.x, start.y)
        ctx.lineTo(endX, endY)
        ctx.stroke()
        ctx.restore()
      }

      for (const c of world.constraints) {
        const dx = c.p2.pos.x - c.p1.pos.x
        const dy = c.p2.pos.y - c.p1.pos.y
        const dist = Math.hypot(dx, dy)
        const L0 = Math.max(1e-6, c.restLength)
        const ratio = dist / L0
        const deform = Math.abs(ratio - 1)
        const s = Math.min(1, deform / 0.2)
        const color = ratio >= 1
          ? `rgba(0, ${Math.round(120 * (1 - s))}, ${Math.round(255 * s)}, ${0.25 + 0.75 * s})`
          : `rgba(${Math.round(255 * s)}, 0, 0, ${0.25 + 0.75 * s})`

        ctx.strokeStyle = color
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.moveTo(c.p1.pos.x, c.p1.pos.y)
        ctx.lineTo(c.p2.pos.x, c.p2.pos.y)
        ctx.stroke()
      }

      for (const p of world.particles) {
        ctx.beginPath()
        ctx.arc(p.pos.x, p.pos.y, p.isPinned ? 6 : 5, 0, Math.PI * 2)
        ctx.fillStyle = p.isPinned ? '#333' : '#1976d2'
        ctx.fill()
        ctx.strokeStyle = 'white'
        ctx.lineWidth = 1
        ctx.stroke()
      }
    }

    const dt = 1 / 60
    let frame = 0
    const loop = () => {
      if (gm.isSimulate()) {
        world.step(dt)
      }
      draw()
      frame = requestAnimationFrame(loop)
    }
    loop()

    const onResize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', onResize)
      input.destroy?.()
    }
  }, [])

  return <canvas ref={canvasRef} />
}
