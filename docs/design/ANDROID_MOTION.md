# 安卓高级动画研究与本项目落地

参考仓库：[mime-mob/AndroidAdvanceAnimation](https://github.com/mime-mob/AndroidAdvanceAnimation)

## 1. 参考仓库覆盖了什么

这是一个 2017 年前后的 Android 动画教学仓库，使用旧的 `android.support` 和
Gradle 2.x 配置，但动画模型本身仍然有参考价值：

| 类型 | 参考实现 | 核心机制 |
| --- | --- | --- |
| 补间动画 | `TweenActivity`、`res/anim/tween_*.xml` | alpha / scale / translate / rotate，只能作用于 View 的绘制结果 |
| 逐帧动画 | `FrameActivity` | 用一组 drawable 按时间播放，类似传统帧动画 |
| 属性动画 | `PropertyActivity`、`common-anim-lib/animator/*` | `ValueAnimator` / `ObjectAnimator`，可驱动任意属性与插值器 |
| 圆形揭示 | `CircularRevealActivity` | `ViewAnimationUtils.createCircularReveal(view, cx, cy, r0, r1)` |
| Activity 转场 | `ActivityTransitionActivity`、`Activity2`、`CActivity` | `overridePendingTransition`、`Explode`、`Slide`、`Fade` |
| 共享元素 | `BActivity`、`DActivity`、`DetailActivity` | `ActivityOptions.makeSceneTransitionAnimation` + `Pair` 命名共享元素 |
| 矢量动画 | `AnimatedVectorActivity`、`res/drawable/avd_*.xml` | AnimatedVectorDrawable：路径 morph、trim path、状态切换 |
| 自定义 Path | `common-anim-lib/pathview`、`trimpathview`、`pathmorphingview` | `PathMeasure` 分段绘制、SVG path 解析、逐段路径变形 |
| 插值器 | `common-anim-lib/interpolator` | linear / accelerate / decelerate / overshoot / bounce / PathInterpolator |
| 列表/本地活动 | `DActivity`、`daItem`、`RVAdapter` | RecyclerView 场景共享元素转场 |

可迁移到 Tauri + React WebView 的原则：

1. 动效表达状态变化，不装饰界面；优先 transform / opacity / clip-path。
2. 只动正在变化的 chrome，不整屏做重动画。
3. 时长分层：按压约 80ms、状态反馈约 120ms、常规切换约 180–300ms。
4. 尊重 `prefers-reduced-motion`，无动画路径必须仍然可用。
5. 共享元素只在能明确对应“来源—目的地”的对象上使用，且动画结束后必须交还真实 DOM。

## 2. 本次落地的动效

| 参考技术 | 本项目实现 | 位置 |
| --- | --- | --- |
| CircularReveal | 主题切换时用 View Transition API 的 `clip-path: circle()` 从被按下的主题按钮圆形揭示新配色 | `src/app/themeReveal.ts`、`AppearanceSettings.tsx`、`styles/android-motion.css` |
| 共享元素转场 | 图片预览从邮件正文缩略图位置克隆到全屏图片位置，再交还真实图片 | `useImagePreview.ts`、`ImagePreviewOverlay.tsx`、`styles/android-motion.css` |
| AnimatedVectorDrawable 状态变化 | 会话星标切换时 SVG 星形做一次克制的缩放脉冲，配合填充状态变化 | `ThreadReaderList.tsx`、`styles/android-motion.css` |
| Material Ripple | 移动端触摸/笔输入的按压点墨水扩散，由控件裁剪并在动画结束后清理 | `src/app/androidRipple.ts`、`styles/android-motion.css` |
| Activity 转场 / Slide / Fade | 既有 shared-axis（阅读页/设置页滑入 + 淡入）、菜单锚点缩放、对话框上移缩放、toast 进出场继续保留 | `useSurfaceMotion.ts`、`transientMenuMotion.ts`、Fade 转场 |
| PathInterpolator | 既有 M3 standard / emphasized 等 `cubic-bezier()` 令牌，新增动画复用 `--ui-ease-emphasized-decelerate` 与 `--ui-ease-standard` | `design-tokens.css` |
| 属性动画 / ValueAnimator | 既有 CSS 状态层、WAAPI 入场与尺寸/透明度反馈；本次不重复叠加数值计数动画 | `shared-motion.css`、`glass-android.css` |

## 3. 取舍

未直接搬入的动画：

- **PathView / TrimPath / SVG morph**：项目图标统一来自 Tabler 图标库，没有可复用的
  自有 SVG 路径资源；为做描边绘制而重写图标路径，会偏离图标契约与体积预算。
- **逐帧动画**：连续加载态已经由 `--ui-animation-spinner` 统一驱动；逐帧位图/路径
  序列既增加包体，也容易出现不同刷新率下的节奏不一致。
- **Explode 转场**：桌面三栏和移动端全屏栈的语义是“从列表进入阅读”，shared-axis
  更符合层级关系；Explode 会让邮件内容看起来像被炸开，干扰阅读任务。
- **弹跳/过冲插值器**：设计规范明确避免 springy / exaggerated scale；只保留一次
  轻微星标脉冲，其余仍使用 M3 standard / emphasized。

## 4. 验证要点

- 无 View Transitions 或拦截 `startViewTransition` 时，主题仍立即切换。
- 图片预览动画结束、取消、组件卸载时克隆节点会被删除，真实图片恢复显示。
- 涟漪只响应移动端触摸/笔输入，鼠标、禁用控件和 reduced-motion 不产生墨水。
- 所有动画只在 `transform`、`opacity`、`clip-path` 上工作，不改变布局。
- 既有 `cssContract` / `motionContract` 的“无字面时长、无死令牌、reduced-motion 总开关”
  约束继续成立。
