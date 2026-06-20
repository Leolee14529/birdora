import { readFileSync } from 'node:fs'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// qBird 的鸟种分类库（中国区 eBird taxonomy）
// 数据文件随仓库携带（prisma/data/），用相对模块路径读取，任意机器可复现 seed
const SOURCE = new URL('./data/ebird-CN.json', import.meta.url)

async function main() {
  const raw = JSON.parse(readFileSync(SOURCE, 'utf-8'))

  // 映射字段并去重（json 内 reportAs 别名会造成 speciesCode 重复）
  const seen = new Set()
  const rows = []
  for (const s of raw) {
    if (!s.comName) continue
    const key = s.speciesCode || s.comName
    if (seen.has(key)) continue
    seen.add(key)
    rows.push({
      speciesCode: s.speciesCode || null,
      comName: s.comName,
      sciName: s.sciName || null,
      familyComName: s.familyComName || null,
      orderName: s.order || null,
      taxonOrder: typeof s.taxonOrder === 'number' ? s.taxonOrder : null
    })
  }

  const result = await prisma.birdSpecies.createMany({
    data: rows,
    skipDuplicates: true
  })
  console.log(`Imported ${result.count} bird species (from ${rows.length} unique entries).`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
