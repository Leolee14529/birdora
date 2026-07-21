import { AppError } from '../../utils/appError.js'

// 长度超过客户端可设置的公开 ID 上限，避免正常账号伪装成 tombstone。
export const ACCOUNT_TOMBSTONE_PREFIX = '__birdora_account_deleted__:'

export function isAccountTombstone(publicIdKey) {
  return typeof publicIdKey === 'string' && publicIdKey.startsWith(ACCOUNT_TOMBSTONE_PREFIX)
}

/**
 * Serialize account deletion with media/profile/diary writes. The SQL text is
 * static and userId remains a Prisma tagged-template parameter.
 */
export async function lockUserForMutation(tx, userId) {
  const rows = await tx.$queryRaw`
    SELECT
      id,
      public_id_key AS "publicIdKey",
      password_hash AS "passwordHash",
      avatar_media_id AS "avatarMediaId",
      CURRENT_TIMESTAMP AS "databaseNow"
    FROM users
    WHERE id = ${userId}
    FOR UPDATE
  `
  return rows[0] || null
}
export async function lockActiveUser(tx, userId) {
  const user = await lockUserForMutation(tx, userId)
  if (!user || isAccountTombstone(user.publicIdKey)) {
    throw new AppError('账号状态已变更，请重新登录', 409)
  }
  return user
}
