import prisma from '../../db/prisma.js'
import { assertProductionConfig } from '../../config/index.js'
import { MINIO_REQUEST_TIMEOUT_MS } from '../../db/minio.js'
import { withCleanupJobLock } from '../../db/jobLock.js'
import {
  AVATAR_DELETE_PENDING_PURPOSE,
  EXPIRY_DELETE_PENDING_PURPOSE,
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
  'avatar-draft'
]
const RETRY_PURPOSES = [
  EXPIRY_DELETE_PENDING_PURPOSE,
  MEDIA_DELETE_PENDING_PURPOSE,
  AVATAR_DELETE_PENDING_PURPOSE,
  OBJECT_DELETE_CLAIMED_PURPOSE
]
const CLEANUP_CLAIM_LEASE_MS = 5 * 60 * 1000
const CLEANUP_WALL_CLOCK_BUDGET_MS = Math.max(MINIO_REQUEST_TIMEOUT_MS + 10_000, 70_000)

async function databaseNow() {
  const rows = await prisma.$queryRaw`SELECT CURRENT_TIMESTAMP AS "now"`
  const now = rows[0]?.now
  if (!(now instanceof Date)) throw new Error('database clock unavailable')
  return now
}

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

export async function cleanupExpired({
  take = 20,
  deadlineAt = Date.now() + CLEANUP_WALL_CLOCK_BUDGET_MS
} = {}) {
  const batchSize = Math.min(Math.max(Number(take) || 20, 1), 100)
  const snapshotTime = await databaseNow()
  let removed = 0
  let failed = 0
  let scanned = 0
  let budgetExhausted = false
  const expired = await prisma.mediaAsset.findMany({
    where: eligibleCleanupWhere(snapshotTime),
    select: { id: true, objectKey: true, purpose: true },
    take: batchSize,
    // NULL retry timestamps first; a failed item is moved five minutes into
    // the future, so it cannot permanently occupy the head window.
    orderBy: [
      { expiresAt: { sort: 'asc', nulls: 'first' } },
      { id: 'asc' }
    ]
  })

  for (const media of expired) {
    if (Date.now() >= deadlineAt) {
      budgetExhausted = true
      break
    }
    scanned += 1
    try {
      const claimTime = await databaseNow()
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
  return { scanned, removed, failed, budgetExhausted }
}

export async function getStagedUploadBacklog() {
  const backlog = await prisma.mediaAsset.aggregate({
    where: { purpose: 'upload-staged' },
    _count: { id: true },
    _min: { createdAt: true }
  })
  return {
    count: backlog._count.id,
    oldestCreatedAt: backlog._min.createdAt || null
  }
}

export async function runCleanup() {
  const locked = await withCleanupJobLock(async () => {
    const deadlineAt = Date.now() + CLEANUP_WALL_CLOCK_BUDGET_MS
    // 媒体和账号各自有小批量预算，并行启动，避免一侧 60 秒对象存储
    // 超时让另一侧整轮饥饿。
    const settled = await Promise.allSettled([
      cleanupExpired({ take: 20, deadlineAt }),
      cleanupAccountTombstones({ take: 5, maxMediaPerUser: 5, deadlineAt }),
      getStagedUploadBacklog()
    ])
    const failures = settled.filter((result) => result.status === 'rejected')
    if (failures.length) {
      throw new AggregateError(
        failures.map((result) => result.reason),
        'one or more cleanup branches failed'
      )
    }
    const [media, accounts, staged] = settled.map((result) => result.value)
    if (staged.count > 0) {
      console.warn('[MEDIA_STAGED_RECONCILE_REQUIRED]', staged)
    }
    return { media, accounts, staged }
  })
  return locked.acquired
    ? { skipped: false, ...locked.value }
    : { skipped: true, media: null, accounts: null, staged: null }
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
    const { skipped, media, accounts } = await execute()
    if (skipped) {
      console.log('cleanup skipped: another process holds the global job lock')
      return
    }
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
