import 'dotenv/config'
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import request from 'supertest'
import {
  assertE2eDatabaseSafety,
  verifyConnectedE2eDatabase
} from './helpers/e2e-database-guard.js'
import {
  assertTestUsersAbsent,
  cleanupTestUsersAndDisconnect,
  removeAllTestUsers
} from './helpers/e2e-cleanup.js'

if (process.env.BIRDORA_E2E_PREFLIGHT_PASSED !== 'true') {
  throw new Error('Refusing database E2E: run npm run test:e2e so the independent preflight executes first')
}

const e2eTarget = assertE2eDatabaseSafety({
  optIn: process.env.BIRDORA_E2E_ALLOW_DB,
  databaseUrl: process.env.DATABASE_URL,
  expectedDatabaseName: process.env.BIRDORA_E2E_DB_NAME,
  expectedDatabaseUser: process.env.BIRDORA_E2E_DB_USER,
  expectedSentinel: process.env.BIRDORA_E2E_DB_SENTINEL
})

const { default: prisma } = await import('../src/db/prisma.js')
try {
  await verifyConnectedE2eDatabase(prisma, e2eTarget)
} catch (error) {
  await prisma.$disconnect().catch(() => {})
  throw error
}
const { createApp } = await import('../src/app.js')

const app = createApp()
const TEST_EMAIL = 'e2e-primary@birdora.invalid'
const TEST_EMAIL_2 = 'e2e-secondary@birdora.invalid'
const TEST_ACCOUNTS = [{ email: TEST_EMAIL }, { email: TEST_EMAIL_2 }]

let token
let speciesId
let obsId
let secondToken
let avatarMediaId

describe('API 端到端（连真库）', () => {
  beforeAll(async () => {
    // 清理上次测试残留，保证可重复运行
    await removeAllTestUsers(prisma, TEST_ACCOUNTS)
    await assertTestUsersAbsent(prisma, TEST_ACCOUNTS)
  })

  afterAll(async () => {
    await cleanupTestUsersAndDisconnect(prisma, TEST_ACCOUNTS)
  })

  it('GET /api/species 能搜到翠鸟', async () => {
    const res = await request(app).get('/api/species').query({ keyword: '翠鸟' })
    expect(res.body.code).toBe(0)
    expect(res.body.data.total).toBeGreaterThan(0)
    speciesId = res.body.data.items[0].id
  })

  it('POST /api/auth/register 注册拿 token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: TEST_EMAIL, password: '123456', birthday: '2000-01-01' })
    expect(res.body.code).toBe(0)
    expect(res.body.data.token).toBeTruthy()
    expect(res.body.data.user.birthday).toContain('2000-01-01')
    TEST_ACCOUNTS[0].userId = res.body.data.user.id
    TEST_ACCOUNTS[0].publicIdKey = res.body.data.user.publicId.toLocaleLowerCase('en-US')
    token = res.body.data.token
  })

  it('POST /api/auth/login 登录成功', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: TEST_EMAIL, password: '123456' })
    expect(res.body.code).toBe(0)
    expect(res.body.data.token).toBeTruthy()
  })

  it('POST /api/auth/login 错误密码失败', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: TEST_EMAIL, password: 'wrong' })
    expect(res.status).toBe(401)
  })

  it('GET /api/auth/me 带 token 拿到用户', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`)
    expect(res.body.code).toBe(0)
    expect(res.body.data.email).toBe(TEST_EMAIL)
    expect(res.body.data.passwordHash).toBeUndefined()
  })

  it('GET /api/auth/me 无 token 返回 401', async () => {
    const res = await request(app).get('/api/auth/me')
    expect(res.status).toBe(401)
  })

  it('PUT /api/users/me 只更新客户端可编辑资料', async () => {
    const before = await request(app).get('/api/users/me').set('Authorization', `Bearer ${token}`)
    const res = await request(app)
      .put('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        publicId: '观鸟 测试号',
        nickname: '测试观鸟人',
        gender: '保密',
        birthday: '1995-05-20',
        region: '广东省 深圳市 南山区',
        signature: '记录每一次相遇'
      })
    expect(res.status).toBe(200)
    expect(res.body.data).toMatchObject({
      publicId: '观鸟 测试号',
      nickname: '测试观鸟人',
      gender: '保密',
      region: '广东省 深圳市 南山区',
      signature: '记录每一次相遇'
    })
    expect(res.body.data.level).toBe(before.body.data.level)
    expect(res.body.data.joinedAt).toBe(before.body.data.joinedAt)
    expect(res.body.data.passwordHash).toBeUndefined()
    expect(res.body.data.publicIdKey).toBeUndefined()
  })

  it('PUT /api/users/me 拒绝修改系统只读资料和非法资料', async () => {
    const beforeReadOnlyPatch = await request(app)
      .get('/api/users/me')
      .set('Authorization', `Bearer ${token}`)

    const readOnlyLevel = await request(app)
      .put('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ level: 12 })
    expect(readOnlyLevel.status).toBe(400)

    const readOnlyJoinedAt = await request(app)
      .put('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ joinedAt: '2023-03-15' })
    expect(readOnlyJoinedAt.status).toBe(400)

    const mixedReadOnlyPatch = await request(app)
      .put('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ nickname: '不应写入', level: null, joinedAt: null })
    expect(mixedReadOnlyPatch.status).toBe(400)
    expect(mixedReadOnlyPatch.body).toMatchObject({ code: 400, message: '等级由系统维护，不能修改' })

    const unchanged = await request(app).get('/api/users/me').set('Authorization', `Bearer ${token}`)
    expect(unchanged.body.data).toMatchObject({
      nickname: beforeReadOnlyPatch.body.data.nickname,
      level: beforeReadOnlyPatch.body.data.level
    })
    expect(unchanged.body.data.joinedAt).toBe(beforeReadOnlyPatch.body.data.joinedAt)

    const invalidGender = await request(app)
      .put('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ gender: '未知选项' })
    expect(invalidGender.status).toBe(400)
  })

  it('公开 ID 按 NFC 和拉丁字母大小写唯一', async () => {
    const register = await request(app)
      .post('/api/auth/register')
      .send({ email: TEST_EMAIL_2, password: '123456' })
    secondToken = register.body.data.token
    TEST_ACCOUNTS[1].userId = register.body.data.user.id
    TEST_ACCOUNTS[1].publicIdKey = register.body.data.user.publicId.toLocaleLowerCase('en-US')
    const first = await request(app)
      .put('/api/users/me')
      .set('Authorization', `Bearer ${secondToken}`)
      .send({ publicId: 'Case ID' })
    expect(first.status).toBe(200)

    const conflict = await request(app)
      .put('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ publicId: 'case id' })
    expect(conflict.status).toBe(409)
  })

  it('手动日记只原子绑定本人未过期草稿图片', async () => {
    const [owner, other] = await Promise.all([
      prisma.user.findFirst({ where: { email: TEST_EMAIL } }),
      prisma.user.findFirst({ where: { email: TEST_EMAIL_2 } })
    ])
    const [ownDraft, otherDraft] = await Promise.all([
      prisma.mediaAsset.create({
        data: {
          userId: owner.id,
          objectKey: `${owner.id}/diary-draft/e2e-own.jpg`,
          type: 'image',
          purpose: 'diary-draft',
          expiresAt: new Date(Date.now() + 60_000),
          mimeType: 'image/jpeg',
          size: 128
        }
      }),
      prisma.mediaAsset.create({
        data: {
          userId: other.id,
          objectKey: `${other.id}/diary-draft/e2e-other.jpg`,
          type: 'image',
          purpose: 'diary-draft',
          expiresAt: new Date(Date.now() + 60_000),
          mimeType: 'image/jpeg',
          size: 128
        }
      })
    ])

    const forbidden = await request(app)
      .post('/api/observations')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: '不应部分创建', mediaIds: [ownDraft.id, otherDraft.id] })
    expect(forbidden.status).toBe(400)
    expect(await prisma.observation.count({ where: { userId: owner.id, title: '不应部分创建' } })).toBe(0)
    expect((await prisma.mediaAsset.findUnique({ where: { id: ownDraft.id } })).observationId).toBeNull()

    const created = await request(app)
      .post('/api/observations')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: '私人图片日记', mediaIds: [ownDraft.id] })
    expect(created.status).toBe(200)
    expect(created.body.data.source).toBe('manual')
    expect(created.body.data.mediaAssets).toHaveLength(1)
    expect(created.body.data.mediaAssets[0]).toMatchObject({
      id: ownDraft.id,
      purpose: 'observation',
      contentUrl: expect.stringMatching(/^\/api\/media\/content\//)
    })
    expect(created.body.data.mediaAssets[0].objectKey).toBeUndefined()
    const bound = await prisma.mediaAsset.findUnique({ where: { id: ownDraft.id } })
    expect(bound.observationId).toBe(created.body.data.id)
    expect(bound.expiresAt).toBeNull()
  })

  it('头像只能绑定当前用户拥有的图片媒体', async () => {
    const second = await prisma.user.findFirst({ where: { email: TEST_EMAIL_2 } })
    const media = await prisma.mediaAsset.create({
      data: {
        userId: second.id,
        objectKey: `${second.id}/avatar-draft/e2e-avatar.jpg`,
        type: 'image',
        purpose: 'avatar-draft',
        expiresAt: new Date(Date.now() + 60_000),
        mimeType: 'image/jpeg',
        size: 128
      }
    })
    avatarMediaId = media.id

    const forbidden = await request(app)
      .put('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ avatarMediaId })
    expect(forbidden.status).toBe(400)

    const allowed = await request(app)
      .put('/api/users/me')
      .set('Authorization', `Bearer ${secondToken}`)
      .send({ avatarMediaId })
    expect(allowed.status).toBe(200)
    expect(allowed.body.data.avatarUrl).toBe(`/api/media/content/${media.publicId}`)
  })

  it('POST /api/observations 创建观测记录', async () => {
    const res = await request(app)
      .post('/api/observations')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: '西溪清晨观测', locationName: '杭州·西溪湿地', status: 'pending', speciesId })
    expect(res.body.code).toBe(0)
    expect(res.body.data.status).toBe('pending')
    obsId = res.body.data.id
  })

  it('GET /api/observations?status=pending 列表含刚建记录', async () => {
    const res = await request(app)
      .get('/api/observations')
      .query({ status: 'pending' })
      .set('Authorization', `Bearer ${token}`)
    expect(res.body.code).toBe(0)
    expect(res.body.data.total).toBeGreaterThanOrEqual(1)
    expect(res.body.data.items[0].species).toBeTruthy()
  })

  it('PUT /api/observations/:id 状态流转到 confirmed', async () => {
    const res = await request(app)
      .put(`/api/observations/${obsId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'confirmed' })
    expect(res.body.code).toBe(0)
    expect(res.body.data.status).toBe('confirmed')
  })

  it('GET /api/users/me/stats 统计正确', async () => {
    const res = await request(app).get('/api/users/me/stats').set('Authorization', `Bearer ${token}`)
    expect(res.body.code).toBe(0)
    expect(res.body.data.observations).toBeGreaterThanOrEqual(1)
    expect(res.body.data.species).toBeGreaterThanOrEqual(1)
  })

  it('识别结果确认会原子创建记录并支持幂等', async () => {
    const user = await prisma.user.findFirst({ where: { email: TEST_EMAIL } })
    const media = await prisma.mediaAsset.create({
      data: {
        userId: user.id,
        objectKey: `${user.id}/tests/recognition.jpg`,
        type: 'image',
        purpose: 'recognition',
        expiresAt: new Date(Date.now() + 3600000),
        mimeType: 'image/jpeg',
        size: 128
      }
    })
    const task = await prisma.recognitionTask.create({
      data: {
        userId: user.id,
        mediaId: media.id,
        status: 'succeeded',
        candidates: [{ rank: 1, speciesId, confidence: 0.8 }],
        expiresAt: new Date(Date.now() + 3600000)
      }
    })
    const first = await request(app)
      .post(`/api/recognitions/${task.id}/confirm`)
      .set('Authorization', `Bearer ${token}`)
      .send({ speciesId })
    expect(first.status).toBe(200)
    expect(first.body.data.source).toBe('ai')
    expect(first.body.data.mediaAssets[0].purpose).toBe('observation')

    const second = await request(app)
      .post(`/api/recognitions/${task.id}/confirm`)
      .set('Authorization', `Bearer ${token}`)
      .send({ speciesId })
    expect(second.body.data.id).toBe(first.body.data.id)
  })

  it('DELETE /api/users/me 校验密码并准确报告注销/清理状态', async () => {
    const wrong = await request(app)
      .delete('/api/users/me')
      .set('Authorization', `Bearer ${secondToken}`)
      .send({ password: 'wrong-password' })
    expect(wrong.status).toBe(400)

    const deleted = await request(app)
      .delete('/api/users/me')
      .set('Authorization', `Bearer ${secondToken}`)
      .send({ password: '123456' })
    expect(deleted.status).toBe(200)
    expect(deleted.body.data.deletionAccepted).toBe(true)
    expect(deleted.body.data.deleted).toBe(deleted.body.data.storageErasureComplete)
    expect(deleted.body.data.cleanupPending).toBe(!deleted.body.data.deleted)

    const user = await prisma.user.findFirst({ where: { email: TEST_EMAIL_2 } })
    expect(user).toBeNull()
    const byId = await prisma.user.findUnique({ where: { id: TEST_ACCOUNTS[1].userId } })
    if (deleted.body.data.deleted) expect(byId).toBeNull()
    else expect(byId.publicIdKey).toMatch(/^__birdora_account_deleted__:/)
  })
})
