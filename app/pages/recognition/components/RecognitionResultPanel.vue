<template>
	<view class="result-card glass-card">
		<view class="result-heading">
			<text class="result-title">识别完成，请确认鸟种</text>
			<text class="result-subtitle">已为你选中最可能的结果，也可以选择其他候选项。</text>
		</view>
		<button v-for="(item, index) in candidates" :key="item.speciesId" class="candidate" :class="{ selected: selectedSpeciesId === item.speciesId }" :aria-pressed="selectedSpeciesId === item.speciesId" @click="$emit('select', item.speciesId)">
			<view class="candidate-main">
				<view class="candidate-name-row"><text class="candidate-name">{{ item.comName }}</text><text v-if="index === 0 && !item.manual" class="recommended">AI 推荐</text></view>
				<text class="candidate-latin">{{ item.sciName }}</text>
			</view>
			<view class="candidate-side"><text v-if="!item.manual" class="confidence">匹配 {{ percent(item.confidence) }}</text><text v-else class="confidence">手动选择</text><view class="selection-mark">✓</view></view>
		</button>
		<button class="manual-row glass-pill" :aria-expanded="manualOpen" @click="$emit('toggle-manual')">{{ manualOpen ? '收起手动搜索' : '都不是？手动搜索鸟种' }}</button>
		<view v-if="manualOpen" class="manual-search">
			<input :value="keyword" aria-label="搜索鸟种" confirm-type="search" placeholder="输入中文名或学名" @input="$emit('keyword-change', $event.detail.value)" @confirm="$emit('search')" />
			<button class="manual-search__button glass-pill" hover-class="glass-pressed" :disabled="searchStatus === 'loading'" @click="$emit('search')">{{ searchStatus === 'loading' ? '搜索中…' : '搜索' }}</button>
			<text v-if="searchMessage" class="search-message" :class="{ 'search-message--error': searchStatus === 'error' }" aria-live="polite">{{ searchMessage }}</text>
			<button v-for="bird in searchResults" :key="bird.id" class="search-item" hover-class="glass-pressed" @click="$emit('select-manual', bird)">{{ bird.comName }} · {{ bird.sciName }}</button>
		</view>
		<text v-if="confirmError" class="confirm-error" aria-role="alert">{{ confirmError }}</text>
		<button class="primary-button confirm" hover-class="glass-pressed" :disabled="!selectedSpeciesId || confirming" @click="$emit('confirm')">{{ confirming ? '保存中…' : '确认并写入日记' }}</button>
		<text class="result-note">AI 结果仅供辅助判断，保存前请核对照片特征。</text>
	</view>
</template>

<script>
export default {
	name: 'RecognitionResultPanel',
	props: {
		candidates: { type: Array, default: () => [] },
		selectedSpeciesId: { type: [String, Number], default: null },
		confirming: { type: Boolean, default: false },
		manualOpen: { type: Boolean, default: false },
		keyword: { type: String, default: '' },
		searchResults: { type: Array, default: () => [] },
		searchStatus: { type: String, default: 'idle' },
		searchMessage: { type: String, default: '' },
		confirmError: { type: String, default: '' }
	},
	emits: ['select', 'toggle-manual', 'keyword-change', 'search', 'select-manual', 'confirm'],
	methods: {
		percent(value) {
			return `${Math.round(Number(value || 0) * 100)}%`
		}
	}
}
</script>

<style scoped>
.result-card {
	margin-bottom: 28rpx;
	padding: 28rpx;
}

.result-title {
	display: block;
	color: #13251d;
	font-size: 32rpx;
	font-weight: 800;
}

.result-heading {
	margin-bottom: 22rpx;
}

.result-subtitle {
	display: block;
	margin-top: 8rpx;
	color: #64736c;
	font-size: 22rpx;
	line-height: 1.5;
}

.candidate {
	display: flex;
	width: 100%;
	min-height: 112rpx;
	margin-bottom: 14rpx;
	padding: 22rpx 18rpx;
	align-items: center;
	border-radius: 22rpx;
	background: rgba(255, 255, 255, 0.34);
	box-shadow: 0 0 0 1rpx rgba(255, 255, 255, 0.42) inset;
	line-height: 1.2;
	text-align: left;
}

.candidate.selected {
	background: rgba(223, 238, 230, 0.78);
	box-shadow:
		0 0 0 2rpx rgba(47, 107, 81, 0.28) inset,
		0 12rpx 26rpx rgba(47, 107, 81, 0.12);
}

.candidate-main {
	display: flex;
	flex: 1;
	flex-direction: column;
}

.candidate-name-row {
	display: flex;
	align-items: center;
}

.candidate-name {
	color: #13251d;
	font-size: 30rpx;
	font-weight: 800;
}

.candidate-latin {
	margin-top: 6rpx;
	color: #64736c;
	font-size: 22rpx;
}

.recommended {
	margin-left: 10rpx;
	padding: 5rpx 10rpx;
	border-radius: 999rpx;
	background: rgba(47, 107, 81, 0.12);
	color: #2f6b51;
	font-size: 18rpx;
	font-weight: 800;
}

.candidate-side {
	display: flex;
	margin-left: 12rpx;
	align-items: flex-end;
	flex-direction: column;
}

.confidence {
	color: #2f6b51;
	font-size: 20rpx;
	font-weight: 800;
}

.selection-mark {
	display: flex;
	width: 34rpx;
	height: 34rpx;
	margin-top: 10rpx;
	align-items: center;
	justify-content: center;
	border: 2rpx solid rgba(47, 107, 81, 0.22);
	border-radius: 50%;
	color: transparent;
	font-size: 20rpx;
}

.candidate.selected .selection-mark {
	border-color: #2f6b51;
	background: #2f6b51;
	color: #ffffff;
}

.manual-row {
	display: flex;
	width: 100%;
	height: 72rpx;
	margin-top: 6rpx;
	padding: 0 24rpx;
	align-items: center;
	justify-content: center;
	color: #2f6b51;
	font-size: 25rpx;
	font-weight: 700;
}

.manual-search {
	margin-top: 18rpx;
}

.manual-search input {
	height: 76rpx;
	padding: 0 22rpx;
	border-radius: 20rpx;
	background: rgba(255, 255, 255, 0.54);
	color: #13251d;
}

.manual-search__button {
	display: flex;
	height: 70rpx;
	margin: 12rpx 0;
	align-items: center;
	justify-content: center;
	color: #244e3e;
	font-weight: 800;
}

.search-item {
	width: 100%;
	margin-top: 10rpx;
	padding: 20rpx;
	border-radius: 18rpx;
	background: rgba(255, 255, 255, 0.34);
	color: #203d31;
	line-height: 1.4;
	text-align: left;
}

.search-message {
	display: block;
	padding: 14rpx 4rpx;
	color: #687870;
	font-size: 22rpx;
}

.search-message--error,
.confirm-error {
	color: var(--bd-error, #b23f37);
}

.confirm-error {
	display: block;
	margin-top: 18rpx;
	padding: 18rpx 20rpx;
	border-radius: 18rpx;
	background: rgba(255, 238, 235, 0.78);
	font-size: 22rpx;
}

.confirm {
	margin-top: 28rpx;
}

.result-note {
	display: block;
	margin-top: 14rpx;
	color: #718078;
	font-size: 20rpx;
	line-height: 1.5;
	text-align: center;
}
</style>
