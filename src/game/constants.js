/**
 * 灵敏度基础值（内部 yaw/pitch 乘数）
 * 滑条值 0.1–5.0 会乘以这个基数
 */
export const SENSITIVITY_BASE = 0.0022

/**
 * 视角左右限制（弧度），约 ±60°
 */
export const YAW_LIMIT = 1.05

/**
 * 准星可选样式
 */
export const CROSSHAIR_STYLES = [
  { id: 'cross', label: '十字' },
  { id: 'dot', label: '圆点' },
  { id: 'circle', label: '圆环' },
  { id: 't', label: 'T 形' },
]

/**
 * 准星预设颜色
 */
export const CROSSHAIR_COLORS = [
  '#00d9ff', '#22c55e', '#ef4444', '#f59e0b', '#e8eef7', '#ff3d81',
]

/**
 * 训练时长选项
 */
export const DURATIONS = [30, 60, 120, 0]

/**
 * 无尽模式遗漏上限
 */
export const ENDLESS_MISS_LIMIT = 5
export const ENDLESS_MAX_TARGETS = 6

/**
 * 默认设置
 * — 灵敏度: 0.1–5.0 滑条，1.0 = 默认
 * — 目标大小: 0.20–0.90 滑条，0.50 = 默认
 * — 目标速度: 0–4 滑条（仅影响移动模式），1.5 = 默认
 * — 视角位置: 5.0–10.0 滑条（相机 Z 轴），7.6 = 默认
 */
export const DEFAULT_SETTINGS = {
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

  // 音效
  sfxVolume: 0.5,
  bgmVolume: 0.3,
  soundEnabled: true,
}

/**
 * settings 在 localStorage 中的 key
 */
export const STORAGE_KEY = 'aimlab3d_settings'

/**
 * 历史记录在 localStorage 中的 key
 */
export const RECORDS_KEY = 'aimlab3d_records'

/**
 * 历史记录数据版本号（用于数据迁移）
 */
export const RECORDS_VERSION = 1
