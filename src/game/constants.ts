import type { Settings } from '../types'

export const SENSITIVITY_BASE = 0.0022

export const YAW_LIMIT = 1.05

export const CROSSHAIR_STYLES = [
  { id: 'cross', label: '十字' },
  { id: 'dot', label: '圆点' },
  { id: 'circle', label: '圆环' },
  { id: 't', label: 'T 形' },
] as const

export const CROSSHAIR_COLORS = [
  '#00d9ff', '#22c55e', '#ef4444', '#f59e0b', '#e8eef7', '#ff3d81',
] as const

export const DURATIONS = [30, 60, 120, 0] as const

export const ENDLESS_MISS_LIMIT = 5
export const ENDLESS_MAX_TARGETS = 6

export const DEFAULT_SETTINGS: Settings = {
  mode: 'grid',
  duration: 60,

  sensitivity: 1.0,
  targetSize: 0.50,
  targetSpeed: 1.5,
  cameraDistance: 7.6,

  crosshairColor: '#00d9ff',
  crosshairStyle: 'cross',
  crosshairSize: 14,
  crosshairThickness: 2,
  crosshairGap: 4,
  crosshairOpacity: 100,

  showFps: false,

  sfxVolume: 0.5,
  bgmVolume: 0.3,
  soundEnabled: true,
}

// 目标活动边界
export const ARENA_BOUNDS = {
  x: 7.4,
  yMin: 0.9,
  yMax: 5.3,
  zMin: -13,
  zMax: -2.3,
}

// 计分公式系数
export const SCORING = {
  BASE_SCORE: 10,
  SIZE_BONUS_REF: 0.8,
  SIZE_BONUS_MULT: 20,
  COMBO_BONUS_PER: 2,
  COMBO_BONUS_MAX: 50,
  SHRINK_BONUS_MULT: 22,
}

// 粒子系统参数
export const PARTICLES = {
  HIT_BURST_COUNT: 18,
  HIT_BURST_MIN_SPEED: 2,
  HIT_BURST_MAX_SPEED: 6,
  HIT_BURST_MIN_SIZE: 0.045,
  HIT_BURST_MAX_SIZE: 0.085,
  HIT_BURST_MIN_LIFE: 0.55,
  HIT_BURST_MAX_LIFE: 0.9,
  HIT_BURST_LIFE_RANGE: 0.35,
  SPRITE_LIFE: 0.8,
  SPRITE_SCALE: 1.2,
  MUZZLE_LIFE: 0.08,
  GRAVITY: 3.2,
  MUZZLE_LENGTH: 15,
}

// 反应时间记录上限（滑动窗口）
export const REACTION_TIMES_MAX = 100

// 统计通知节流间隔（秒）
export const STATS_NOTIFY_INTERVAL = 0.1

export const STORAGE_KEY = 'aimlab3d_settings'

export const RECORDS_KEY = 'aimlab3d_records'

export const RECORDS_VERSION = 1
