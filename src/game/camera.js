import * as THREE from 'three'
import { YAW_LIMIT } from './constants.js'

/**
 * 根据 yaw/pitch 更新相机旋转
 * yaw 被限制在 ±YAW_LIMIT 内，不能看到身后
 */
export function updateCamera(ctx) {
  ctx.pitch = THREE.MathUtils.clamp(ctx.pitch, -0.68, 0.58)
  ctx.yaw = THREE.MathUtils.clamp(ctx.yaw, -YAW_LIMIT, YAW_LIMIT)
  ctx.camera.rotation.set(ctx.pitch, ctx.yaw, 0)
}

/**
 * 重置视角到初始位置
 * @param {Object} ctx
 * @param {number} [cameraZ]  相机 Z 轴位置（视角前后）
 */
export function resetView(ctx, cameraZ) {
  ctx.yaw = 0
  ctx.pitch = 0
  const z = cameraZ ?? ctx.cameraDistance ?? 7.6
  ctx.camera.position.set(0, 1.65, z)
  updateCamera(ctx)
  ctx.camera.updateMatrixWorld(true)
}
