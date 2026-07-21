import prisma from '../../db/prisma.js'
import { assertProductionConfig } from '../../config/index.js'
import {
  AVATAR_DELETE_PENDING_PURPOSE,
  EXPIRY_DELETE_PENDING_PURPOSE,
  MEDIA_UPLOAD_STAGED_PURPOSE,
  MEDIA_DELETE_PENDING_PURPOSE,
  OBJECT_DELETE_CLAIMED_PURPOSE,
  RECOGNITION_TASK_PURPOSE,
  purgeClaimedMedia
} from '../media/media.service.js'
import { cleanupAccountTombstones } from '../user/accountDeletion.cleanup.js'

const EXPIRABLE_PURPOSES = [
  'recognition',
  RECOGNITION_TASK_PURPOSE,
  'diary-draft',
  'avatar-draft',
  MEDIA_UPLOAD_STAGED_PURPOSE
]
const RETRY_PURPOSES = [
  EXPIRY_DELETE_PENDING_PURPOSE,
  MEDIA_DELETE_PENDING_PURPOSE,
  AVATAR_DELETE_PENDING_PURPOSE,
  OBJECT_DELETE_CLAIMED_PURPOSE
]
const CLEANUP_CLAIM_LEASE_MS = 5 * 60 * 1000

function eligibleCleanupWhere(now, idRange = {}) {
  return {
    ...idRange,
    observationId: null,
    postId: null,
    avatarFor: null,
    OR: [
      {
        purpose: { in: RETRY_PURPOSES },
        OR: [{ expiresAt: null }, { expiresAt: { lt: now } }]
      },
      { purpose: { in: EXPIRABLE_PURPOSES }, expiresAt: { lt: now } }
    ]
  }
}

export async function cleanupExpired({ take = 100 } = {}) {
  const batchSize = Math.min(Math.max(Number(take) || 100, 1), 500)
  const snapshotTime = new Date()
  const newest = await prisma.mediaAsset.findFirst({
    where: eligibleCleanupWhere(snapshotTime),
    select: { id: true },
    orderBy: { id: 'desc' }
  })
  if (!newest) return { removed: 0, failed: 0 }

  let cursor = 0
  let removed = 0
  let failed = 0
  while (cursor < newest.id) {
    const expired = await prisma.mediaAsset.findMany({
      where: eligibleCleanupWhere(snapshotTime, { id: { gt: cursor, lte: newest.id } }),
      select: { id: true, objectKey: true, purpose: true },
      take: batchSize,
      orderBy: { id: 'asc' }
    })
    if (!expired.length) break

    for (const media of expired) {
      try {
        const claimTime = new Date()
        const claimedUntil = new Date(claimTime.getTime() + CLEANUP_CLAIM_LEASE_MS)
        const sourceState = RETRY_PURPOSES.includes(media.purpose)
          ? {
              purpose: media.purpose,
              OR: [{ expiresAt: null }, { expiresAt: { lt: claimTime } }]
            }
          : {
              purpose: { in: EXPIRABLE_PURPOSES },
              expiresAt: { lt: claimTime }
            }
        const claimed = await prisma.mediaAsset.updateMany({
          where: {
            id: media.id,
            ...sourceState,
            observationId: null,
            postId: null,
            avatarFor: null
          },
          data: { purpose: EXPIRY_DELETE_PENDING_PURPOSE, expiresAt: claimedUntil }
        })
        if (claimed.count !== 1) continue
        const deleted = await purgeClaimedMedia(media, {
          purpose: EXPIRY_DELETE_PENDING_PURPOSE,
          expiresAt: claimedUntil,
          observationId: null,
          postId: null,
          avatarFor: null
        }, {
          beforeDelete: (tx) => tx.recognitionTask.deleteMany({ where: { mediaId: media.id } })
        })
        // count=0 表示即时清理或另一安全流程已经收敛，不记为故障。
        if (deleted.removed) removed += 1
      } catch {
        failed += 1
        console.error('[EXPIRED_MEDIA_CLEANUP_FAILED]', { mediaId: media.id })
      }
    }
    cursor = expired.at(-1).id
  }
  return { removed, failed }
}

async function runCleanup() {
  const media = await cleanupExpired()
  const accounts = await cleanupAccountTombstones()
  return { media, accounts }
}

function safeErrorMeta(error) {
  return {
    name: typeof error?.name === 'string' ? error.name : 'Error',
    code: typeof error?.code === 'string' || typeof error?.code === 'number'
      ? error.code
      : null
  }
}

export async function runCleanupCli({
  validateConfig = assertProductionConfig,
  execute = runCleanup,
  disconnect = () => prisma.$disconnect()
} = {}) {
  try {
    validateConfig()
    const { media, accounts } = await execute()
    console.log(`removed ${media.removed} expired media; ${media.failed} media pending retry`)
    console.log(`finalized ${accounts.finalized} deleted accounts; ${accounts.pending} objects pending retry`)
  } catch (error) {
    console.error('[CLEANUP_RUN_FAILED]', safeErrorMeta(error))
    process.exitCode = 1
  } finally {
    try {
      await disconnect()
    } catch (error) {
      console.error('[CLEANUP_DISCONNECT_FAILED]', safeErrorMeta(error))
      process.exitCode = 1
    }
  }
}

if (process.argv[1]?.endsWith('recognition.cleanup.js')) {
  void runCleanupCli()
}
