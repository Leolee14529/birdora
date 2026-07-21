<template>
	<view>
		<view class="privacy-note glass-card">
			<view class="privacy-note__mark" aria-hidden="true">✓</view>
			<view class="privacy-note__copy">
				<text class="privacy-note__title">这是你的私人观鸟日记</text>
				<text class="privacy-note__desc">记录只保存在当前账号，不会展示给其他人。</text>
			</view>
		</view>

		<view class="photo-card glass-card">
			<view class="section-head">
				<text class="section-head__title">观察照片</text>
				<text class="section-head__optional">可选 · {{ photoPaths.length }}/9</text>
			</view>
			<view v-if="photoPaths.length" class="photo-grid">
				<view v-for="(path, index) in photoPaths" :key="path" class="photo-preview">
					<button class="photo-preview__button" :aria-label="'预览第 ' + (index + 1) + ' 张观察照片'" @click="$emit('preview-photo', index)">
						<image class="photo-preview__image" :src="path" mode="aspectFill" />
					</button>
					<button class="photo-preview__remove" :aria-label="'移除第 ' + (index + 1) + ' 张观察照片'" @click="$emit('remove-photo', index)">×</button>
				</view>
				<button v-if="photoPaths.length < 9" class="photo-add" aria-label="继续添加观察照片" @click="$emit('choose-photo')">＋</button>
			</view>
			<button v-else class="photo-empty" hover-class="button-hover" @click="$emit('choose-photo')">
				<text class="photo-empty__plus">＋</text>
				<text class="photo-empty__title">添加当时拍下的照片</text>
				<text class="photo-empty__desc">最多 9 张，单张不超过 10MB</text>
			</button>
		</view>

		<view class="form-card glass-card">
			<label class="field">
				<text class="field__label">记录标题 <text class="field__required">必填</text></text>
				<input class="field__input" :value="form.speciesName" maxlength="60" placeholder="例如：湖边遇见一只普通翠鸟" @input="update('speciesName', $event)" />
				<text v-if="form.speciesId" class="species-selected">已选择百科鸟种，保存后记为已确认</text>
				<text v-else class="field__hint">可以写鸟种名或一句观察描述；从下方选择百科鸟种后会标记为已确认。</text>
			</label>
			<text v-if="speciesSearching" class="species-searching">正在查找鸟种百科…</text>
			<view v-else-if="speciesOptions.length" class="species-options">
				<button v-for="item in speciesOptions" :key="item.id" class="species-option" @click="$emit('select-species', item)">
					<text class="species-option__name">{{ item.comName }}</text>
					<text class="species-option__latin">{{ item.sciName }}</text>
				</button>
			</view>

			<view class="field-row">
				<view class="field field--half">
					<text class="field__label">观察日期</text>
					<picker mode="date" :value="form.date" :end="today" @change="update('date', $event)">
						<view class="field__picker">{{ form.date }}</view>
					</picker>
				</view>
				<view class="field field--half">
					<text class="field__label">观察时间</text>
					<picker mode="time" :value="form.time" @change="update('time', $event)">
						<view class="field__picker">{{ form.time }}</view>
					</picker>
				</view>
			</view>

			<label class="field">
				<text class="field__label">地点名称</text>
				<input class="field__input" :value="form.locationName" maxlength="80" placeholder="例如：西溪湿地北门" @input="update('locationName', $event)" />
			</label>

			<label class="field field--last">
				<text class="field__label">观察笔记</text>
				<textarea class="field__textarea" :value="form.note" maxlength="1000" placeholder="记下环境、行为、叫声，或这次相遇带来的感受" @input="update('note', $event)" />
				<text class="field__count">{{ form.note.length }}/1000</text>
			</label>
		</view>

		<text v-if="errorText" class="form-error" aria-live="polite">{{ errorText }}</text>
		<button class="primary-button save-button" :loading="saving" :disabled="saving" @click="$emit('save')">
			{{ saving ? '正在保存' : '保存到私人日记' }}
		</button>
	</view>
</template>

<script>
export default {
	name: 'DiaryCreateForm',
	props: {
		form: { type: Object, required: true },
		photoPaths: { type: Array, default: () => [] },
		speciesOptions: { type: Array, default: () => [] },
		speciesSearching: { type: Boolean, default: false },
		today: { type: String, required: true },
		saving: { type: Boolean, default: false },
		errorText: { type: String, default: '' }
	},
	emits: ['choose-photo', 'preview-photo', 'remove-photo', 'save', 'select-species', 'update-field'],
	methods: {
		update(key, event) {
			this.$emit('update-field', { key, value: event.detail.value })
		}
	}
}
</script>

<style scoped>
.privacy-note {
	display: flex;
	padding: 24rpx;
	align-items: center;
	gap: 18rpx;
}
.privacy-note__mark {
	display: flex;
	width: 52rpx;
	height: 52rpx;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
	border-radius: 16rpx;
	background: var(--bd-brand-700, #315e4d);
	color: #fff;
	font-size: 27rpx;
}
.privacy-note__copy { display: flex; flex-direction: column; }
.privacy-note__title { color: var(--bd-brand-900, #17352a); font-size: 25rpx; font-weight: 800; }
.privacy-note__desc { margin-top: 7rpx; color: var(--bd-text, #52655b); font-size: 20rpx; line-height: 1.45; }
.photo-card, .form-card { margin-top: 24rpx; padding: 28rpx; }
.section-head { display: flex; align-items: center; justify-content: space-between; }
.section-head__title { color: var(--bd-brand-900, #17352a); font-size: 27rpx; font-weight: 800; }
.section-head__optional { color: var(--bd-text-muted, #71827a); font-size: 19rpx; }
.photo-empty {
	display: flex;
	height: 190rpx;
	margin-top: 20rpx;
	align-items: center;
	justify-content: center;
	border-radius: 22rpx;
	background: rgba(238, 245, 240, 0.72);
	box-shadow: 0 0 0 2rpx rgba(49, 94, 77, 0.16) inset;
	flex-direction: column;
}
.photo-empty__plus { color: var(--bd-brand-700, #315e4d); font-size: 44rpx; font-weight: 350; }
.photo-empty__title { margin-top: 5rpx; color: var(--bd-brand-900, #17352a); font-size: 23rpx; font-weight: 750; }
.photo-empty__desc { margin-top: 9rpx; color: var(--bd-text-muted, #71827a); font-size: 18rpx; }
.photo-grid { display: grid; margin-top: 20rpx; grid-template-columns: repeat(3, 1fr); gap: 12rpx; }
.photo-preview { position: relative; height: 154rpx; overflow: hidden; border-radius: 18rpx; }
.photo-preview__button, .photo-preview__image { width: 100%; height: 100%; }
.photo-preview__remove {
	position: absolute;
	top: 8rpx;
	right: 8rpx;
	width: 42rpx;
	height: 42rpx;
	border-radius: 50%;
	background: rgba(10, 29, 21, 0.78);
	color: #fff;
	font-size: 26rpx;
	line-height: 42rpx;
}
.photo-add { height: 154rpx; border-radius: 18rpx; background: rgba(238, 245, 240, 0.72); box-shadow: 0 0 0 2rpx rgba(49, 94, 77, 0.16) inset; color: var(--bd-brand-700, #315e4d); font-size: 44rpx; }
.field { display: flex; margin-bottom: 26rpx; flex-direction: column; }
.field--last { margin-bottom: 0; }
.field-row { display: flex; gap: 18rpx; }
.field--half { min-width: 0; flex: 1; }
.field__label { margin-bottom: 12rpx; color: var(--bd-brand-900, #17352a); font-size: 22rpx; font-weight: 800; }
.field__required { margin-left: 7rpx; color: var(--bd-error, #b23f37); font-size: 17rpx; }
.field__input, .field__picker, .field__textarea {
	width: 100%;
	border-radius: 18rpx;
	background: rgba(255, 255, 255, 0.68);
	box-shadow: 0 0 0 1rpx rgba(49, 94, 77, 0.16) inset;
	color: var(--bd-text-strong, #13251d);
	font-size: 23rpx;
}
.field__input, .field__picker { height: 76rpx; padding: 0 20rpx; line-height: 76rpx; }
.field__textarea { height: 190rpx; padding: 20rpx; line-height: 1.55; }
.field__hint { margin-top: 10rpx; color: var(--bd-text-muted, #71827a); font-size: 18rpx; line-height: 1.45; }
.species-selected { margin-top: 10rpx; color: var(--bd-brand-700, #315e4d); font-size: 18rpx; font-weight: 750; }
.species-searching { display: block; margin: -12rpx 0 24rpx; color: var(--bd-text-muted, #71827a); font-size: 18rpx; }
.species-options { display: grid; margin: -12rpx 0 26rpx; gap: 8rpx; }
.species-option { display: flex; min-height: 66rpx; padding: 12rpx 18rpx; align-items: center; justify-content: space-between; border-radius: 16rpx; background: rgba(238, 245, 240, 0.82); }
.species-option__name { color: var(--bd-brand-900, #17352a); font-size: 21rpx; font-weight: 750; }
.species-option__latin { margin-left: 14rpx; overflow: hidden; color: var(--bd-text-muted, #71827a); font-family: var(--bd-font-editorial-serif, serif); font-size: 17rpx; font-style: italic; text-overflow: ellipsis; white-space: nowrap; }
.field__count { align-self: flex-end; margin-top: 8rpx; color: var(--bd-text-muted, #71827a); font-size: 18rpx; }
.form-error { display: block; margin: 22rpx 8rpx 0; color: var(--bd-error, #b23f37); font-size: 21rpx; line-height: 1.45; }
.save-button { margin-top: 26rpx; }
</style>
