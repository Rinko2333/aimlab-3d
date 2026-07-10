import { DEFAULT_SETTINGS, STORAGE_KEY } from './constants.js'

/**
 * 从 localStorage 读取设置，合并到默认值上
 */
export function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    const saved = JSON.parse(raw)
    return { ...DEFAULT_SETTINGS, ...saved }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

/**
 * 将设置保存到 localStorage
 */
export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // 静默失败（隐私模式等）
  }
}
