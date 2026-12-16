import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Hono } from 'hono'
import store from '../store/index.ts'
import { apiTokenMiddleware, authMiddleware } from './auth.ts'

const secret = 'test-api-token'
const originalConfig = store.config
const app = new Hono()
const echo = async c => c.json({ username: c.get('username'), body: c.req.method === 'POST' ? await c.req.json() : null })
app.all('/music', apiTokenMiddleware, echo)
app.get('/management', authMiddleware, echo)
const bearer = { Authorization: `Bearer ${secret}` }

beforeEach(() => {
    store.config = {}
    store.apiTokens.set('auth-test-token', { token: secret, createdBy: 'test-admin' })
})
afterEach(() => {
    store.config = originalConfig
    store.apiTokens.delete('auth-test-token')
    vi.restoreAllMocks()
})

describe('API Token 鉴权', () => {
    it('缺少或无效的 API Token 返回 401 与 API_TOKEN_REQUIRED', async () => {
        for (const headers of [{}, { Authorization: 'Bearer invalid' }, { Authorization: 'Basic abc' }]) {
            const response = await app.request('/music', { headers })
            expect(response.status).toBe(401)
            expect((await response.json()).code).toBe('API_TOKEN_REQUIRED')
        }
    })
    it('有效 API Token 放行并写入上下文，响应带 no-store', async () => {
        const response = await app.request('/music', { headers: bearer })
        expect(response.status).toBe(200)
        expect(response.headers.get('Cache-Control')).toBe('no-store, private')
        expect(await response.json()).toEqual({ username: 'test-admin', body: null })
    })
    it('放行后保留 JSON 请求体供业务接口读取', async () => {
        const response = await app.request('/music', { method: 'POST', headers: { ...bearer, 'Content-Type': 'application/json' }, body: '{"value":42}' })
        expect(response.status).toBe(200)
        expect((await response.json()).body).toEqual({ value: 42 })
    })
    it('管理入口同样接受有效 API Token', async () => {
        expect((await app.request('/management', { headers: bearer })).status).toBe(200)
    })
})
