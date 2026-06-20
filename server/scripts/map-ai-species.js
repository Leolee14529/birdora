import fs from 'node:fs/promises'
import prisma from '../src/db/prisma.js'

const labelFile = process.argv[2]
if (!labelFile) throw new Error('usage: node scripts/map-ai-species.js <bird_info.json>')

const labels = JSON.parse(await fs.readFile(labelFile, 'utf8'))
const byScientificName = new Map()
labels.forEach((entry, index) => {
  const scientificName = String(entry?.[2] || '').trim().toLowerCase()
  if (scientificName) byScientificName.set(scientificName, index)
})

const species = await prisma.birdSpecies.findMany({ select: { id: true, sciName: true } })
let matched = 0
for (const bird of species) {
  const index = byScientificName.get(String(bird.sciName || '').trim().toLowerCase())
  await prisma.birdSpecies.update({ where: { id: bird.id }, data: { aiClassIndex: index ?? null } })
  if (index !== undefined) matched += 1
}
console.log(JSON.stringify({ labels: labels.length, species: species.length, matched, unmatched: species.length - matched }))
await prisma.$disconnect()
