<template>
	<view class="profile-sections">
		<view v-for="section in sections" :key="section.title" class="profile-section">
			<view class="profile-section__heading">
				<text class="profile-section__kicker">{{ section.kicker }}</text>
				<text class="profile-section__title">{{ section.title }}</text>
			</view>
			<view class="profile-menu glass-card">
				<view
					v-for="item in section.items"
					:key="item.label"
					class="profile-menu__row"
					hover-class="profile-menu__row--pressed"
					:hover-stay-time="80"
					aria-role="button"
					:aria-label="'打开' + item.label"
					@click="$emit('select', item)"
				>
					<view class="profile-menu__chip">
						<image class="profile-menu__icon" :src="item.icon" mode="aspectFit" aria-hidden="true" />
					</view>
					<view class="profile-menu__copy">
						<text class="profile-menu__label">{{ item.label }}</text>
						<text class="profile-menu__hint">{{ item.hint }}</text>
					</view>
					<image class="profile-menu__arrow" src="/static/birdora/profile/caret-right.svg" mode="aspectFit" aria-hidden="true" />
				</view>
			</view>
		</view>
	</view>
</template>

<script>
export default {
	name: 'ProfileMenu',
	props: {
		sections: { type: Array, default: () => [] }
	},
	emits: ['select']
}
</script>

<style scoped>
.profile-section {
	margin-top: 30rpx;
}

.profile-section__heading {
	display: flex;
	min-height: 58rpx;
	padding: 0 4rpx 14rpx;
	justify-content: flex-end;
	flex-direction: column;
}

.profile-section__kicker {
	color: #5f8876;
	font-size: 17rpx;
	font-weight: 800;
	letter-spacing: 3rpx;
}

.profile-section__title {
	margin-top: 4rpx;
	color: #17352a;
	font-size: 30rpx;
	font-weight: 800;
}

.profile-menu {
	overflow: hidden;
}

.profile-menu__row {
	display: flex;
	min-height: 96rpx;
	margin: 0 26rpx;
	align-items: center;
	border-bottom: 1rpx solid rgba(23, 53, 42, 0.08);
}

.profile-menu__row:last-child {
	border-bottom: 0;
}

.profile-menu__row--pressed {
	background: rgba(49, 94, 77, 0.07);
}

.profile-menu__chip {
	display: flex;
	width: 58rpx;
	height: 58rpx;
	flex-shrink: 0;
	align-items: center;
	justify-content: center;
	border-radius: 16rpx;
	background: rgba(49, 94, 77, 0.08);
}

.profile-menu__icon {
	width: 34rpx;
	height: 34rpx;
}

.profile-menu__copy {
	display: flex;
	min-width: 0;
	flex: 1;
	padding: 0 20rpx;
	flex-direction: column;
}

.profile-menu__label {
	color: #17352a;
	font-size: 27rpx;
	font-weight: 700;
	line-height: 1.2;
}

.profile-menu__hint {
	margin-top: 5rpx;
	overflow: hidden;
	color: #71827a;
	font-size: 20rpx;
	line-height: 1.2;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.profile-menu__arrow {
	width: 20rpx;
	height: 28rpx;
	flex-shrink: 0;
	opacity: 0.68;
}
</style>
