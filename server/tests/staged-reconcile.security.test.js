import { beforeEach, describe, expect, it, vi } from 'vitest'

const config = vi.hoisted(() => ({
  nodeEnv: 'production',
  maintenanceMode: true,
  minio: { erasureVerified: true }
}))
const assertProductionConfig = vi.hoisted(() => vi.fn())
const prisma = vi.hoisted(() => ({
  mediaAsset: {
    findMany: vi.fn(),
    updateMany: vi.fn(),
    count: vi.fn()
  },
  recognitionTask: { deleteMany: vi.fn() },
  $disconnect: vi.fn()
}))
const jobLock = vi.hoisted(() => ({ withCleanupJobLock: vi.fn() }))
const media = vi.hoisted(() => ({
  MEDIA_UPLOAD_STAGED_PURPOSE: 'upload-staged',
  OBJECT_DELETE_CLAIMED_PURPOSE: 'object-delete-claimed',
  purgeClaimedMedia: vi.fn()
}))

vi.mock('../src/config/index.js', () => ({ default: config, assertProductionConfig }))
vi.mock('../src/db/prisma.js', () => ({ default: prisma }))
vi.mock('../src/db/jobLock.js', () => jobLock)
vi.mock('../src/modules/media/media.service.js', () => media)

import {
  reconcileStagedUploads,
  STAGED_RECONCILE_EXECUTE_TOKEN,
  STAGED_RECONCILE_OFFLINE_CONFIRMATION
} from '../src/modules/media/stagedUpload.reconcile.js'

const staged = {
  id: 31,
  userId: 7,
  objectKey: '7/diary-draft/generation.jpg',
  purpose: 'upload-staged',
  createdAt: new Date('2026-07-20T00:00:00.000Z')
}

describe('staged writer marker 专用离线 reconcile', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    config.nodeEnv = 'production'
    config.maintenanceMode = true
    config.minio.erasureVerified = true
    prisma.mediaAsset.findMany.mockResolvedValue([staged])
    prisma.mediaAsset.updateMany.mockResolvedValue({ count: 1 })
    prisma.mediaAsset.count.mockResolvedValue(0)
    media.purgeClaimedMedia.mockResolvedValue({ removed: true, objectDeleted: true })
    jobLock.withCleanupJobLock.mockImplementation(async (work) => ({
      acquired: true,
      value: await work()
    }))
  })

  it('非 production 即使有 token 也 fail closed', async () => {
    config.nodeEnv = 'development'

    await expect(reconcileStagedUploads({
      offlineConfirmation: STAGED_RECONCILE_OFFLINE_CONFIRMATION,
      executeToken: STAGED_RECONCILE_EXECUTE_TOKEN
    })).rejects.toMatchObject({ status: 409 })

    expect(jobLock.withCleanupJobLock).not.toHaveBeenCalled()
  })

  it('默认只 dry-run 预览，不改 marker 或对象', async () => {
    const result = await reconcileStagedUploads()

    expect(assertProductionConfig).toHaveBeenCalledOnce()
    expect(result).toEqual({
      dryRun: true,
      scanned: 1,
      oldestCreatedAt: staged.createdAt
    })
    expect(prisma.mediaAsset.updateMany).not.toHaveBeenCalled()
    expect(media.purgeClaimedMedia).not.toHaveBeenCalled()
  })

  it('execute token 没有全过程停机确认时仍拒绝删除', async () => {
    await expect(reconcileStagedUploads({
      executeToken: STAGED_RECONCILE_EXECUTE_TOKEN
    })).rejects.toMatchObject({ status: 409 })

    expect(prisma.mediaAsset.updateMany).not.toHaveBeenCalled()
  })

  it('双重确认后先持久改态，再执行幂等对象清理', async () => {
    const result = await reconcileStagedUploads({
      offlineConfirmation: STAGED_RECONCILE_OFFLINE_CONFIRMATION,
      executeToken: STAGED_RECONCILE_EXECUTE_TOKEN
    })

    expect(prisma.mediaAsset.updateMany).toHaveBeenCalledWith({
      where: {
        id: 31,
        userId: 7,
        objectKey: staged.objectKey,
        purpose: 'upload-staged',
        observationId: null,
        postId: null,
        avatarFor: null
      },
      data: { purpose: 'object-delete-claimed', expiresAt: null }
    })
    expect(media.purgeClaimedMedia).toHaveBeenCalledOnce()
    expect(result).toEqual({
      dryRun: false,
      scanned: 1,
      removed: 1,
      failed: 0,
      remaining: 0,
      pendingClaimed: 0
    })
  })

  it('维护锁被其他 cleanup 占用时拒绝执行', async () => {
    jobLock.withCleanupJobLock.mockResolvedValueOnce({ acquired: false, value: null })

    await expect(reconcileStagedUploads()).rejects.toMatchObject({ status: 409 })
    expect(prisma.mediaAsset.updateMany).not.toHaveBeenCalled()
  })
})
