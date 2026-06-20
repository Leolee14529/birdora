import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

// 演示账号 + 几条观测记录，方便前端对接时一眼看到真实数据
async function main() {
  const email = 'demo@example.com'
  const demoPassword = 'example-demo-password'

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    await prisma.reviewTask.deleteMany({ where: { userId: existing.id } })
    await prisma.observation.deleteMany({ where: { userId: existing.id } })
    await prisma.user.delete({ where: { id: existing.id } })
  }

  const passwordHash = await bcrypt.hash(demoPassword, 10)
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      nickname: '观鸟爱好者',
      region: '广东省 深圳市',
      signature: '热爱自然，记录每一次相遇',
      level: 6
    }
  })

  const findSpecies = (name) => prisma.birdSpecies.findFirst({ where: { comName: name } })
  const kingfisher = await findSpecies('普通翠鸟')
  const egret = await findSpecies('白鹭')
  const shrike = await findSpecies('棕背伯劳')

  const demos = [
    { title: '西溪湿地清晨观测', locationName: '杭州 · 西溪湿地', status: 'pending', speciesId: kingfisher?.id ?? null, note: '', observedAt: new Date('2026-06-14T07:20:00') },
    { title: '东湖迁徙路线整理', locationName: '武汉 · 东湖绿道', status: 'confirmed', speciesId: egret?.id ?? null, note: '迁徙路线与定位信息一致，可归入精选记录。', observedAt: new Date('2026-06-13T18:10:00') },
    { title: '仙湖识别结果校对', locationName: '深圳 · 仙湖植物园', status: 'supplement', speciesId: shrike?.id ?? null, note: '', observedAt: new Date('2026-06-08T21:45:00') }
  ]
  for (const d of demos) {
    await prisma.observation.create({ data: { userId: user.id, ...d } })
  }

  console.log(`Demo user ${email} created with ${demos.length} observations. Local demo password is defined in seed-demo.js and must not be used in production.`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
