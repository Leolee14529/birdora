const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function verifiedPrivateAvatarUrl(user) {
  const media = user?.avatarMedia
  const trustedObjectKey = typeof media?.objectKey === 'string'
    && media.objectKey.startsWith(`${user.id}/avatar-draft/`)
    && /^[^\r\n]+\.jpg$/i.test(media.objectKey)

  if (!Number.isInteger(user?.avatarMediaId)
    || media?.id !== user.avatarMediaId
    || media.userId !== user.id
    || media.type !== 'image'
    || media.purpose !== 'avatar'
    || media.mimeType !== 'image/jpeg'
    || !Number.isInteger(media.size)
    || media.size <= 0
    || media.expiresAt !== null
    || !UUID_PATTERN.test(String(media.publicId || ''))
    || !trustedObjectKey) {
    return null
  }

  return `/api/media/content/${media.publicId}`
}

// 该序列化器只用于“本人”资料响应。头像 URL 仍要求 owner JWT 下载，
// 不回退到历史外链，也不暴露微信标识、密码摘要或内部规范化键。
export function serializeOwnUser(user) {
  const {
    passwordHash,
    publicIdKey,
    wxOpenid,
    wxUnionid,
    avatarMedia,
    avatarUrl,
    ...safe
  } = user
  return { ...safe, avatarUrl: verifiedPrivateAvatarUrl(user) }
}
