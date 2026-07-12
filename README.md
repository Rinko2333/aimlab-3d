# AimLab 3D

三维射击训练应用，基于 Three.js + React + TypeScript + Vite + Electron。

在 3D 训练场中进行瞄准训练，支持 7 种专业化训练模式、实时统计、评分等级、本地记录排行。

## 技术栈

- **Vite 5** — 构建工具
- **React 18** — UI 层
- **TypeScript** — 类型安全
- **Three.js 0.160** — 3D 渲染（npm 依赖，不依赖 CDN）
- **Electron** — 桌面应用打包

## 本地运行

```bash
npm install
npm run dev
```

打开浏览器访问 `http://localhost:5173`。

## Electron 开发

```bash
npm run electron:dev    # 开发模式（同时启动 Vite 和 Electron）
npm run electron        # 启动 Electron（需先运行 npm run dev）
```

## 构建

```bash
npm run build           # 输出到 dist/（网页版本）
npm run preview         # 本地预览构建结果
```

## 打包桌面应用

```bash
npm run build           # 先构建 Vite 项目
electron-packager . AimLab3D --platform=win32 --arch=x64 --out=release --icon=build/icon.ico --overwrite
```

打包产物位于 `release/AimLab3D-win32-x64/` 目录，直接运行 `AimLab3D.exe` 即可启动应用。

## 部署

### GitHub Pages

1. Fork 或推送到 GitHub 仓库
2. 进入仓库 Settings → Pages → Source → GitHub Actions
3. 推送到 `main` 分支即可自动部署（需仓库已启用 Actions）
4. 部署完成后访问 `https://<用户名>.github.io/<仓库名>/`

> 项目使用 `base: './'` 相对路径，无需修改配置即可部署到任意子路径。

### Vercel

1. 导入 GitHub 仓库到 Vercel
2. Framework Preset 选择 Vite
3. 部署即可，无需额外配置

## 操作说明

| 操作 | 按键 |
|------|------|
| 瞄准 | 鼠标移动 |
| 射击 | 左键点击 |
| 暂停 | Esc |
| 快速重开 | R |
| FPS 开关 | F3 |

> Tracking 模式：按住左键追踪目标，不是点击射击。

## 训练模式

| 模式 | 说明 |
|------|------|
| Static Flick | 单目标随机出现，命中后刷新，考验甩枪速度 |
| Gridshot 3D | 6 目标 3D 网格，全部命中后刷新 |
| Threeshot | 始终 3 个目标，命中一个刷新一个 |
| Tracking | 移动目标，左键按住追踪，按覆盖率计分 |
| Target Switching | 5 目标，只有高亮目标计分 |
| Depth Flick | 目标随机出现在不同深度，训练远近切换 |
| 收缩挑战 | 靶球持续缩小消失，手要够快 |

## 设置

所有设置自动保存到 localStorage：

- 灵敏度（0.1–5.0）
- 目标大小（0.20–0.90）
- 移动速度（0–4.0，影响移动模式）
- 视角位置（5.0–10.0，前移/后移相机）
- 训练时长（30s / 60s / 120s）
- 准星：样式 / 颜色 / 大小 / 厚度 / 间距 / 透明度

## 项目结构

```
src/
  main.tsx              React 入口
  App.tsx               屏幕状态管理 + 引擎生命周期
  types/
    index.ts            TypeScript 类型定义
  styles/
    base.css            CSS 变量、reset、容器
    menu.css            菜单、模式卡片、设置
    hud.css             HUD、准星、暂停菜单
    results.css         结算页
  game/
    constants.ts        常量、默认设置
    state.ts            游戏状态工厂
    utils.ts            工具函数
    renderer.ts         WebGL 初始化 + resize
    arena.ts            训练场地构建
    camera.ts           yaw/pitch / 视角重置
    input.ts            事件监听（鼠标/键盘/指针锁定）
    targets.ts          目标生成/移动/缩放/对象池
    scoring.ts          射击/命中/计分/统计
    particles.ts        命中特效/射线/分数浮字/对象池
    modes.ts            7 种训练模式注册表
    engine.ts           GameEngine 类（编排所有模块）
    settings.ts         localStorage 设置读写
    records.ts          localStorage 历史记录
  ui/
    Menu.tsx            模式选择 + 设置
    HUD.tsx             实时统计 + FPS
    Results.tsx         结算页（评分等级/趋势图/记录）
    Crosshair.tsx       SVG 准星
    Countdown.tsx       倒计时
    PauseMenu.tsx       暂停菜单

electron/
  main.cjs              Electron 主进程

build/
  icon.ico              应用图标

scripts/
  generate-icon.cjs     图标生成脚本
```

## License

MIT
