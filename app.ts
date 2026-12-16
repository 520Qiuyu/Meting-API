import { Hono } from 'hono'
import { cors } from 'hono/cors'
import adminRoutes from './src/routes/admin/index.ts'
import cookieMonitor from './src/admin/cookie-monitor.js'
import { adminPageMiddleware } from './src/middleware/admin-page.ts'
import { apiTokenMiddleware } from './src/middleware/auth.ts'
import { errorHandler } from './src/middleware/error-handler.ts'
import { requestLogMiddleware } from './src/middleware/request-log.ts'
import { qishuiAudioHandler } from './src/routes/qishui-audio.ts'
import { homeHandler } from './src/routes/home.ts'
import api from './src/service/api.js'
import { handler as testHandler } from './src/template.js'
import type { AppEnv } from './src/types/hono.ts'

const app = new Hono<AppEnv>()

// 全局中间件：跨域 → 访问日志/错误日志 → 统一错误兜底
app.use('*', cors())
app.use('*', requestLogMiddleware)
app.onError(errorHandler)

// 后台接口：src/routes/admin/ 是独立子应用，统一挂在 /admin 前缀下
app.route('/admin', adminRoutes)

// 后台页面：命中 ADMIN_PATH 时由后台页面处理器接管
app.use('*', adminPageMiddleware)

// 音乐接口（Bearer API Token 鉴权）
// 主音乐接口：歌曲 / 歌单 / 搜索 / 歌词 / 封面 / 播放地址
app.get('/api', apiTokenMiddleware, api)
// 汽水音频代理：解密上游音频，支持 Range 请求
app.get('/audio/qishui', apiTokenMiddleware, qishuiAudioHandler)
// 在线测试页面
app.get('/test', apiTokenMiddleware, testHandler)
// 首页（接口文档）
app.get('/', homeHandler)

// 启动汽水监控
cookieMonitor.start()

export default app
