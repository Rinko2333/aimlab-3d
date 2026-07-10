import * as THREE from 'three'

/**
 * 初始化 Three.js renderer、scene、camera 和辅助对象
 * @param {Object} ctx - 共享上下文对象（会被原地修改）
 * @param {HTMLCanvasElement} canvas
 */
export function initRenderer(ctx, canvas) {
  ctx.canvas = canvas
  ctx.raycaster = new THREE.Raycaster()
  ctx.center = new THREE.Vector2(0, 0)
  ctx.clock = new THREE.Clock()

  ctx.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  ctx.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  ctx.renderer.setSize(window.innerWidth, window.innerHeight, true)
  ctx.renderer.outputColorSpace = THREE.SRGBColorSpace

  ctx.scene = new THREE.Scene()
  ctx.scene.background = new THREE.Color(0x090d13)
  ctx.scene.fog = new THREE.Fog(0x090d13, 8, 26)

  ctx.camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 80)
  ctx.camera.position.set(0, 1.65, 7.6)
  ctx.camera.rotation.order = 'YXZ'

  ctx.targetGroup = new THREE.Group()
  ctx.particleGroup = new THREE.Group()
  ctx.scene.add(ctx.targetGroup, ctx.particleGroup)

  // 灯光
  const hemi = new THREE.HemisphereLight(0x9bdcff, 0x18202b, 1.7)
  ctx.scene.add(hemi)
  const key = new THREE.DirectionalLight(0xffffff, 2.1)
  key.position.set(4, 8, 6)
  ctx.scene.add(key)
  const rim = new THREE.PointLight(0x00d9ff, 18, 22)
  rim.position.set(-5, 4, 4)
  ctx.scene.add(rim)

  ctx.yaw = 0
  ctx.pitch = 0
  ctx.lastFrame = 0
  ctx.roomMaterials = {}
}

/**
 * 处理窗口 / 容器尺寸变化
 */
export function handleResize(ctx) {
  const w = ctx.canvas.clientWidth || window.innerWidth
  const h = ctx.canvas.clientHeight || window.innerHeight
  if (!ctx.renderer) return
  ctx.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  ctx.renderer.setSize(w, h, true)
  ctx.camera.aspect = w / h
  ctx.camera.updateProjectionMatrix()
}
