import config, { assertProductionConfig } from '../../config/index.js'
import prisma from '../../db/prisma.js'
import { withCleanupJobLock } from '../../db/jobLock.js'
import { AppError } from '../../utils/appError.js'
import {
  MEDIA_UPLOAD_STAGED_PURPOSE,
  OBJECT_DELETE_CLAIMED_PURPOSE,
  purgeClaimedMedia
} from './media.service.js'

export const STAGED_RECONCILE_OFFLINE_CONFIRMATION =
  'all-api-writers-offline-old-credentials-revoked-and-request-bound-waited'
export const STAGED_RECONCILE_EXECUTE_TOKEN = 'execute-reviewed-staged-reconcile'

async function listBatch(take) {
  return prisma.mediaAsset.findMany({
    where: {
      purpose: MEDIA_UPLOAD_STAGED_PURPOSE,
      observationId: null,
      postId: null,
      avatarFor: null
    },
    select: {
      id: true,
      userId: true,
      objectKey: true,
      purpose: true,
      createdAt: true
    },
    take,
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }]
  })
}

async function executeBatch(staged) {
  let removed = 0
  let failed = 0
  for (const item of staged) {
    try {
      // 在已经停写并撤销旧能力后，先持久化改态，使任何误恢复的旧代码
      // 也无法通过 upload-staged 条件激活。
      const claimed = await prisma.mediaAsset.updateMany({
        where: {
          id: item.id,
          userId: item.userId,
          objectKey: item.objectKey,
          purpose: MEDIA_UPLOAD_STAGED_PURPOSE,
          observationId: null,
          postId: null,
          avatarFor: null
        },
        data: { purpose: OBJECT_DELETE_CLAIMED_PURPOSE, expiresAt: null }
      })
      if (claimed.count !== 1) continue
      const result = await purgeClaimedMedia(
        { ...item, purpose: OBJECT_DELETE_CLAIMED_PURPOSE },
        {
          userId: item.userId,
          purpose: OBJECT_DELETE_CLAIMED_PURPOSE,
          observationId: null,
          postId: null,
          avatarFor: null
        },
        {
          beforeDelete: (tx) => tx.recognitionTask.deleteMany({ where: { mediaId: item.id } })
        }
      )
      if (result.removed) removed += 1
    } catch {
      failed += 1
      console.error('[STAGED_RECONCILE_ITEM_FAILED]', { mediaId: item.id })
    }
  }
  const [remaining, pendingClaimed] = await Promise.all([
    prisma.mediaAsset.count({ where: { purpose: MEDIA_UPLOAD_STAGED_PURPOSE } }),
    prisma.mediaAsset.count({ where: { purpose: OBJECT_DELETE_CLAIMED_PURPOSE } })
  ])
  return {
    dryRun: false,
    scanned: staged.length,
    removed,
    failed,
    remaining,
    pendingClaimed
  }
}

export async function reconcileStagedUploads({
  offlineConfirmation,
  executeToken,
  take = 20
} = {}) {
  // assertProductionConfig 在 development 会 no-op，所以必须独立验证环境。
  if (config.nodeEnv !== 'production') throw new AppError('staged reconcile 仅允许在生产维护窗口运行', 409)
  assertProductionConfig()
  if (!config.maintenanceMode) throw new AppError('必须先开启全局维护模式并停掉全部 API writer', 409)
  if (!config.minio.erasureVerified) throw new AppError('bucket 版本擦除尚未验证', 409)

  const batchSize = Math.min(Math.max(Number(take) || 20, 1), 100)
  const locked = await withCleanupJobLock(async () => {
    const staged = await listBatch(batchSize)
    if (executeToken !== STAGED_RECONCILE_EXECUTE_TOKEN) {
      return {
        dryRun: true,
        scanned: staged.length,
        oldestCreatedAt: staged[0]?.createdAt || null
      }
    }
    if (offlineConfirmation !== STAGED_RECONCILE_OFFLINE_CONFIRMATION) {
      throw new AppError('缺少 API 全停机与旧写凭据撤销确认', 409)
    }
    return executeBatch(staged)
  })
  if (!locked.acquired) throw new AppError('已有清理任务运行，请稍后重试', 409)
  return locked.value
}

function safeErrorMeta(error) {
  return {
    name: typeof error?.name === 'string' ? error.name : 'Error',
    code: typeof error?.code === 'string' || typeof error?.code === 'number'
      ? error.code
      : null
  }
}

async function runCli() {
  try {
    const result = await reconcileStagedUploads({
      offlineConfirmation: process.env.BIRDORA_STAGED_RECONCILE_OFFLINE,
      executeToken: process.env.BIRDORA_STAGED_RECONCILE_EXECUTE,
      take: process.env.BIRDORA_STAGED_RECONCILE_TAKE
    })
    if (result.dryRun) {
      const oldestCreatedAt = result.oldestCreatedAt instanceof Date
        ? result.oldestCreatedAt.toISOString()
        : 'none'
      console.log(`dry-run: ${result.scanned} staged uploads in next batch; oldest ${oldestCreatedAt}`)
    } else {
      console.log(
        `reconciled ${result.removed}/${result.scanned} staged uploads; `
        + `${result.failed} failed; ${result.remaining} staged and `
        + `${result.pendingClaimed} claimed markers remaining`
      )
    }
  } catch (error) {
    console.error('[STAGED_RECONCILE_FAILED]', safeErrorMeta(error))
    process.exitCode = 1
  } finally {
    await prisma.$disconnect().catch(() => { process.exitCode = 1 })
  }
}

if (process.argv[1]?.endsWith('stagedUpload.reconcile.js')) {
  void runCli()
}
