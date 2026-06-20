// 成就 seed：成就定义 + demo 用户(id=1)的进度/解锁。幂等，可重复跑。
// 用法：node prisma/seed-achievements.js
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// code 前缀 = 分类(observe/explore/collect/other)，前端 tab 据此分组
const ACHIEVEMENTS = [
  { code: 'observe_first10', title: '初识自然', description: '记录 10 种不同的鸟类', badgeUrl: '/static/birdora/achievement-badge-2.png', target: 10, progress: 0, unlocked: false },
  { code: 'observe_birds50', title: '观鸟达人', description: '记录 50 种不同的鸟类', badgeUrl: '/static/birdora/achievement-badge-5.png', target: 50, progress: 0, unlocked: false },
  { code: 'observe_streak7', title: '持续观察者', description: '连续观察 7 天', badgeUrl: '/static/birdora/achievement-badge-6.png', target: 7, progress: 0, unlocked: false },
  { code: 'explore_map3', title: '地图探索者', description: '解锁 3 个离线地图', badgeUrl: '/static/birdora/achievement-badge-4.png', target: 3, progress: 0, unlocked: false },
  { code: 'collect_fav20', title: '藏品鉴赏家', description: '收藏 20 张精彩识别记录', badgeUrl: '/static/birdora/achievement-badge-1.png', target: 20, progress: 0, unlocked: false },
  { code: 'other_night5', title: '夜观爱好者', description: '完成 5 次夜间观测', badgeUrl: '/static/birdora/achievement-badge-3.png', target: 5, progress: 0, unlocked: false }
]

const DEMO_EMAIL = 'demo@example.com'

async function main() {
  const demo = await prisma.user.findUnique({ where: { email: DEMO_EMAIL } })
  if (!demo) {
    console.warn(`未找到 demo 用户(${DEMO_EMAIL})，只写成就定义、跳过用户进度`)
  }
  for (const a of ACHIEVEMENTS) {
    const def = await prisma.achievement.upsert({
      where: { code: a.code },
      update: { title: a.title, description: a.description, badgeUrl: a.badgeUrl, target: a.target },
      create: { code: a.code, title: a.title, description: a.description, badgeUrl: a.badgeUrl, target: a.target }
    })
    if (demo) {
      await prisma.userAchievement.upsert({
        where: { userId_achievementId: { userId: demo.id, achievementId: def.id } },
        update: { progress: a.progress, unlocked: a.unlocked, unlockedAt: a.unlocked ? new Date() : null },
        create: { userId: demo.id, achievementId: def.id, progress: a.progress, unlocked: a.unlocked, unlockedAt: a.unlocked ? new Date() : null }
      })
    }
  }
  console.log(`成就 seed 完成：${ACHIEVEMENTS.length} 个成就定义${demo ? `，demo 用户(id=${demo.id})进度已写入` : ''}`)
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
