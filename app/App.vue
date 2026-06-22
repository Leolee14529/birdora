<script>
export default {
	onLaunch() {
		console.log('Birdora App Launch')
	}
}
</script>

<style>
page {
	min-height: 100%;
	--color-brand-green: #2f5e4d;
	--color-primary: #2f5e4d;
	--color-text-primary: #111a16;
	--color-text-muted: #6f7b75;
	--color-glass-bg: linear-gradient(135deg, rgba(255, 255, 255, 0.58), rgba(255, 255, 255, 0.24));
	--color-glass-border: rgba(255, 255, 255, 0.66);
	--radius-pill: 999rpx;
	--shadow-soft: 0 12rpx 32rpx rgba(15, 42, 31, 0.18);
	--blur-glass: blur(28px) saturate(160%);
	--spacing-touch-padding: 0 24rpx;
	--opacity-muted: 0.76;
	--dock-height: 112rpx;
	--dock-bottom-offset: 20rpx;
	--dock-content-clearance: 38rpx;
	--dock-base-reserve: calc(var(--dock-height) + var(--dock-bottom-offset) + var(--dock-content-clearance));
	background: #dce8df;
	color: #111a16;
	font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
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
}

button::after {
	border: 0;
}

.page-shell {
	min-height: 100vh;
	padding: calc(var(--status-bar-height) + 26rpx) 28rpx var(--dock-base-reserve, 170rpx);
	background:
		radial-gradient(circle at 14% 4%, rgba(71, 126, 101, 0.32) 0, transparent 40%),
		radial-gradient(circle at 92% 22%, rgba(205, 170, 90, 0.2) 0, transparent 36%),
		radial-gradient(circle at 26% 86%, rgba(43, 92, 72, 0.22) 0, transparent 42%),
		linear-gradient(180deg, #dcebe1 0%, #f0f5f1 38%, #dbe8df 72%, #cbdacf 100%);
}

.page-shell--with-dock {
	padding-bottom: calc(var(--dock-base-reserve, 170rpx) + constant(safe-area-inset-bottom));
	padding-bottom: calc(var(--dock-base-reserve, 170rpx) + env(safe-area-inset-bottom));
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
	border-radius: 18rpx;
	background: linear-gradient(90deg, #3e745e, #315f4d);
	color: #ffffff;
	font-size: 30rpx;
	font-weight: 600;
}

.secondary-button {
	display: flex;
	width: 100%;
	height: 88rpx;
	align-items: center;
	justify-content: center;
	border-radius: 18rpx;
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
	border-radius: 28rpx;
	background: linear-gradient(135deg, rgba(255, 255, 255, 0.62), rgba(255, 255, 255, 0.28));
	backdrop-filter: blur(24px) saturate(150%);
	-webkit-backdrop-filter: blur(24px) saturate(150%);
	box-shadow:
		0 0 0 1rpx rgba(255, 255, 255, 0.7) inset,
		0 3rpx 12rpx rgba(255, 255, 255, 0.42) inset,
		0 18rpx 48rpx rgba(15, 42, 31, 0.18);
}

.glass-pill {
	border-radius: 999rpx;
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
	transform: scale(0.96);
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
