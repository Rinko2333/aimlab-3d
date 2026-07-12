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

export const STORAGE_KEY = 'aimlab3d_settings'

export const RECORDS_KEY = 'aimlab3d_records'

export const RECORDS_VERSION = 1
