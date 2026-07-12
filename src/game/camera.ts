import * as THREE from 'three'
import { YAW_LIMIT } from './constants'
import type { Ctx } from '../types'

export function updateCamera(ctx: Ctx): void {
  ctx.pitch = THREE.MathUtils.clamp(ctx.pitch, -0.68, 0.58)
  ctx.yaw = THREE.MathUtils.clamp(ctx.yaw, -YAW_LIMIT, YAW_LIMIT)
  ctx.camera.rotation.set(ctx.pitch, ctx.yaw, 0)
}

export function resetView(ctx: Ctx, cameraZ?: number): void {
  ctx.yaw = 0
  ctx.pitch = 0
  const z = cameraZ ?? ctx.cameraDistance ?? 7.6
  ctx.camera.position.set(0, 1.65, z)
  updateCamera(ctx)
  ctx.camera.updateMatrixWorld(true)
}
