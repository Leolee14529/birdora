// Local content is used when the post API is not deployed, fails, or returns no
// items. Keeping it here makes it easy to replace with backend seed data later.
export const fallbackPosts = [
	{
		id: 'fallback-kingfisher-rain',
		title: '雨后溪边，第一次拍到翠鸟俯冲',
		content: '今天清晨水面很安静，翠鸟停在低枝上观察了很久。等到阳光刚穿过树叶，它突然扎进水里，出来时嘴里已经叼着一条小鱼。',
		coverUrl: '/static/birdora/kingfisher.jpg',
		authorName: 'Birdora 本地精选',
		avatarUrl: '/static/birdora/profile-avatar.webp',
		speciesName: '普通翠鸟',
		locationName: '杭州·西溪湿地',
		likeCount: 128,
		createdAt: '2026-06-20 07:42',
		imageRatio: 1.32
	},
	{
		id: 'fallback-egret-morning',
		title: '白鹭群在浅滩排队觅食',
		content: '水位下降后露出一片浅滩，几只白鹭沿着水线慢慢移动。它们的步伐很轻，像是在同步排练。',
		coverUrl: '/static/birdora/home-egret.jpg',
		authorName: 'Birdora 本地精选',
		avatarUrl: '/static/birdora/profile-camera.webp',
		speciesName: '白鹭',
		locationName: '湖边栈道',
		likeCount: 86,
		createdAt: '2026-06-19 18:16',
		imageRatio: 1.08
	},
	{
		id: 'fallback-bulbul-neighborhood',
		title: '小区里的白头鹎比想象中热闹',
		content: '不用跑很远，傍晚的小区花园就能听到连续的鸣叫。它们喜欢停在高一点的枝头，观察起来很友好。',
		coverUrl: '/static/birdora/bulbul.jpg',
		authorName: 'Birdora 本地精选',
		avatarUrl: '/static/birdora/profile-person.png',
		speciesName: '白头鹎',
		locationName: '城市花园',
		likeCount: 54,
		createdAt: '2026-06-19 17:08',
		imageRatio: 1.42
	},
	{
		id: 'fallback-shrike-field',
		title: '伯劳站在电线上巡视整片草地',
		content: '它停留的位置很固定，隔几分钟会飞到草地边缘再回到原位。用望远镜看，眼纹特别清楚。',
		coverUrl: '/static/birdora/home-shrike.jpg',
		authorName: 'Birdora 本地精选',
		avatarUrl: '/static/birdora/profile-avatar.webp',
		speciesName: '棕背伯劳',
		locationName: '城郊农田',
		likeCount: 73,
		createdAt: '2026-06-18 09:25',
		imageRatio: 1.18
	},
	{
		id: 'fallback-hero-egret',
		title: '黄昏逆光下的鹭影',
		content: '太阳快落山时，水面变成淡金色。白鹭从远处飞过，翅膀边缘被光勾出一圈亮线。',
		coverUrl: '/static/birdora/home-hero-egret.jpg',
		authorName: 'Birdora 本地精选',
		avatarUrl: '/static/birdora/profile-camera.webp',
		speciesName: '白鹭',
		locationName: '河口湿地',
		likeCount: 211,
		createdAt: '2026-06-17 19:02',
		imageRatio: 0.86
	},
	{
		id: 'fallback-bird-post',
		title: '新手观鸟第一周：先从熟悉的鸟开始',
		content: '把每天看到的鸟拍下来，哪怕照片不完美也没关系。回家后对照特征慢慢认，记忆会更牢。',
		coverUrl: '/static/birdora/bird-post.jpg',
		authorName: 'Birdora 本地精选',
		avatarUrl: '/static/birdora/ui-bird-logo.png',
		speciesName: '观鸟入门',
		locationName: '日常记录',
		likeCount: 149,
		createdAt: '2026-06-16 21:30',
		imageRatio: 1.24
	}
]
