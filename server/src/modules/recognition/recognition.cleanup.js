import prisma from '../../db/prisma.js'
import { deleteObject } from '../media/media.service.js'

export async function cleanupExpired() {
  const expired = await prisma.mediaAsset.findMany({
    where: { expiresAt: { lt: new Date() }, observationId: null, postId: null, avatarFor: null },
    select: { id: true, objectKey: true }
  })
  for (const media of expired) {
    await deleteObject(media.objectKey)
    await prisma.recognitionTask.deleteMany({ where: { mediaId: media.id } })
    await prisma.mediaAsset.delete({ where: { id: media.id } })
  }
  return expired.length
}

if (process.argv[1]?.endsWith('recognition.cleanup.js')) cleanupExpired().then((count) => {
  console.log(`removed ${count} expired recognition media`)
}).finally(() => prisma.$disconnect())
