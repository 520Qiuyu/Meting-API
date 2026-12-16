import type { Handler } from 'hono'
import { isQishuiRequestAbort, qishuiAudioResponse } from '../providers/qishui/audio.js'
import type { AppEnv } from '../types/hono.ts'

/** 汽水音频代理：浏览器切歌会主动断开旧连接，499 不算播放失败 */
export const qishuiAudioHandler: Handler<AppEnv> = async (c) => {
  try {
    return await qishuiAudioResponse(c)
  } catch (error) {
    // 浏览器切歌或重新请求 Range 时会主动关闭旧连接，不应伪装成播放失败。
    if (isQishuiRequestAbort(error, c.req.raw?.signal)) {
      return new Response(null, { status: 499 })
    }
    console.error('[QishuiAudio]', 'UPSTREAM_AUDIO_FAILED')
    return c.json({ error: '汽水音频请求失败', code: 'UPSTREAM_AUDIO_FAILED' }, 502)
  }
}
