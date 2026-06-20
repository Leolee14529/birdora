import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import prisma from '../src/db/prisma.js'

const app = createApp()
const TEST_EMAIL = 'e2e@birdora.com'
const TEST_EMAIL_2 = 'e2e-profile-2@birdora.com'

let token
let speciesId
let obsId
let secondToken
let avatarMediaId

async function removeTestUser(email) {
  const u = await prisma.user.findFirst({ where: { email } })
  if (!u) return
  await prisma.user.update({ where: { id: u.id }, data: { avatarMediaId: null } })
  await prisma.recognitionTask.deleteMany({ where: { userId: u.id } })
  await prisma.reviewTask.deleteMany({ where: { userId: u.id } })
  await prisma.observation.deleteMany({ where: { userId: u.id } })
  await prisma.mediaAsset.deleteMany({ where: { userId: u.id } })
  await prisma.user.delete({ where: { id: u.id } })
}

describe('API 端到端（连真库）', () => {
  beforeAll(async () => {
    // 清理上次测试残留，保证可重复运行
    await removeTestUser(TEST_EMAIL)
    await removeTestUser(TEST_EMAIL_2)
  })

  afterAll(async () => {
    await prisma.$disconnect()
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

  it('PUT /api/users/me 可更新全部可编辑资料', async () => {
    const res = await request(app)
      .put('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        publicId: '观鸟 测试号',
        nickname: '测试观鸟人',
        level: 12,
        gender: '保密',
        birthday: '1995-05-20',
        region: '广东省 深圳市 南山区',
        signature: '记录每一次相遇',
        joinedAt: '2023-03-15'
      })
    expect(res.status).toBe(200)
    expect(res.body.data).toMatchObject({
      publicId: '观鸟 测试号',
      nickname: '测试观鸟人',
      level: 12,
      gender: '保密',
      region: '广东省 深圳市 南山区',
      signature: '记录每一次相遇'
    })
    expect(res.body.data.passwordHash).toBeUndefined()
    expect(res.body.data.publicIdKey).toBeUndefined()
  })

  it('PUT /api/users/me 拒绝非法资料', async () => {
    const invalidLevel = await request(app)
      .put('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ level: 0 })
    expect(invalidLevel.status).toBe(400)

    const futureDate = await request(app)
      .put('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ joinedAt: '2999-01-01' })
    expect(futureDate.status).toBe(400)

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

  it('头像只能绑定当前用户拥有的图片媒体', async () => {
    const second = await prisma.user.findFirst({ where: { email: TEST_EMAIL_2 } })
    const media = await prisma.mediaAsset.create({
      data: { userId: second.id, objectKey: 'tests/avatar.jpg', type: 'image', mimeType: 'image/jpeg' }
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
    expect(allowed.body.data.avatarUrl).toBe(`/media/${avatarMediaId}/avatar`)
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
      data: { userId: user.id, objectKey: `${user.id}/tests/recognition.jpg`, type: 'image', purpose: 'recognition', expiresAt: new Date(Date.now() + 3600000) }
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

  it('DELETE /api/users/me 校验密码并永久删除账号数据', async () => {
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
    expect(deleted.body.data.deleted).toBe(true)

    const user = await prisma.user.findFirst({ where: { email: TEST_EMAIL_2 } })
    expect(user).toBeNull()
  })
})
