function locatorClauses(locator) {
  const value = typeof locator === 'string' ? { email: locator } : (locator || {})
  const clauses = []
  if (value.email) clauses.push({ email: value.email })
  if (Number.isInteger(value.userId) && value.userId > 0) clauses.push({ id: value.userId })
  if (value.publicIdKey) clauses.push({ publicIdKey: value.publicIdKey })
  if (!clauses.length) throw new Error('E2E 清理定位信息不完整')
  return clauses
}

async function removeTestUser(prisma, locator) {
  await prisma.$transaction(async (tx) => {
    const clauses = locatorClauses(locator)
    const user = await tx.user.findFirst({
      where: clauses.length === 1 ? clauses[0] : { OR: clauses },
      select: { id: true }
    })
    if (!user) return

    const userId = user.id
    await tx.user.update({ where: { id: userId }, data: { avatarMediaId: null } })
    const [observations, posts, media] = await Promise.all([
      tx.observation.findMany({ where: { userId }, select: { id: true } }),
      tx.post.findMany({ where: { userId }, select: { id: true } }),
      tx.mediaAsset.findMany({ where: { userId }, select: { id: true } })
    ])
    const observationIds = observations.map((item) => item.id)
    const postIds = posts.map((item) => item.id)
    const mediaIds = media.map((item) => item.id)
    await tx.recognitionTask.deleteMany({
      where: {
        OR: [
          { userId },
          ...(observationIds.length ? [{ observationId: { in: observationIds } }] : []),
          ...(mediaIds.length ? [{ mediaId: { in: mediaIds } }] : [])
        ]
      }
    })
    await tx.reviewTask.deleteMany({
      where: {
        OR: [
          { userId },
          ...(observationIds.length ? [{ observationId: { in: observationIds } }] : [])
        ]
      }
    })
    if (observationIds.length) {
      await tx.mediaAsset.updateMany({
        where: { userId: { not: userId }, observationId: { in: observationIds } },
        data: { observationId: null }
      })
    }
    if (postIds.length) {
      await tx.mediaAsset.updateMany({
        where: { userId: { not: userId }, postId: { in: postIds } },
        data: { postId: null }
      })
    }
    await tx.mediaAsset.deleteMany({ where: { userId } })
    await tx.userAchievement.deleteMany({ where: { userId } })
    await tx.favorite.deleteMany({ where: { userId } })
    await tx.device.deleteMany({ where: { userId } })
    await tx.message.deleteMany({ where: { userId } })
    await tx.post.deleteMany({ where: { userId } })
    await tx.observation.deleteMany({ where: { userId } })
    await tx.user.delete({ where: { id: userId } })
  })
}

export async function removeAllTestUsers(prisma, locators) {
  const errors = []
  for (const locator of locators) {
    try {
      await removeTestUser(prisma, locator)
    } catch (error) {
      errors.push(error)
    }
  }
  if (errors.length) throw new AggregateError(errors, 'E2E 测试用户清理失败')
}

export async function assertTestUsersAbsent(prisma, locators) {
  const clauses = locators.flatMap(locatorClauses)
  const remaining = await prisma.user.findMany({
    where: { OR: clauses },
    select: { id: true }
  })
  if (remaining.length) throw new Error(`E2E 清理后仍残留 ${remaining.length} 个测试用户`)
}

export async function cleanupTestUsersAndDisconnect(prisma, locators) {
  const errors = []
  try {
    await removeAllTestUsers(prisma, locators)
  } catch (error) {
    errors.push(error)
  }
  try {
    await assertTestUsersAbsent(prisma, locators)
  } catch (error) {
    errors.push(error)
  }
  try {
    await prisma.$disconnect()
  } catch (error) {
    errors.push(error)
  }
  if (errors.length) throw new AggregateError(errors, 'E2E 清理或数据库断开失败')
}
