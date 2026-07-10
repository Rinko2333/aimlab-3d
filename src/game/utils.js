import * as THREE from 'three'

/**
 * 递归释放 Three.js 对象的 geometry 和 material
 */
export function disposeObject(obj) {
  obj.traverse?.(child => {
    if (child.geometry) child.geometry.dispose()
    if (child.material) {
      if (child.material.map) child.material.map.dispose()
      child.material.dispose()
    }
  })
  if (obj.geometry) obj.geometry.dispose()
  if (obj.material) {
    if (obj.material.map) obj.material.map.dispose()
    obj.material.dispose()
  }
}

/**
 * 在训练场范围内生成随机目标位置
 */
export function randomTargetPosition(radius) {
  const z = -12 + Math.random() * 9.2
  const spread = THREE.MathUtils.mapLinear(z, -12, -2.8, 6.8, 3.2)
  const x = -spread + Math.random() * spread * 2
  const y = 1.0 + radius + Math.random() * 3.4
  return new THREE.Vector3(x, y, z)
}
