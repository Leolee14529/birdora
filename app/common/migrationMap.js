export const migrationSummary = {
	title: '东湖湿地迁徙观察',
	subtitle: '近 7 天记录 3 条活跃路线',
	image: '/static/birdora/map.jpg',
	updatedAt: '今天 08:30',
	// 原生 <map> 中心点与缩放（武汉东湖湿地一带）
	latitude: 30.5650,
	longitude: 114.4150,
	scale: 13
}

export const migrationRoutes = [
	{
		id: 1,
		name: '翠鸟近岸觅食线',
		species: '普通翠鸟',
		status: '活跃',
		distance: '2.8 km',
		records: 12,
		color: '#2f7a58',
		points: [
			{ latitude: 30.5600, longitude: 114.4080 },
			{ latitude: 30.5642, longitude: 114.4128 },
			{ latitude: 30.5688, longitude: 114.4181 }
		]
	},
	{
		id: 2,
		name: '白鹭浅滩巡游线',
		species: '白鹭',
		status: '稳定',
		distance: '4.1 km',
		records: 8,
		color: '#3d7bbf',
		points: [
			{ latitude: 30.5705, longitude: 114.4058 },
			{ latitude: 30.5661, longitude: 114.4149 },
			{ latitude: 30.5618, longitude: 114.4231 }
		]
	},
	{
		id: 3,
		name: '棕背伯劳林缘活动线',
		species: '棕背伯劳',
		status: '待确认',
		distance: '1.6 km',
		records: 5,
		color: '#c57a22',
		points: [
			{ latitude: 30.5552, longitude: 114.4203 },
			{ latitude: 30.5591, longitude: 114.4242 }
		]
	}
]

export const migrationInsights = [
	{ label: '活跃路线', value: '3' },
	{ label: '观测记录', value: '25' },
	{ label: '重点鸟种', value: '6' }
]
