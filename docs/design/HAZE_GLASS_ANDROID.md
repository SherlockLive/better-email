# 毛玻璃（Haze 等价实现）与安卓 / Material 3 规范

> 背景：用户要求参考 <https://github.com/chrisbanes/haze>，在适当处加入毛玻璃，
> 并按安卓规范完善 UI 设计与交互动画。本文记录分析结论与落地方式。
> 本次改动是显式 redesign 要求，因此覆盖 `AGENTS.md` 中“默认避免
> glassmorphism”的一般规则；克制绿色、内容安静、三栏与设置独立面等其余规则不变。
> 用户明确要求：**不加入任何国风/中国传统装饰元素**（纹样、书法字、传统色点缀等），
> 只做安卓 / Material 3 操作规范与适当位置的毛玻璃，保持原有中性 + 绿色视觉语言。

## 1. Haze 是什么

Haze 是 Chris Banes 的 **Compose Multiplatform** 背景模糊库：

- `hazeSource` 把一块内容标记为被捕获的模糊源；
- `hazeBlur` / `hazeGlass` 在其上方的 chrome 上渲染模糊材质；
- Blur 材料分档：`ultraThin / thin / regular / thick`（模糊半径与色调浓度递增）；
- Glass 额外提供折射（refraction）、色调（tint）、高光（highlight）与边缘效果；
- 核心原则：**只模糊 chrome 层，不模糊内容本身**；模糊面积越小性能越好；
  文字必须在材质上有足够对比度。

## 2. 为什么不用 Haze 本体，而用 CSS 等价实现

Better Email 是 **Tauri 2 + React + Tailwind**，界面跑在系统 WebView 里
（安卓为 Chromium WebView），不是 Jetpack Compose。Haze 是 Compose 运行时库，
无法嵌入 WebView；强行引入等于重写 UI 层，不可行。

等价映射（`src/design-tokens.css` §12 + `src/styles/glass-android.css`）：

| Haze | CSS 等价 |
| --- | --- |
| `hazeSource` 捕获源 | 浏览器合成器自动取元素下方已绘制内容 |
| `hazeBlur` 材料分档 | `--ui-glass-filter-thin/regular/thick` = `backdrop-filter: blur(12/20/28px) saturate(160%)` |
| tint 色调 | `--ui-glass-tint-*`：`color-mix` 半透明表面色，档位越高越不透明 |
| highlight 高光 | `--ui-glass-highlight`：`inset 0 1px 0` 顶部高光 |
| 边缘 | `--ui-glass-border` 1px 半透明描边 |
| refraction 折射 | **无 CSS 等价物，明确省略**（不做 SVG 位移滤镜，避免性能与兼容风险） |
| 不支持时的降级 | `@supports` 之外即不透明 `--ui-surface`；`prefers-reduced-transparency` 同样回退不透明 |

深色模式只重映射 tint / border / highlight / shadow 令牌，不写组件级覆盖
（与现有 token 体系一致）。

## 3. 毛玻璃用在哪 / 不用在哪

用（浮动 chrome，内容从其下滚过或被其覆盖）：

- 移动端收件箱顶栏（改为悬浮于列表之上，滚动时邮件行从玻璃下穿过；
  搜索/筛选/同步状态通过 `:has()` 调整列表顶部留白）；
- 移动端阅读页顶栏（原本 sticky，改为玻璃）、设置根页顶栏（悬浮）；
- 邮箱抽屉（thick 材料，内层滚动区透明，透出被压暗的收件箱）；
- 写邮件 FAB（accent 色调的 thin 玻璃）、对话框（thick）与其遮罩（thin 模糊）；
- 菜单 / popover / 下拉 / 上下文菜单 / tooltip（regular）；
- toast / 撤销 snackbar（thick）；
- 写信浮层头部、格式工具栏、底部栏（regular）；
- 移动搜索框（嵌在顶栏玻璃内的 thin 层）。

不用（内容层，保持不透明与安静）：邮件列表行、阅读正文、设置内容、
桌面三栏（侧栏/列表/阅读区）、表单字段。桌面仅浮层（菜单/对话框/toast/
写信工具栏）获得玻璃，三栏布局不回退。

性能：模糊只落在小面积 chrome 上；顶栏/抽屉为整宽但高度有限；
对话框遮罩是唯一全屏模糊且为瞬时层。动画只动 `transform/opacity`
（及状态层的背景色），不动布局。

## 4. 安卓 / Material 3 对照

- **触控目标 ≥48dp**：移动顶栏图标、标题、阅读顶栏按钮、抽屉底部按钮、
  搜索清除按钮提升到 `--ui-control-height-touch-android: 48px`；
  列表行、设置行、FAB 原本已 ≥48。
- **形状**：FAB / toast 16px（`--ui-radius-fab`）、抽屉尾随角 16px、
  对话框 24px、选中指示与图标按钮 pill；内容行保持平直。
- **导航指示器**：抽屉选中项为 accent-soft pill + 描边，切换带过渡；
  筛选 tab 下划线保留中心生长的指示器语义。
- **State layer**：按压为半透明状态层（`--ui-state-layer-pressed`，
  accent 版用于抽屉行），hover 仅在 `hover:hover and pointer:fine` 时出现，
  不与触摸冲突；原有按压缩放（80ms）保留。
- **顶栏滚动**：M3 scroll-under——顶栏悬浮、内容从玻璃下滚动，
  安全区 `env(safe-area-inset-*)` 保留；FAB 避让底部安全区且列表底部留白。
- **字体层级**：沿用现有字阶（移动标题 20、发件人 16、正文 15），未改动。
- **深色模式**：令牌重映射，玻璃 tint 更深避免邮件内容“发光”。
- **无障碍**：玻璃 tint 不透明度 ≥62%（thin）至 90%（thick），
  正文文字对比度按不透明表面校准；`focus-visible` 描边在玻璃 chrome 上可见；
  `prefers-reduced-motion` 全局 kill switch 不变；
  `prefers-reduced-transparency` 回退不透明。

## 5. 交互动画

- 缓动：M3 emphasized——入场 `cubic-bezier(0.05,0.7,0.1,1)`（decelerate）、
  出场 `cubic-bezier(0.3,0,0.8,0.15)`（accelerate）；
  `--ui-ease-standard` 本就是 M3 standard `cubic-bezier(0.2,0,0,1)`。
- 时长：按压 80ms / 微反馈 120ms / 表面 180ms / 指示器 220ms /
  屏幕与对话框 300ms（`--ui-motion-screen`），均在 150–350ms 区间内分工。
- 屏幕切换：既有 shared-axis（阅读/设置从尾随侧滑入 16px + 淡入，
  WAAPI 可中断）保留；抽屉滑入与遮罩淡入保留。
- 新增：对话框入场（上移 12px + 0.96→1 缩放 + 淡入，origin 居中）、
  遮罩淡入、FAB 入场（上移 16px + 缩放）、toast 出场改 accelerate、
  抽屉选中 pill 与列表行按压/选中过渡、玻璃 chrome 背景/阴影过渡。
- 菜单/popover 进出场沿用既有 `transientMenuMotion`（锚点 origin、
  位移 3px + 0.985 缩放），与玻璃材质叠加无冲突。

## 6. 验证与限制

- 契约测试：`cssContract`（无死令牌/层级/重复声明）与 `motionContract`
  （无字面时长、reduced-motion）必须通过；新令牌全部被真实消费。
- 截图：移动 390×844 与桌面 1440×900、浅/深色各一张，确认玻璃透出背景、
  文字可读、布局无破裂（见交付说明中的截图路径）。
- 限制：本环境无法构建 APK（需 Android SDK + Rust 工具链的机器上执行
  `tauri android build`）；WebView 的 `backdrop-filter` 在安卓 Chromium
  WebView 上可用，老旧 WebView 自动走不透明降级。
