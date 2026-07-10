/**
 * 训练模式定义
 */
export const MODES = [
  { id: 'grid',     icon: '◎', title: '网格射击', desc: '6个 3D 靶球同时出现，全部命中后刷新' },
  { id: 'flick',    icon: '⚡', title: '快速反应', desc: '单个靶球随机出现，考验甩枪速度' },
  { id: 'tracking', icon: '~', title: '追踪目标', desc: '移动靶球，持续命中加分' },
  { id: 'precise',  icon: '⊕', title: '精准射击', desc: '更小靶球，考验中心点控制' },
  { id: 'speed',    icon: '⏱', title: '限时爆发', desc: '60秒内尽可能多命中' },
  { id: 'spiders',  icon: '◇', title: '收缩挑战', desc: '靶球会缩小消失，手要快' },
]

/**
 * 难度配置
 */
export const DIFFICULTIES = {
  easy:   { label: '简单', targetSize: 0.82, spawnRate: 1200, targetSpeed: 1.1, life: 3400 },
  normal: { label: '普通', targetSize: 0.58, spawnRate: 1000, targetSpeed: 1.8, life: 2400 },
  hard:   { label: '困难', targetSize: 0.42, spawnRate: 820,  targetSpeed: 2.5, life: 1700 },
  insane: { label: '噩梦', targetSize: 0.30, spawnRate: 620,  targetSpeed: 3.2, life: 1150 },
}

/**
 * 默认设置
 */
export const DEFAULT_SETTINGS = {
  mode: 'grid',
  difficulty: 'normal',
  crosshairColor: '#00d9ff',
  crosshairStyle: 'cross',
  crosshairSize: 14,
  duration: 60,
  sensitivity: 0.0022,
}

/**
 * 难度分数倍率
 */
export const DIFFICULTY_MULTIPLIERS = {
  easy: 1,
  normal: 1.5,
  hard: 2.5,
  insane: 4,
}
