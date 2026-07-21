<script>
export default {
	onLaunch() {
		console.log('Birdora App Launch')
	}
}
</script>

<style>
@import "./styles/tokens.css";

page {
	min-height: 100%;
	background: #dce8df;
	color: var(--bd-text-strong, #111a16);
	font-family: var(--bd-font-ui, -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif);
	font-size: 28rpx;
}

view,
text,
input,
button,
image,
textarea {
	box-sizing: border-box;
}

button {
	margin: 0;
	padding: 0;
	border: 0;
	background: transparent;
	line-height: 1;
	transition: opacity var(--bd-motion-fast, 0.16s ease-out), transform var(--bd-motion-fast, 0.16s ease-out);
}

button::after {
	border: 0;
}

.button-hover {
	opacity: 0.88;
	transform: scale(0.985);
}

button[disabled] {
	opacity: 0.48;
}

.page-shell {
	min-height: 100vh;
	padding: calc(var(--status-bar-height) + 26rpx) 28rpx 170rpx;
	background:
		radial-gradient(circle at 14% 4%, rgba(71, 126, 101, 0.32) 0, transparent 40%),
		radial-gradient(circle at 92% 22%, rgba(205, 170, 90, 0.2) 0, transparent 36%),
		radial-gradient(circle at 26% 86%, rgba(43, 92, 72, 0.22) 0, transparent 42%),
		linear-gradient(180deg, #dcebe1 0%, #f0f5f1 38%, #dbe8df 72%, #cbdacf 100%);
}

.dark-shell {
	min-height: 100vh;
	padding: calc(var(--status-bar-height) + 26rpx) 28rpx 48rpx;
	background: radial-gradient(circle at 80% 12%, #17251f 0, #0c1512 42%, #07100d 100%);
	color: #ffffff;
}

.primary-button {
	display: flex;
	width: 100%;
	height: 92rpx;
	align-items: center;
	justify-content: center;
	border-radius: var(--bd-radius-sm, 18rpx);
	background: linear-gradient(90deg, var(--bd-brand-600, #3e745e), var(--bd-brand-700, #315f4d));
	color: #ffffff;
	font-size: 30rpx;
	font-weight: 600;
}

.primary-button--pressed,
.primary-button:active {
	opacity: 0.88;
	transform: scale(0.985);
}

.primary-button[disabled] {
	opacity: 0.48;
	color: rgba(255, 255, 255, 0.82);
}

.secondary-button--pressed,
.secondary-button:active {
	opacity: 0.88;
	transform: scale(0.985);
}

.secondary-button[disabled] {
	opacity: 0.48;
}

.secondary-button {
	display: flex;
	width: 100%;
	height: 88rpx;
	align-items: center;
	justify-content: center;
	border-radius: var(--bd-radius-sm, 18rpx);
	background: linear-gradient(135deg, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0.05));
	backdrop-filter: blur(20px) saturate(140%);
	-webkit-backdrop-filter: blur(20px) saturate(140%);
	box-shadow: 0 0 0 1rpx rgba(255, 255, 255, 0.28) inset;
	color: #ffffff;
	font-size: 30rpx;
	font-weight: 600;
}

.section-heading {
	color: #17231e;
	font-size: 30rpx;
	font-weight: 700;
}

.muted {
	color: #8a9690;
}

/* ===== Liquid Glass 设计体系（详见 DESIGN-LIQUID-GLASS.md）===== */

.glass-card {
	position: relative;
	border-radius: var(--bd-radius-lg, 28rpx);
	background: linear-gradient(135deg, rgba(255, 255, 255, 0.62), rgba(255, 255, 255, 0.28));
	backdrop-filter: blur(24px) saturate(150%);
	-webkit-backdrop-filter: blur(24px) saturate(150%);
	box-shadow:
		0 0 0 1rpx rgba(255, 255, 255, 0.7) inset,
		0 3rpx 12rpx rgba(255, 255, 255, 0.42) inset,
		var(--bd-shadow-card, 0 18rpx 48rpx rgba(15, 42, 31, 0.18));
}

.glass-pill {
	border-radius: var(--bd-radius-pill, 999rpx);
	background: linear-gradient(135deg, rgba(255, 255, 255, 0.58), rgba(255, 255, 255, 0.24));
	backdrop-filter: blur(28px) saturate(160%);
	-webkit-backdrop-filter: blur(28px) saturate(160%);
	box-shadow:
		0 0 0 1rpx rgba(255, 255, 255, 0.66) inset,
		0 3rpx 10rpx rgba(255, 255, 255, 0.34) inset,
		0 12rpx 32rpx rgba(15, 42, 31, 0.18);
}

.glass-dark {
	border-radius: 28rpx;
	background: linear-gradient(135deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.04));
	backdrop-filter: blur(24px) saturate(140%);
	-webkit-backdrop-filter: blur(24px) saturate(140%);
	box-shadow:
		0 0 0 1rpx rgba(255, 255, 255, 0.22) inset,
		0 16rpx 40rpx rgba(0, 0, 0, 0.35);
}

.glass-pressed {
	transform: scale(0.98);
	transition: transform 0.2s ease-out;
}

/* 浮空玻璃边框（整图卡片用）：内嵌白色亮边 + 顶部高光 + 向下扩散的浮空投影 */
.glass-float {
	box-shadow:
		0 0 0 1rpx rgba(255, 255, 255, 0.5) inset,
		0 4rpx 12rpx rgba(255, 255, 255, 0.28) inset,
		0 26rpx 46rpx -14rpx rgba(15, 42, 31, 0.45);
}
</style>
