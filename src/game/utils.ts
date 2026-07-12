import * as THREE from 'three'

export function disposeObject(obj: THREE.Object3D): void {
  obj.traverse?.(child => {
    if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose()
    if ((child as THREE.Mesh).material) {
      if ((child as THREE.Mesh).material instanceof THREE.Material) {
        if ((child as THREE.Mesh).material.map) (child as THREE.Mesh).material.map.dispose()
        ;(child as THREE.Mesh).material.dispose()
      }
    }
  })
  if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose()
  if ((obj as THREE.Mesh).material) {
    if ((obj as THREE.Mesh).material instanceof THREE.Material) {
      if ((obj as THREE.Mesh).material.map) (obj as THREE.Mesh).material.map.dispose()
      ;(obj as THREE.Mesh).material.dispose()
    }
  }
}

export function randomTargetPosition(radius: number): THREE.Vector3 {
  const z = -12 + Math.random() * 9.2
  const spread = THREE.MathUtils.mapLinear(z, -12, -2.8, 6.8, 3.2)
  const x = -spread + Math.random() * spread * 2
  const y = 1.0 + radius + Math.random() * 3.4
  return new THREE.Vector3(x, y, z)
}

export function randomDepthPosition(radius: number): THREE.Vector3 {
  const zone = Math.floor(Math.random() * 3)
  let z: number
  switch (zone) {
    case 0: z = -3 - Math.random() * 3; break
    case 1: z = -6 - Math.random() * 4; break
    case 2: z = -10 - Math.random() * 3; break
    default: z = -6
  }
  const spread = THREE.MathUtils.mapLinear(z, -13, -3, 4.5, 7.5)
  const x = -spread + Math.random() * spread * 2
  const y = 1.0 + radius + Math.random() * 3.4
  return new THREE.Vector3(x, y, z)
}
