# Birdora · Liquid Glass 风格改造方案

> 参考来源：[rdev/liquid-glass-react](https://github.com/rdev/liquid-glass-react)（5.1k star，Apple iOS 26 液态玻璃的 Web 复刻）
> 状态：分阶段实施中。自绘 Dock、首页/日记/“我的”及认证控件已采用相应视觉 token；iOS/Android 真机的模糊性能与降级表现仍需发布前验证。

## 一、liquid-glass-react 的实现拆解

它的"液态玻璃"由 4 层技术叠加：

| 层 | 技术 | 作用 | 关键参数 |
|---|---|---|---|
| 1. 折射层 | SVG filter（feImage 置换贴图 + feDisplacementMap 三通道分离） | 边缘扭曲折射 + 色散（红绿蓝错位） | displacementScale=70, aberrationIntensity=2 |
| 2. 模糊层 | `backdrop-filter: blur(4~24px) saturate(140%)` | 磨砂透底、提色 | blur 基准 ×32px，饱和度 140% |
| 3. 玻璃边层 | inset box-shadow + 随鼠标角度旋转的白色渐变描边 | 玻璃厚度感、高光 | `0 0 0 0.5px rgba(255,255,255,0.5) inset` + 135° 白渐变（透明→0.4→0.6→透明） |
| 4. 弹性交互层 | JS 鼠标跟踪 → translate/scale 变形 | "液态"果冻感 | elasticity=0.15，按下 scale(0.96)，transition 0.2s ease-out |

外投影统一为 `0 12px 40px rgba(0,0,0,0.25)`，圆角默认全圆（999px 胶囊）。

## 二、小程序可行性评估

| 技术 | 小程序（WebView 渲染）支持 | 结论 |
|---|---|---|
| SVG feDisplacementMap 折射/色散 | ❌ 无内联 SVG、无 `filter: url()` | **放弃**。用"玻璃边层"加强补偿厚度感（原库在 Firefox 也是这么降级的） |
| `backdrop-filter: blur+saturate` | ⚠️ iOS（WKWebView）OK；Android 新版 XWeb 内核 OK；**Skyline 渲染不支持**；开发者工具渲染与真机有差异 | **可用，但必须真机验证**，并准备降级（提高背景不透明度） |
| `mix-blend-mode` 高光叠加 | ⚠️ 支持不稳 | 不依赖混合模式，直接用 rgba 白渐变叠加 |
| inset box-shadow / 线性渐变 / 大圆角 | ✅ 完全支持 | 直接用，这是质感的主力 |
| 鼠标弹性跟踪 | ❌ 移动端无鼠标 | 换成 `hover-class` 按压 `scale(0.96)` + `transition 0.2s ease-out`，保留"果冻"反馈 |

**一条铁律**：玻璃后面必须有内容可"透"。当前页面背景是纯色 `#f7f8f7`，玻璃放上去等于白卡片。所以方案必须同时改背景层。

## 三、设计 Token（写入 App.vue 全局类）

沿用绿色主色系，新增以下全局类：

```css
/* 浅色玻璃卡片 —— 替代现有白底卡片 */
.glass-card {
	position: relative;
	border-radius: 28rpx;
	background: linear-gradient(135deg, rgba(255, 255, 255, 0.55), rgba(255, 255, 255, 0.25));
	backdrop-filter: blur(24px) saturate(150%);
	-webkit-backdrop-filter: blur(24px) saturate(150%);
	box-shadow:
		0 0 0 1rpx rgba(255, 255, 255, 0.55) inset,
		0 2rpx 8rpx rgba(255, 255, 255, 0.3) inset,
		0 16rpx 40rpx rgba(15, 42, 31, 0.14);
}

/* 玻璃胶囊（按钮 / 悬浮导航 / 标签）——liquid glass 标志形态 */
.glass-pill {
	border-radius: 999rpx;
	background: linear-gradient(135deg, rgba(255, 255, 255, 0.5), rgba(255, 255, 255, 0.22));
	backdrop-filter: blur(28px) saturate(160%);
	-webkit-backdrop-filter: blur(28px) saturate(160%);
	box-shadow:
		0 0 0 1rpx rgba(255, 255, 255, 0.5) inset,
		0 12rpx 32rpx rgba(15, 42, 31, 0.16);
}

/* 深色玻璃（认证页 dark-shell 配套） */
.glass-dark {
	border-radius: 28rpx;
	background: linear-gradient(135deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.04));
	backdrop-filter: blur(24px) saturate(140%);
	-webkit-backdrop-filter: blur(24px) saturate(140%);
	box-shadow:
		0 0 0 1rpx rgba(255, 255, 255, 0.22) inset,
		0 16rpx 40rpx rgba(0, 0, 0, 0.35);
}

/* 按压态（配 hover-class 用，hover-stay-time=120） */
.glass-pressed {
	transform: scale(0.96);
	transition: transform 0.2s ease-out;
}
```

背景层（让玻璃有东西可透）：`.page-shell` 从纯色改为绿色系柔光渐变 + 2~3 个 fixed 的大号模糊光斑（用大圆角 view + 径向渐变模拟，不用 filter:blur，省性能）：

```css
.page-shell {
	background:
		radial-gradient(circle at 15% 8%, rgba(62, 116, 94, 0.18) 0, transparent 45%),
		radial-gradient(circle at 90% 30%, rgba(197, 162, 86, 0.12) 0, transparent 40%),
		#f0f4f1;
}
```

文字对比度约束：玻璃上正文用 `#111a16`，辅文本 `#5d6a64`（比现有 `#8a9690` 加深一档，半透明底上要补对比度）。

## 四、组件改造清单（按优先级）

### 第 1 批 · 首页验证（MVP，先真机确认 backdrop-filter）
1. **App.vue** — 新增上面 4 个全局类 + 改 `.page-shell` 背景。
2. **自绘 BottomNav** — 首页、识鸟、日记、我的共用固定 Dock：近白背景、`76rpx` 内容高度，选中态为 `128rpx × 64rpx`、圆角 `18rpx` 的横向长方形；主页面之间统一 `redirectTo`，避免返回栈累积。
3. **HomeHeroCard.vue** — 图片不动，"查看详情"按钮改 `glass-pill`（图上玻璃效果最出彩）；eyebrow 标签也可加小玻璃胶囊。
4. **HomeHeader.vue / AppHeader.vue** — 滚动吸顶时加玻璃底。

### 第 2 批 · 主包推广
5. HomeActionPanel / MigrationMapCard → `glass-card`；日记的 ReviewEntryCard 使用轻量实色卡，避免为次级入口增加固定模糊开销
6. 日记页的创建入口、profile 页 ProfileSummaryCard / ProfileMenu → `glass-card`
7. `.primary-button` 保持实色（prominent 角色），`.secondary-button` 玻璃化

### 第 3 批 · 分包
8. 认证页（dark-shell）：DarkInputField、卡片容器 → `glass-dark`，深色底 + 玻璃是效果最好的组合
9. assets 复盘、map 迁徙、device、私人日记创建页逐页替换；不引入社交发布页

### 不做玻璃的地方（反模式，原库 README 同样警告）
- 长列表的每个 item（性能 + 视觉噪音），列表只给外层容器上玻璃
- 纯文字段落背景
- 一屏玻璃元素 ≤ 6 个

## 五、风险与验证点

1. **backdrop-filter 真机表现**：开发者工具不可信，第 1 批做完必须 iOS + Android 双真机截图确认。Android 低版本 XWeb 失效时降级为 `background: rgba(255,255,255,0.82)`（不模糊但不破相）。
2. **渲染模式**：确认 manifest 没开 Skyline（Skyline 不支持 backdrop-filter）。
3. **性能**：自绘 Dock 只保留一个固定模糊层；页面内容中的玻璃效果仍需真机检查滚动帧率，长列表不得逐项使用 `backdrop-filter`。
4. **折射/色散无法还原**：与原库的差距集中在边缘扭曲效果，只能靠 inset 高光补偿；最终观感以 iOS/Android 真机截图和滚动性能为准，不预设未经测量的还原率。
5. **私人日记长列表**：双列日记卡片使用实色/半透明背景和普通阴影，不能给每张卡片增加 `backdrop-filter`；只允许页头、创建入口等少量固定层使用模糊。
