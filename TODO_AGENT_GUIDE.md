# 3D Aim Lab 后续开发 TODO / Agent 指南

本文档用于指导后续 Agent 在迁移到 Vite 后继续开发当前 3D Aim Lab 项目。目标不是堆功能，而是把它从“能玩的 3D 射击网页”推进到“有训练价值、可持续扩展、可部署”的网页训练工具。

## 当前项目状态

- 当前入口是单文件 `index.html`。
- 已实现 Three.js 3D 场景、第一人称视角、准星、鼠标锁定、Raycaster 命中判定、目标生成、HUD、结算页、多个训练模式雏形。
- 当前适合继续验证玩法，但不适合长期扩展。迁到 Vite 后应拆分模块。

## 迁移到 Vite 的目标

建议使用原生 Vite 或 Vite + React。若没有明确 UI 框架需求，优先使用原生 Vite，避免引入过重结构。

推荐目录结构：

```txt
src/
  main.js
  styles/
    base.css
    hud.css
    menu.css
  game/
    constants.js
    state.js
    renderer.js
    arena.js
    camera.js
    input.js
    targets.js
    scoring.js
    particles.js
    modes.js
    loop.js
  ui/
    menu.js
    hud.js
    results.js
    settings.js
  storage/
    records.js
  audio/
    audio.js
public/
  sounds/
  textures/
```

模块职责：

- `renderer.js`：Three.js renderer、scene、camera 初始化和 resize。
- `arena.js`：训练场地、墙面、地面、网格、灯光。
- `camera.js`：yaw/pitch、视角重置、灵敏度换算。
- `input.js`：Pointer Lock、鼠标移动、左键射击、快捷键。
- `targets.js`：目标创建、移动、缩放、清理、对象复用。
- `scoring.js`：得分、命中率、连击、反应时间、训练统计。
- `modes.js`：训练模式定义和每种模式的生成/计分规则。
- `particles.js`：命中特效、射线、分数浮字。
- `records.js`：localStorage 历史记录和最佳成绩。

## 第一阶段：迁移与稳定

优先级最高。迁移后必须保证现有玩法不退化。

TODO：

- 将当前 `index.html` 拆成 Vite 项目。
- 保留现有视觉和功能，不在迁移阶段大改 UI。
- 把 Three.js 改为 npm 依赖，不再依赖 CDN。
- 修好构建路径，确保能部署到 GitHub Pages 和 Vercel。
- 保留单页应用形态，不引入多页面路由。
- 加基础错误提示：WebGL 不可用、Pointer Lock 被浏览器拦截、资源加载失败。

验收标准：

- `npm run dev` 可本地运行。
- `npm run build` 成功。
- `npm run preview` 可正常开始训练。
- 准星中心和 Raycaster 命中点一致。
- 切换所有模式不报错。

## 第二阶段：手感系统

这是最先影响体验的部分，优先做。

TODO：

- 将灵敏度从“低/中/高”改成滑条。
- 增加数值输入，例如 `0.1 - 5.0` 或内部映射到 yaw/pitch 速度。
- 支持在主界面设置视角位置，前移或后移视角。
- 限制视角左右转动角度，不要让视角看到身后
- 将“难度”按钮改为目标大小滑条，支持在主界面统一设置目标的大小，并且增加移动速度滑条，支持调整目标会移动的模式中的移动速度
- 增加准星设置：
  - 样式
  - 颜色
  - 大小
  - 厚度
  - 间距
  - 透明度
- 增加全屏按钮。
- 增加 `R` 快速重开。
- `Esc` 改为暂停菜单，不要直接退出本局。

验收标准：

- 调整灵敏度后立即生效。
- 准星设置保存到 localStorage。
- 重开不会残留上一局目标、粒子、计时器。

## 第三阶段：训练模式专业化

把当前模式从“名字不同”升级成“规则不同”。

建议模式（保留原有的“收缩挑战”）：

### Static Flick

- 单个目标随机出现。
- 命中后立刻刷新下一个。
- 核心统计：平均反应时间、最快反应时间、每分钟命中数。

### Gridshot 3D

- 固定 3D 网格中出现多个目标。
- 全部命中后刷新。
- 核心统计：命中率、每分钟命中数、连击。

### Threeshot

- 场上同一时间只会出现 3 个目标。
- 击中任意一个目标后会在随机位置刷新一个目标，确保场上一直存在三个目标。
- 核心统计：命中率、每分钟命中数、连击。

### Tracking

- 目标持续移动。
- 不应按“点击命中一次”计分，而应按准星持续覆盖时间计分。
- 左键按住时检测射线是否覆盖目标。
- 核心统计：跟枪覆盖率、最长连续覆盖时间。

### Target Switching

- 多个目标同时存在。
- 当前目标高亮，命中后切换到下一个。
- 命中非高亮目标可以不给分或扣连击。

### Depth Flick

- 目标随机出现在不同深度。
- 训练 3D 空间中的远近切换。
- 核心统计：近/中/远距离命中率。

验收标准：

- 每个模式有独立规则，不只是目标数量不同。
- 每个模式的结算页展示适合该模式的数据。
- 新模式应通过 `modes.js` 注册，不要散落 if/else 到各处。

## 第四阶段：统计与结算

训练工具的核心是反馈。

TODO：

- 结算页增加：
  - 最终得分
  - 命中率
  - 总射击
  - 总命中
  - 平均反应时间
  - 最快反应时间
  - 每分钟命中数
  - 最高连击
  - 评分等级 S/A/B/C
- 增加本局表现趋势：
  - 每 5 秒命中数
  - 每 5 秒命中率
  - 连击峰值

验收标准：

- 统计数据来自统一的 `scoring.js`，不要让 UI 自己算核心数据。
- 结束训练后数据稳定，不受粒子、目标清理影响。

## 第五阶段：本地记录和排行榜

用 localStorage

TODO：

- 每种模式、难度、时长保存最佳成绩。
- 保存最近 10 局记录。
- 菜单卡片显示该模式最佳分数。
- 结算页显示：
  - 是否刷新个人最佳
  - 比上次提升/下降多少
  - 最近成绩列表
- 提供清空本地记录按钮。

数据结构建议：

```js
{
  version: 1,
  best: {
    "grid:normal:60": {
      score: 1234,
      accuracy: 82,
      hits: 80,
      date: "2026-07-10T00:00:00.000Z"
    }
  },
  recent: [
    {
      mode: "grid",
      difficulty: "normal",
      duration: 60,
      score: 1234,
      accuracy: 82,
      hits: 80,
      shots: 98,
      avgReaction: 320,
      date: "2026-07-10T00:00:00.000Z"
    }
  ]
}
```

验收标准：

- localStorage 数据有版本号。
- 读取失败或数据损坏时能自动恢复默认数据。
- 不阻塞游戏循环。

## 第六阶段：性能与工程质量

当功能变多后必须做。

TODO：

- 目标对象池，减少频繁 `new Mesh` 和 dispose。
- 粒子对象池。
- 复用材质和几何体。
- 避免每帧创建大量 `Vector3`。
- 增加 FPS / frame time 显示开关。
- Resize、Pointer Lock、visibilitychange 都要处理。
- 页面失焦时自动暂停。

验收标准：

- 连续训练 10 分钟无明显内存增长。
- 快速重开 20 次无残留目标和重复事件监听。
- `npm run build` 无警告或只有可解释警告。

## 第七阶段：部署

TODO：

- 配置 Vite base path，兼容 GitHub Pages。
- Vercel 使用默认静态构建即可。
- 添加 `README.md`：
  - 项目介绍
  - 本地运行
  - 构建
  - 部署
  - 操作说明
- 可选：添加 GitHub Actions 自动部署到 GitHub Pages。

验收标准：

- GitHub Pages 可正常加载资源。
- Vercel 可正常开始训练。
- 刷新页面不 404。

## Agent 开发约束

后续 Agent 修改时应遵守：

- 不要一次性重写全部逻辑，按阶段小步提交。
- 不要在迁移阶段顺手大改玩法。
- 不要把模式逻辑散落在 UI 代码里。
- 不要让 UI 直接操作 Three.js 对象，应该通过 game 模块接口。
- 不要引入重型状态管理库，除非项目已经明显需要。
- 不要把历史记录、设置和运行中状态混在一个对象里。
- 修改射击、输入、相机、resize 后必须实际测试准星和命中点是否一致。

## 推荐开发顺序

1. 迁移到 Vite 并保持现有功能。
2. 拆分 `renderer / input / targets / scoring / ui`。
3. 修手感：灵敏度、准星、暂停、重开。
4. 做 localStorage 设置保存。
5. 做 localStorage 记录和最佳成绩。
6. 重写训练模式系统。
7. 升级结算统计。
8. 加音效和视觉反馈。
9. 做性能优化。
10. 完善 README 和部署。

## 最小可交付版本定义

迁移后第一个稳定版本至少应包含：

- Vite 工程结构。
- 模式能运行。
- 鼠标锁定和准星命中准确。
- 设置可保存。
- 每个模式有本地最佳成绩。
- 结算页显示核心数据。
- 可部署到 Vercel 或 GitHub Pages。

