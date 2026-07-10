# AimLab 3D — 项目记忆

## 项目概述
3D 射击训练网页工具，基于 Three.js + React + Vite。从单文件 index.html 迁移而来。

## 技术栈
- Vite 5 + React 18 + Three.js 0.160（npm 依赖）
- 纯 JS 游戏模块 + React UI 层，通过 GameEngine 回调接口通信

## 架构
- `src/game/engine.js` — GameEngine 类，编排所有游戏逻辑，通过 callbacks 与 React 通信
- `src/game/` 其他模块 — 纯函数，接收 (ctx, state, settings, ...) 参数
- `src/ui/` — React 组件，通过 props 接收数据和回调
- `src/App.jsx` — 屏幕状态管理（menu/countdown/playing/results）

## 开发约定
- 包管理器：npm
- Git 分支：main
- 不使用 React.StrictMode（避免 GameEngine 双重初始化）
- 游戏逻辑不直接操作 DOM，通过回调通知 React
- 遵循 TODO_AGENT_GUIDE.md 的分阶段开发计划

## 开发进度
- [x] Phase 1: Vite 迁移（2026-07-10 完成）
- [ ] Phase 2: 手感系统
- [ ] Phase 3: 训练模式专业化
- [ ] Phase 4: 统计与结算
- [ ] Phase 5: 本地记录和排行榜
- [ ] Phase 6: 视觉和音效反馈
- [ ] Phase 7: 性能与工程质量
- [ ] Phase 8: 部署
