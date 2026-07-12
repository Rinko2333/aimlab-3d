import * as THREE from 'three'
import type { Ctx } from '../types'

export function buildArena(ctx: Ctx): void {
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x111923, roughness: 0.82, metalness: 0.08 })
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x141e2b, roughness: 0.9, metalness: 0.05 })
  const lineMat = new THREE.LineBasicMaterial({ color: 0x294057, transparent: true, opacity: 0.62 })
  ctx.roomMaterials.floor = floorMat

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 28), floorMat)
  floor.rotation.x = -Math.PI / 2
  floor.position.z = -5
  ctx.scene.add(floor)

  const back = new THREE.Mesh(new THREE.PlaneGeometry(18, 7), wallMat)
  back.position.set(0, 3, -14)
  ctx.scene.add(back)

  const left = new THREE.Mesh(new THREE.PlaneGeometry(28, 7), wallMat)
  left.rotation.y = Math.PI / 2
  left.position.set(-9, 3, -5)
  ctx.scene.add(left)

  const right = new THREE.Mesh(new THREE.PlaneGeometry(28, 7), wallMat)
  right.rotation.y = -Math.PI / 2
  right.position.set(9, 3, -5)
  ctx.scene.add(right)

  const grid = new THREE.GridHelper(18, 18, 0x395067, 0x223044)
  grid.position.z = -5
  ctx.scene.add(grid)

  for (let x = -8; x <= 8; x += 2) {
    const g = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x, 0.02, 6),
      new THREE.Vector3(x, 0.02, -14),
    ])
    ctx.scene.add(new THREE.Line(g, lineMat))
  }

  for (let y = 0.8; y <= 5.6; y += 1.2) {
    const g = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-8.5, y, -13.96),
      new THREE.Vector3(8.5, y, -13.96),
    ])
    ctx.scene.add(new THREE.Line(g, lineMat))
  }
}
