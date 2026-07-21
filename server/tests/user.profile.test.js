import { beforeEach, describe, expect, it, vi } from 'vitest'

const prisma = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    update: vi.fn()
  },
  mediaAsset: {
    findFirst: vi.fn()
  }
}))

vi.mock('../src/db/prisma.js', () => ({ default: prisma }))

import { getProfile, updateProfile } from '../src/modules/user/user.service.js'

describe('用户资料服务', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('校验并映射全部客户端可编辑字段', async () => {
    prisma.mediaAsset.findFirst.mockResolvedValue({ id: 9 })
    prisma.user.update.mockImplementation(async ({ data }) => ({
      id: 1,
      passwordHash: 'secret',
      avatarMedia: { id: 9 },
      ...data
    }))

    const result = await updateProfile(1, {
      publicId: '  观鸟 Case  ',
      nickname: '观鸟人',
      gender: '保密',
      birthday: '1995-05-20',
      region: '广东省 深圳市 南山区',
      signature: '记录自然',
      avatarMediaId: 9
    })

    const call = prisma.user.update.mock.calls[0][0]
    expect(prisma.mediaAsset.findFirst).toHaveBeenCalledWith({
      where: {
        id: 9,
        userId: 1,
        type: 'image',
        purpose: { in: ['avatar-draft', 'avatar', 'general'] },
        observationId: null,
        postId: null,
        OR: [{ expiresAt: null }, { expiresAt: { gt: expect.any(Date) } }]
      },
      select: { id: true }
    })
    expect(call.data.publicId).toBe('观鸟 Case')
    expect(call.data.publicIdKey).toBe('观鸟 case')
    expect(call.data.birthday).toEqual(new Date('1995-05-20T00:00:00.000Z'))
    expect(result.avatarUrl).toBe('/media/9/avatar')
    expect(result.passwordHash).toBeUndefined()
    expect(result.publicIdKey).toBeUndefined()
    expect(result.avatarMedia).toBeUndefined()
  })

  it.each([
    [{ level: 12 }, '等级由系统维护，不能修改'],
    [{ joinedAt: '2023-03-15' }, '加入时间由系统维护，不能修改'],
    [{ gender: '其他' }, '性别选项不正确'],
    [{ nickname: '' }, '昵称需要 1–30 个字符'],
    [{ publicId: 'x' }, '公开 ID 必须为 2–20 个可见字符']
  ])('拒绝非法资料 %#', async (patch, message) => {
    await expect(updateProfile(1, patch)).rejects.toMatchObject({ message, status: 400 })
    expect(prisma.user.update).not.toHaveBeenCalled()
  })

  it('含只读字段的混合补丁整包原子拒绝', async () => {
    await expect(updateProfile(1, {
      nickname: '不应写入',
      level: null,
      joinedAt: null
    })).rejects.toMatchObject({ message: '等级由系统维护，不能修改', status: 400 })
    expect(prisma.user.update).not.toHaveBeenCalled()
  })

  it('公开 ID 唯一冲突返回 409', async () => {
    prisma.user.update.mockRejectedValue({ code: 'P2002' })
    await expect(updateProfile(1, { publicId: 'Case ID' })).rejects.toMatchObject({
      message: '公开 ID 已被使用',
      status: 409
    })
  })

  it('拒绝绑定其他用户或非图片媒体', async () => {
    prisma.mediaAsset.findFirst.mockResolvedValue(null)
    await expect(updateProfile(1, { avatarMediaId: 99 })).rejects.toMatchObject({
      message: '头像图片不存在或不属于当前用户',
      status: 400
    })
    expect(prisma.user.update).not.toHaveBeenCalled()
  })

  it('资料响应使用稳定头像路径', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 1,
      publicId: 'birdora-1',
      publicIdKey: 'birdora-1',
      passwordHash: 'secret',
      avatarMediaId: 9,
      avatarMedia: { id: 9 }
    })
    const result = await getProfile(1)
    expect(result.avatarUrl).toBe('/media/9/avatar')
    expect(result.passwordHash).toBeUndefined()
    expect(result.publicIdKey).toBeUndefined()
  })
})
