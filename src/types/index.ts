import * as THREE from 'three'

export type GameScreen = 'menu' | 'countdown' | 'playing' | 'paused' | 'results'

export interface Settings {
  mode: string
  duration: number
  sensitivity: number
  targetSize: number
  targetSpeed: number
  cameraDistance: number
  crosshairColor: string
  crosshairStyle: string
  crosshairSize: number
  crosshairThickness: number
  crosshairGap: number
  crosshairOpacity: number
  showFps: boolean
  sfxVolume: number
  bgmVolume: number
  soundEnabled: boolean
}

export interface DepthStats {
  near: number
  mid: number
  far: number
}

export interface TimelineEntry {
  interval: number
  hits: number
  shots: number
  accuracy: number
  trackingCoverage?: number
}

export interface GameState {
  playing: boolean
  paused: boolean
  targets: Target[]
  particles: Particle[]
  score: number
  hits: number
  shots: number
  combo: number
  maxCombo: number
  reactionTimes: number[]
  startTime: number
  pauseTime: number
  timeLeft: number
  elapsedTime: number
  lastSpawn: number
  isHolding: boolean
  trackingOnTarget: number
  trackingTotalTime: number
  trackingCurrentStreak: number
  trackingLongestStreak: number
  trackingOnTargetFrame: boolean
  depthHits: DepthStats
  depthShots: DepthStats
  timeline: TimelineEntry[]
  _timelineInterval: number
  _timelineLastHits: number
  _timelineLastShots: number
  _timelineLastTrackingOn: number
  _timelineLastTrackingTotal: number
  endlessMisses?: number
  endlessLevel?: number
  endlessGameOver?: boolean
  endlessStartTime?: number
  accuracy?: number
}

export interface Target {
  group: THREE.Group
  body: THREE.Mesh
  core: THREE.Mesh
  ring: THREE.Mesh
  bodyMat: THREE.MeshStandardMaterial
  coreMat: THREE.MeshStandardMaterial
  ringMat: THREE.MeshBasicMaterial
  radius: number
  maxRadius: number
  born: number
  life: number
  hit: boolean
  expired: boolean
  shrinkStart: number | null
  velocity: THREE.Vector3
  type: 'normal' | 'tracking'
  active: boolean
  _missCounted?: boolean
}

export interface Particle {
  mesh: THREE.Mesh | THREE.Line | THREE.Sprite
  _item?: {
    line?: THREE.Line
    geo?: THREE.BufferGeometry
    mat?: THREE.Material
    sprite?: THREE.Sprite
    canvas?: HTMLCanvasElement
    ctx2d?: CanvasRenderingContext2D
    texture?: THREE.CanvasTexture
  }
  velocity: THREE.Vector3
  life: number
  maxLife: number
  isSprite?: boolean
  mat?: THREE.MeshBasicMaterial
}

export interface Ctx {
  canvas: HTMLCanvasElement
  raycaster: THREE.Raycaster
  center: THREE.Vector2
  clock: THREE.Clock
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  targetGroup: THREE.Group
  particleGroup: THREE.Group
  yaw: number
  pitch: number
  lastFrame: number
  roomMaterials: {
    floor?: THREE.MeshStandardMaterial
  }
  cameraDistance?: number
  isHolding?: boolean
  _handlers?: Record<string, EventListener>
}

export interface ModeApi {
  spawnRandom(opts?: TargetSpawnOpts): void
  spawnAt(pos: THREE.Vector3, opts?: TargetSpawnOpts): void
  clearAll(): void
  aliveCount(): number
  setActive(t: Target, active: boolean): void
}

export interface TargetSpawnOpts {
  size?: number
  life?: number
  shrinkStart?: number
  type?: 'normal' | 'tracking'
  velocity?: THREE.Vector3
}

export interface ValidateHitResult {
  score: boolean
  remove: boolean
}

export interface HudExtra {
  label: string
  value: string
}

export interface ModeStat {
  label: string
  value: number | string
  color?: string
}

export interface Mode {
  id: string
  icon: string
  title: string
  desc: string
  init?: (ctx: Ctx, state: GameState, settings: Settings, api: ModeApi) => void
  onTick?: (ctx: Ctx, state: GameState, settings: Settings, now: number, dt: number, api: ModeApi) => void
  onShoot?: (ctx: Ctx, state: GameState, settings: Settings) => void
  validateHit?: (ctx: Ctx, state: GameState, settings: Settings, t: Target) => ValidateHitResult
  onHit?: (ctx: Ctx, state: GameState, settings: Settings, t: Target, api: ModeApi) => void
  hudExtra?: (state: GameState) => HudExtra | null
  resultStats?: (state: GameState) => ModeStat[]
}

export interface StatsUpdate {
  score: number
  hits: number
  shots: number
  combo: number
  accuracy: number
  timeLeft: number
  maxCombo: number
  modeExtra: HudExtra | null
  fps?: number
}

export interface FinalStats {
  score: number
  accuracy: number
  hits: number
  shots: number
  maxCombo: number
  avgReaction: number
  fastestReaction: number
  hitsPerMinute: number
  grade: string
  trackingCoverage: number
  timeline: TimelineEntry[]
  modeStats: ModeStat[]
  mode: string
  duration: number
}

export interface EngineCallbacks {
  onStatsUpdate?: (stats: StatsUpdate) => void
  onCountdown?: (value: number | string | null) => void
  onGameStart?: () => void
  onGameEnd?: (finalStats: FinalStats) => void
  onHit?: () => void
  onPointerLockChange?: (locked: boolean) => void
  onPause?: () => void
  onResume?: () => void
  onExitToMenu?: () => void
  onError?: (msg: string) => void
  onSettingsChange?: (settings: Settings) => void
}

export interface RecordEntry {
  mode: string
  duration: number
  score: number
  accuracy: number
  hits: number
  shots: number
  avgReaction: number
  fastestReaction: number
  hitsPerMinute: number
  maxCombo: number
  grade: string
  date: string
}

export interface BestRecord {
  score: number
  accuracy: number
  hits: number
  grade: string
  date: string
}

export interface Records {
  version: number
  best: Record<string, BestRecord>
  recent: RecordEntry[]
}

export interface RecordInfo {
  isBest: boolean
  delta: number
  prevBest: BestRecord | undefined
}
