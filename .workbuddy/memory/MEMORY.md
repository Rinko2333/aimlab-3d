# AimLab 3D — 项目记忆

## 项目概述
3D 射击训练网页工具，基于 Three.js + React + Vite。从单文件 index.html 迁移而来。

## 技术栈
- Vite 5 + React 18 + Three.js 0.160（npm 依赖）
- 纯 JS 游戏模块 + React UI 层，通过 GameEngine 回调接口通信

## 架构
- `src/game/engine.js` — GameEngine 类，编排所有游戏逻辑，通过 callbacks 与 React 通信
- `src/game/modes.js` — 模式注册表，每个模式定义 init/onTick/onShoot/validateHit/onHit/resultStats 钩子
- `src/game/` 其他模块 — 纯函数，接收 (ctx, state, settings, ...) 参数
- `src/ui/` — React 组件，通过 props 接收数据和回调
- `src/App.jsx` — 屏幕状态管理（menu/countdown/playing/paused/results）

## 开发约定
- 包管理器：npm
- Git 分支：main
- 不使用 React.StrictMode（避免 GameEngine 双重初始化）
- 游戏逻辑不直接操作 DOM，通过回调通知 React
- 遵循 TODO_AGENT_GUIDE.md 的分阶段开发计划

## 开发进度
- [x] Phase 1: Vite 迁移（2026-07-10 完成）
- [x] Phase 2: 手感系统（2026-07-10 完成）
- [x] Phase 3: 训练模式专业化（2026-07-10 完成）
- [x] Phase 4: 统计与结算（2026-07-10 完成）
- [x] Phase 5: 本地记录和排行榜（2026-07-10 完成）
- [ ] Phase 6: 视觉和音效反馈
- [ ] Phase 7: 性能与工程质量
- [ ] Phase 8: 部署

## Phase 2+3 关键设计
- 难度系统已移除，改为目标大小滑条 + 移动速度滑条
- 灵敏度滑条 0.1-5.0，内部乘以 SENSITIVITY_BASE (0.0022)
- 视角左右限制 ±YAW_LIMIT (1.05 rad ≈ 60°)
- 准星用 SVG 渲染，支持大小/厚度/间距/透明度/颜色/样式
- 设置保存到 localStorage (key: aimlab3d_settings)
- 7 个模式：flick/grid/threeshot/tracking/switching/depth/spiders
- Tracking 模式用按住检测覆盖率，不用点击射击
- Switching 模式高亮当前目标，命中非高亮目标断连击
- Depth 模式按近/中/远追踪命中率
- Esc 暂停（不退出），R 重开，失焦自动暂停
