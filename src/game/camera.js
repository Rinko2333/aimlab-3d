import * as THREE from 'three'

/**
 * 根据 yaw/pitch 更新相机旋转
 */
export function updateCamera(ctx) {
  ctx.pitch = THREE.MathUtils.clamp(ctx.pitch, -0.68, 0.58)
  ctx.camera.rotation.set(ctx.pitch, ctx.yaw, 0)
}

/**
 * 重置视角到初始位置
 */
export function resetView(ctx) {
  ctx.yaw = 0
  ctx.pitch = 0
  ctx.camera.position.set(0, 1.65, 7.6)
  updateCamera(ctx)
  ctx.camera.updateMatrixWorld(true)
}
