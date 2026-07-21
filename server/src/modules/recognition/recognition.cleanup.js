import prisma from '../../db/prisma.js'
import { deleteObject } from '../media/media.service.js'

const EXPIRED_DELETE_PENDING_PURPOSE = 'expiry-delete-pending'

export async function cleanupExpired() {
  const expired = await prisma.mediaAsset.findMany({
    where: { expiresAt: { lt: new Date() }, observationId: null, postId: null, avatarFor: null },
    select: { id: true, objectKey: true }
  })
  let removed = 0
  let failed = 0
  for (const media of expired) {
    try {
      const claimed = await prisma.mediaAsset.updateMany({
        where: {
          id: media.id,
          expiresAt: { lt: new Date() },
          observationId: null,
          postId: null,
          avatarFor: null
        },
        data: { purpose: EXPIRED_DELETE_PENDING_PURPOSE }
      })
      if (claimed.count !== 1) continue
      await deleteObject(media.objectKey)
      const deleted = await prisma.$transaction(async (tx) => {
        await tx.recognitionTask.deleteMany({ where: { mediaId: media.id } })
        return tx.mediaAsset.deleteMany({
          where: {
            id: media.id,
            purpose: EXPIRED_DELETE_PENDING_PURPOSE,
            observationId: null,
            postId: null,
            avatarFor: null
          }
        })
      })
      if (deleted.count === 1) removed += 1
      else {
        failed += 1
        console.error('[EXPIRED_MEDIA_CLEANUP_FAILED]', { mediaId: media.id })
      }
    } catch {
      failed += 1
      console.error('[EXPIRED_MEDIA_CLEANUP_FAILED]', { mediaId: media.id })
    }
  }
  return { removed, failed }
}

if (process.argv[1]?.endsWith('recognition.cleanup.js')) cleanupExpired().then(({ removed, failed }) => {
  console.log(`removed ${removed} expired media; ${failed} pending retry`)
}).finally(() => prisma.$disconnect())
