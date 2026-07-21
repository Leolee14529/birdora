async function removeTestUser(prisma, email) {
  await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { email }, select: { id: true } })
    if (!user) return

    const userId = user.id
    await tx.user.update({ where: { id: userId }, data: { avatarMediaId: null } })
    await tx.recognitionTask.deleteMany({ where: { userId } })
    await tx.reviewTask.deleteMany({ where: { userId } })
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

export async function removeAllTestUsers(prisma, emails) {
  const errors = []
  for (const email of emails) {
    try {
      await removeTestUser(prisma, email)
    } catch (error) {
      errors.push(error)
    }
  }
  if (errors.length) throw new AggregateError(errors, 'E2E 测试用户清理失败')
}

export async function assertTestUsersAbsent(prisma, emails) {
  const remaining = await prisma.user.findMany({
    where: { email: { in: emails } },
    select: { id: true }
  })
  if (remaining.length) throw new Error(`E2E 清理后仍残留 ${remaining.length} 个测试用户`)
}

export async function cleanupTestUsersAndDisconnect(prisma, emails) {
  const errors = []
  try {
    await removeAllTestUsers(prisma, emails)
  } catch (error) {
    errors.push(error)
  }
  try {
    await assertTestUsersAbsent(prisma, emails)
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
