/* API 文档数据：由源码路由与请求类型整理，供 api.js 渲染。 */
window.METING_API_ENDPOINTS = [
  {
    "id": "music-api",
    "group": "music",
    "method": "GET",
    "path": "/api",
    "title": "音乐聚合接口",
    "auth": "api",
    "summary": "按平台与类型获取歌曲、歌单、搜索、歌词、封面、播放地址或私人漫游数据。",
    "open": true,
    "params": [
      {
        "name": "server",
        "in": "query",
        "type": "\"netease\" | \"tencent\" | \"qishui\" | \"kugou\"",
        "required": false,
        "desc": "音乐平台，默认 netease。"
      },
      {
        "name": "type",
        "in": "query",
        "type": "string",
        "required": false,
        "desc": "接口类型，默认 playlist；各平台支持的取值见上方能力矩阵。"
      },
      {
        "name": "id",
        "in": "query",
        "type": "string",
        "required": false,
        "desc": "歌曲 / 歌单 / 歌手 ID、搜索关键词或漫游模式；不传时默认 6907557348。"
      },
      {
        "name": "quality",
        "in": "query",
        "type": "string",
        "required": false,
        "desc": "type=url 时的目标音质，默认 standard；合法取值按平台区分。"
      },
      {
        "name": "redirect",
        "in": "query",
        "type": "\"1\" | \"true\"",
        "required": false,
        "desc": "type=url 时改为 302 跳转到音频地址。"
      },
      {
        "name": "fm",
        "in": "query",
        "type": "\"1\"",
        "required": false,
        "desc": "type=url 时按 FM 优先账号策略取链；显式请求头 Cookie 会关闭该策略。"
      },
      {
        "name": "format",
        "in": "query",
        "type": "\"json\"",
        "required": false,
        "desc": "type=lrc 时返回结构化歌词 JSON，而不是纯文本。"
      },
      {
        "name": "limit",
        "in": "query",
        "type": "number",
        "required": false,
        "desc": "网易云 search / dj 的分页大小，范围 1-100；搜索默认 30，电台默认 100。"
      },
      {
        "name": "page",
        "in": "query",
        "type": "number",
        "required": false,
        "desc": "网易云 search / dj 的页码，从 1 开始，默认 1。"
      },
      {
        "name": "offset",
        "in": "query",
        "type": "number",
        "required": false,
        "desc": "网易云 search / dj 的起始偏移，从 0 开始；显式传入时优先于 page。"
      },
      {
        "name": "Authorization",
        "in": "header",
        "type": "string",
        "required": true,
        "desc": "Bearer \u003cAPI Token>。"
      },
      {
        "name": "X-OpenMusic-Cookie",
        "in": "header",
        "type": "string",
        "required": false,
        "desc": "显式指定平台 Cookie，优先级高于 Cookie 池与 FM 优先账号。"
      }
    ],
    "notes": [
      "成功响应直接返回 Provider 结果，不包一层 { success, data }：曲目类通常是数组，url 返回对象，lrc 返回文本，pic 返回 302。",
      "曲目类里的 url / pic / lrc 如果是站内路径，会被改写为带 server、type、id 的 /api 链接。",
      "错误响应可能是 { status, message }、{ success: false, error, code } 或 { error, code }，常见 code 包括 MUSIC_URL_UNAVAILABLE、MUSIC_VERIFICATION_REQUIRED、MUSIC_ACCOUNT_UNAVAILABLE。",
      "type=url 会自动选择具备目标音质权益的账号，并在失败时依次尝试其他账号；显式 Cookie 不参与自动切换。"
    ],
    "responses": [
      {
        "label": "播放地址成功响应 · type=url",
        "code": "{\n  \"url\": \"https://m10.music.126.net/...\",\n  \"quality\": \"极高\",\n  \"duration\": 260,\n  \"loudness\": null\n}"
      },
      {
        "label": "曲目 / 搜索结果 · 数组",
        "code": "[\n  {\n    \"name\": \"示例歌曲\",\n    \"artist\": \"示例歌手\",\n    \"url\": \"http://localhost:5677/api?server=netease&type=url&id=...\",\n    \"pic\": \"http://localhost:5677/api?server=netease&type=pic&id=...\",\n    \"lrc\": \"http://localhost:5677/api?server=netease&type=lrc&id=...\"\n  }\n]"
      }
    ],
    "curl": "curl -H \"Authorization: Bearer \u003cAPI_TOKEN>\" \"http://localhost:5677/api?server=netease&type=url&id=254059&quality=lossless\""
  },
  {
    "id": "music-audio-qishui",
    "group": "music",
    "method": "GET",
    "path": "/audio/qishui",
    "title": "汽水音频代理",
    "auth": "api",
    "summary": "用短时播放凭证代理汽水音频，支持 Range、ETag 与 source 模式。",
    "params": [
      {
        "name": "t",
        "in": "query",
        "type": "string",
        "required": true,
        "desc": "汽水播放地址响应中返回的短时播放 token。"
      },
      {
        "name": "mode",
        "in": "query",
        "type": "\"source\"",
        "required": false,
        "desc": "返回 { url, auth, mimeType }，让调用方直接访问源音频。"
      },
      {
        "name": "Authorization",
        "in": "header",
        "type": "string",
        "required": true,
        "desc": "Bearer \u003cAPI Token>。"
      },
      {
        "name": "Range",
        "in": "header",
        "type": "string",
        "required": false,
        "desc": "音频分段请求，例如 bytes=0-1023。"
      },
      {
        "name": "If-None-Match",
        "in": "header",
        "type": "string",
        "required": false,
        "desc": "命中音频 ETag 时返回 304。"
      }
    ],
    "responses": [
      {
        "label": "音频流响应 · 200 / 206",
        "code": "Content-Type: audio/mp4\nAccept-Ranges: bytes\nContent-Length: 1234567\nContent-Range: bytes 0-1234566/1234567\nCache-Control: private, max-age=..."
      },
      {
        "label": "mode=source",
        "code": "{\n  \"url\": \"https://...\",\n  \"auth\": \"加密密钥文本\",\n  \"mimeType\": \"audio/mp4\"\n}"
      },
      {
        "label": "播放凭证无效",
        "code": "{\n  \"error\": \"qishui play token expired\"\n}"
      }
    ],
    "notes": [
      "t 缺失返回 400；token 过期返回 403；Range 越界返回 416。",
      "浏览器主动断开连接时会返回 499 空响应，不会记为上游失败。"
    ],
    "curl": "curl -H \"Authorization: Bearer \u003cAPI_TOKEN>\" \"http://localhost:5677/audio/qishui?t=\u003cPLAY_TOKEN>\""
  },
  {
    "id": "admin-openmusic",
    "group": "music",
    "method": "GET",
    "path": "/admin/openmusic",
    "title": "房间私有账号取链",
    "auth": "api",
    "summary": "使用房间自己的登录 Cookie 获取音乐数据，不走 Cookie 池与自动切号。",
    "params": [
      {
        "name": "server",
        "in": "query",
        "type": "\"netease\" | \"tencent\" | \"qishui\" | \"kugou\"",
        "required": true,
        "desc": "音乐平台。"
      },
      {
        "name": "type",
        "in": "query",
        "type": "string",
        "required": true,
        "desc": "接口类型，需在 Provider 支持范围内。"
      },
      {
        "name": "id",
        "in": "query",
        "type": "string",
        "required": true,
        "desc": "歌曲 / 歌单 / 歌手 ID、关键词或漫游模式。"
      },
      {
        "name": "quality",
        "in": "query",
        "type": "string",
        "required": false,
        "desc": "type=url 时的目标音质。"
      },
      {
        "name": "limit / page / offset",
        "in": "query",
        "type": "number",
        "required": false,
        "desc": "网易云 search / dj 分页参数。"
      },
      {
        "name": "Authorization",
        "in": "header",
        "type": "string",
        "required": true,
        "desc": "Bearer \u003cAPI Token>。"
      },
      {
        "name": "X-OpenMusic-Cookie",
        "in": "header",
        "type": "string",
        "required": true,
        "desc": "房间绑定的平台 Cookie。"
      }
    ],
    "responses": [
      {
        "label": "响应形状",
        "code": "// 与 /api 对应 type 的结构一致\n// url: { url, quality, duration, loudness }\n// 曲目类: 数组\n{\n  \"url\": \"https://...\",\n  \"quality\": \"标准\",\n  \"duration\": 260,\n  \"loudness\": null\n}"
      },
      {
        "label": "缺少 Cookie",
        "code": "{\n  \"success\": false,\n  \"error\": \"房间音源登录凭证为空\",\n  \"code\": \"MUSIC_COOKIE_REQUIRED\"\n}"
      }
    ],
    "notes": [
      "参数错误返回 INVALID_MUSIC_REQUEST；分页错误返回 INVALID_PAGINATION。",
      "qishui 的 type=url 返回结构会包装为可请求 /audio/qishui?t=... 的短时播放地址。"
    ],
    "curl": "curl -H \"Authorization: Bearer \u003cAPI_TOKEN>\" -H \"X-OpenMusic-Cookie: MUSIC_U=...\" \"http://localhost:5677/admin/openmusic?server=netease&type=song&id=254059\""
  },
  {
    "id": "admin-fm",
    "group": "music",
    "method": "POST",
    "path": "/admin/fm",
    "title": "房间私有账号私人漫游",
    "auth": "api",
    "summary": "通过请求体提交房间账号 Cookie，获取指定平台的私人漫游列表。",
    "typeName": "RoomFmBody",
    "typeCode": "interface RoomFmBody {\n  platform?: \"netease\" | \"tencent\" | \"qishui\" | \"kugou\";\n  cookie: string;\n  mode?: string;\n  excludeIds?: Array\u003cstring | number>;\n}",
    "params": [
      {
        "name": "platform",
        "in": "body",
        "type": "\"netease\" | \"tencent\" | \"qishui\" | \"kugou\"",
        "required": false,
        "desc": "平台，默认 netease。"
      },
      {
        "name": "cookie",
        "in": "body",
        "type": "string",
        "required": true,
        "desc": "平台登录 Cookie。"
      },
      {
        "name": "mode",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "漫游模式；网易云常用 DEFAULT / FAMILIAR / EXPLORE / aidj / SCENE_RCMD。"
      },
      {
        "name": "excludeIds",
        "in": "body",
        "type": "Array\u003cstring | number>",
        "required": false,
        "desc": "需要排除的歌曲 ID；汽水会最多尝试三批。"
      },
      {
        "name": "Authorization",
        "in": "header",
        "type": "string",
        "required": true,
        "desc": "Bearer \u003cAPI Token>。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": [\n    {\n      \"name\": \"示例歌曲\",\n      \"artist\": \"示例歌手\",\n      \"url\": \"http://localhost:5677/api?server=netease&type=url&id=...\"\n    }\n  ]\n}"
      },
      {
        "label": "参数错误",
        "code": "{\n  \"success\": false,\n  \"error\": \"漫游平台或登录凭证无效\",\n  \"code\": \"INVALID_FM_REQUEST\"\n}"
      }
    ],
    "notes": [
      "平台未提供 fm 能力时返回 FM_NOT_SUPPORTED。",
      "上游失败按 musicFailure 返回 502/504 等状态，并在响应中附带空 data。"
    ],
    "curl": "curl -X POST \"http://localhost:5677/admin/fm\" -H \"Authorization: Bearer \u003cAPI_TOKEN>\" -H \"Content-Type: application/json\" -d '{\"platform\":\"netease\",\"cookie\":\"MUSIC_U=...\",\"mode\":\"FAMILIAR\"}'"
  },
  {
    "id": "auth-login",
    "group": "auth",
    "method": "POST",
    "path": "/admin/login",
    "title": "管理员登录",
    "auth": "public",
    "summary": "校验账号密码并签发后台会话 Token；启用 2FA 时要求额外验证码。",
    "typeName": "AdminLoginBody",
    "typeCode": "interface AdminLoginBody {\n  username: string;\n  password: string;\n  code?: string;\n}",
    "params": [
      {
        "name": "username",
        "in": "body",
        "type": "string",
        "required": true,
        "desc": "后台用户名。"
      },
      {
        "name": "password",
        "in": "body",
        "type": "string",
        "required": true,
        "desc": "后台密码。"
      },
      {
        "name": "code",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "启用 2FA 时的 6 位 TOTP 验证码。"
      }
    ],
    "responses": [
      {
        "label": "登录成功",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"username\": \"admin\",\n    \"role\": \"admin\",\n    \"token\": \"session-token\"\n  }\n}"
      },
      {
        "label": "需要 2FA（未提交 code）",
        "code": "{\n  \"success\": true,\n  \"require2FA\": true,\n  \"data\": {\n    \"username\": \"admin\",\n    \"role\": \"admin\"\n  }\n}"
      },
      {
        "label": "认证失败",
        "code": "{\n  \"success\": false,\n  \"error\": \"密码错误，还剩 4 次尝试机会\"\n}"
      }
    ],
    "notes": [
      "连续失败 5 次会锁定账号 15 分钟；锁定期间返回 locked: true 和 remainingMinutes。",
      "登录成功后用 X-Auth-Username 与 X-Auth-Token 访问后台接口。"
    ],
    "curl": "curl -X POST \"http://localhost:5677/admin/login\" -H \"Content-Type: application/json\" -d '{\"username\":\"admin\",\"password\":\"admin123\"}'"
  },
  {
    "id": "auth-logout",
    "group": "auth",
    "method": "POST",
    "path": "/admin/logout",
    "title": "退出登录",
    "auth": "login",
    "summary": "吊销当前会话 Token。API Token 方式调用时不会改变会话 Token。",
    "params": [
      {
        "name": "X-Auth-Username",
        "in": "header",
        "type": "string",
        "required": true,
        "desc": "后台用户名；也可改用 Bearer API Token。"
      },
      {
        "name": "X-Auth-Token",
        "in": "header",
        "type": "string",
        "required": true,
        "desc": "登录接口返回的会话 Token。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true\n}"
      }
    ]
  },
  {
    "id": "auth-check",
    "group": "auth",
    "method": "GET",
    "path": "/admin/check",
    "title": "校验登录态",
    "auth": "login",
    "summary": "检查当前后台会话是否有效，并返回用户角色。",
    "params": [
      {
        "name": "X-Auth-Username",
        "in": "header",
        "type": "string",
        "required": true,
        "desc": "后台用户名；也可改用 Bearer API Token。"
      },
      {
        "name": "X-Auth-Token",
        "in": "header",
        "type": "string",
        "required": true,
        "desc": "登录接口返回的会话 Token。"
      }
    ],
    "responses": [
      {
        "label": "已登录",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"username\": \"admin\",\n    \"role\": \"admin\"\n  }\n}"
      }
    ]
  },
  {
    "id": "twofa-status",
    "group": "auth",
    "method": "GET",
    "path": "/admin/2fa/status",
    "title": "读取 2FA 状态",
    "auth": "login",
    "summary": "读取当前登录用户的 TOTP 双因素认证开关状态。",
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": { \"enabled\": false }\n}"
      }
    ]
  },
  {
    "id": "twofa-setup",
    "group": "auth",
    "method": "POST",
    "path": "/admin/2fa/setup",
    "title": "生成 2FA 绑定信息",
    "auth": "login",
    "summary": "为当前用户生成临时 TOTP 密钥与 otpauth 地址；此时尚未启用 2FA。",
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"secret\": \"JBSWY3DPEHPK3PXP\",\n    \"otpAuthUrl\": \"otpauth://totp/Meting-API:admin?secret=...\"\n  }\n}"
      }
    ]
  },
  {
    "id": "twofa-enable",
    "group": "auth",
    "method": "POST",
    "path": "/admin/2fa/enable",
    "title": "启用 2FA",
    "auth": "login",
    "summary": "校验当前或上一个时间窗口的 6 位 TOTP 验证码，通过后启用 2FA。",
    "typeName": "TwoFactorEnableBody",
    "typeCode": "interface TwoFactorEnableBody {\n  code: string;\n}",
    "params": [
      {
        "name": "code",
        "in": "body",
        "type": "string",
        "required": true,
        "desc": "认证器生成的 6 位 TOTP 验证码。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true\n}"
      },
      {
        "label": "验证码错误",
        "code": "{\n  \"success\": false,\n  \"error\": \"验证码错误，请重新输入\"\n}"
      }
    ]
  },
  {
    "id": "twofa-disable",
    "group": "auth",
    "method": "POST",
    "path": "/admin/2fa/disable",
    "title": "关闭 2FA",
    "auth": "login",
    "summary": "校验当前密码后关闭当前用户的 2FA，并清除密钥。",
    "typeName": "TwoFactorDisableBody",
    "typeCode": "interface TwoFactorDisableBody {\n  password: string;\n}",
    "params": [
      {
        "name": "password",
        "in": "body",
        "type": "string",
        "required": true,
        "desc": "当前账户密码。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true\n}"
      }
    ]
  },
  {
    "id": "users-list",
    "group": "users",
    "method": "GET",
    "path": "/admin/users",
    "title": "用户列表",
    "auth": "admin",
    "summary": "列出后台用户，不返回密码、Token 与 2FA 密钥。",
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": [\n    {\n      \"username\": \"admin\",\n      \"role\": \"admin\",\n      \"createdAt\": 1700000000000,\n      \"lastLogin\": 1700000000000\n    }\n  ]\n}"
      }
    ]
  },
  {
    "id": "users-create",
    "group": "users",
    "method": "POST",
    "path": "/admin/users",
    "title": "新建用户",
    "auth": "admin",
    "summary": "创建普通用户或管理员账户。",
    "typeName": "CreateUserBody",
    "typeCode": "interface CreateUserBody {\n  username: string;\n  password: string;\n  role?: \"admin\" | \"user\";\n}",
    "params": [
      {
        "name": "username",
        "in": "body",
        "type": "string",
        "required": true,
        "desc": "登录用户名，不能重复。"
      },
      {
        "name": "password",
        "in": "body",
        "type": "string",
        "required": true,
        "desc": "初始密码。"
      },
      {
        "name": "role",
        "in": "body",
        "type": "\"admin\" | \"user\"",
        "required": false,
        "desc": "角色，默认 user。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": { \"username\": \"alice\", \"role\": \"user\" }\n}"
      },
      {
        "label": "用户名已存在",
        "code": "{\n  \"success\": false,\n  \"error\": \"用户名已存在\"\n}"
      }
    ]
  },
  {
    "id": "users-update",
    "group": "users",
    "method": "PUT",
    "path": "/admin/users/:username",
    "title": "更新指定用户",
    "auth": "admin",
    "summary": "修改任意用户的用户名、密码或角色，支持重命名。",
    "typeName": "UpdateUserBody",
    "typeCode": "interface UpdateUserBody {\n  newUsername?: string;\n  password?: string;\n  role?: \"admin\" | \"user\";\n}",
    "params": [
      {
        "name": "username",
        "in": "path",
        "type": "string",
        "required": true,
        "desc": "目标用户名。"
      },
      {
        "name": "newUsername",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "新的用户名。"
      },
      {
        "name": "password",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "新密码；不传则不修改。"
      },
      {
        "name": "role",
        "in": "body",
        "type": "\"admin\" | \"user\"",
        "required": false,
        "desc": "新角色。"
      }
    ],
    "responses": [
      {
        "label": "更新成功",
        "code": "{\n  \"success\": true,\n  \"data\": { \"username\": \"alice2\", \"role\": \"admin\", \"renamed\": true }\n}"
      },
      {
        "label": "用户不存在",
        "code": "{ \"success\": false, \"error\": \"用户不存在\" }"
      }
    ]
  },
  {
    "id": "users-profile",
    "group": "users",
    "method": "PUT",
    "path": "/admin/users/profile",
    "title": "更新当前用户资料",
    "auth": "login",
    "summary": "更新当前登录用户自己的用户名或资料字段。",
    "typeName": "UpdateProfileBody",
    "typeCode": "interface UpdateProfileBody {\n  newUsername?: string;\n  password?: string;\n  role?: \"admin\" | \"user\";\n}",
    "params": [
      {
        "name": "newUsername",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "新用户名。"
      },
      {
        "name": "password",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "新密码。"
      },
      {
        "name": "role",
        "in": "body",
        "type": "\"admin\" | \"user\"",
        "required": false,
        "desc": "目标角色。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": { \"username\": \"admin\", \"role\": \"admin\" }\n}"
      }
    ]
  },
  {
    "id": "users-delete",
    "group": "users",
    "method": "DELETE",
    "path": "/admin/users/:username",
    "title": "删除用户",
    "auth": "admin",
    "summary": "删除指定后台用户；默认管理员 admin 不允许删除。",
    "params": [
      {
        "name": "username",
        "in": "path",
        "type": "string",
        "required": true,
        "desc": "目标用户名。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true\n}"
      }
    ]
  },
  {
    "id": "users-password",
    "group": "users",
    "method": "PUT",
    "path": "/admin/users/password",
    "title": "修改当前用户密码",
    "auth": "login",
    "summary": "需要校验旧密码，再更新当前用户的密码。",
    "typeName": "ChangePasswordBody",
    "typeCode": "interface ChangePasswordBody {\n  oldPassword: string;\n  newPassword: string;\n}",
    "params": [
      {
        "name": "oldPassword",
        "in": "body",
        "type": "string",
        "required": true,
        "desc": "当前密码。"
      },
      {
        "name": "newPassword",
        "in": "body",
        "type": "string",
        "required": true,
        "desc": "新密码。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true\n}"
      },
      {
        "label": "旧密码错误",
        "code": "{ \"success\": false, \"error\": \"旧密码错误\" }"
      }
    ]
  },
  {
    "id": "tokens-list",
    "group": "users",
    "method": "GET",
    "path": "/admin/tokens",
    "title": "API Token 列表",
    "auth": "admin",
    "summary": "返回 Token 摘要，不包含明文 token。",
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": [\n    {\n      \"id\": \"tk_...\",\n      \"name\": \"自动化脚本\",\n      \"permissions\": [],\n      \"createdAt\": 1700000000000,\n      \"createdBy\": \"admin\",\n      \"lastUsedAt\": 1700000000000,\n      \"usageCount\": 12\n    }\n  ]\n}"
      }
    ]
  },
  {
    "id": "tokens-create",
    "group": "users",
    "method": "POST",
    "path": "/admin/tokens",
    "title": "创建 API Token",
    "auth": "admin",
    "summary": "生成新的 API Token；明文 token 只在创建响应中返回一次。",
    "typeName": "CreateApiTokenBody",
    "typeCode": "interface CreateApiTokenBody {\n  name: string;\n  permissions?: string[];\n}",
    "params": [
      {
        "name": "name",
        "in": "body",
        "type": "string",
        "required": true,
        "desc": "Token 名称。"
      },
      {
        "name": "permissions",
        "in": "body",
        "type": "string[]",
        "required": false,
        "desc": "权限集合，默认空数组。"
      }
    ],
    "responses": [
      {
        "label": "创建成功",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"id\": \"tk_...\",\n    \"name\": \"自动化脚本\",\n    \"token\": \"mapi_...\",\n    \"permissions\": [],\n    \"createdAt\": 1700000000000,\n    \"usageCount\": 0\n  }\n}"
      }
    ],
    "curl": "curl -X POST \"http://localhost:5677/admin/tokens\" -H \"X-Auth-Username: admin\" -H \"X-Auth-Token: \u003cSESSION_TOKEN>\" -H \"Content-Type: application/json\" -d '{\"name\":\"自动化脚本\",\"permissions\":[]}'"
  },
  {
    "id": "tokens-get",
    "group": "users",
    "method": "GET",
    "path": "/admin/tokens/:id",
    "title": "Token 详情",
    "auth": "admin",
    "summary": "返回单个 Token 的详情，不包含明文 token。",
    "params": [
      {
        "name": "id",
        "in": "path",
        "type": "string",
        "required": true,
        "desc": "Token ID。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"id\": \"tk_...\",\n    \"name\": \"自动化脚本\",\n    \"permissions\": [],\n    \"usageCount\": 0\n  }\n}"
      }
    ]
  },
  {
    "id": "tokens-update",
    "group": "users",
    "method": "PUT",
    "path": "/admin/tokens/:id",
    "title": "更新 API Token",
    "auth": "admin",
    "summary": "更新 Token 名称或权限，响应中不包含明文 token。",
    "typeName": "UpdateApiTokenBody",
    "typeCode": "interface UpdateApiTokenBody {\n  name?: string;\n  permissions?: string[];\n}",
    "params": [
      {
        "name": "id",
        "in": "path",
        "type": "string",
        "required": true,
        "desc": "Token ID。"
      },
      {
        "name": "name",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "新名称。"
      },
      {
        "name": "permissions",
        "in": "body",
        "type": "string[]",
        "required": false,
        "desc": "新权限集合。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"id\": \"tk_...\",\n    \"name\": \"新名称\",\n    \"permissions\": []\n  }\n}"
      }
    ]
  },
  {
    "id": "tokens-delete",
    "group": "users",
    "method": "DELETE",
    "path": "/admin/tokens/:id",
    "title": "删除 API Token",
    "auth": "admin",
    "summary": "删除指定 Token，之后使用它的请求会返回 401。",
    "params": [
      {
        "name": "id",
        "in": "path",
        "type": "string",
        "required": true,
        "desc": "Token ID。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true\n}"
      }
    ]
  },
  {
    "id": "cookies-list",
    "group": "cookies",
    "method": "GET",
    "path": "/admin/cookies",
    "title": "Cookie 列表",
    "auth": "login",
    "summary": "获取 Cookie 的展示视图，可按平台筛选；包含预览截断与 FM 优先标记。",
    "params": [
      {
        "name": "platform",
        "in": "query",
        "type": "string",
        "required": false,
        "desc": "netease / tencent / qishui / kugou。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": [\n    {\n      \"id\": \"ck_...\",\n      \"platform\": \"netease\",\n      \"cookiePreview\": \"MUSIC_U=...\",\n      \"note\": \"主力账号\",\n      \"providerName\": \"admin\",\n      \"source\": \"admin\",\n      \"isActive\": true,\n      \"isValid\": true,\n      \"validatedAt\": 1700000000000,\n      \"userInfo\": {\n        \"nickname\": \"示例用户\",\n        \"isVip\": true,\n        \"isSvip\": false,\n        \"canPlayVip\": true\n      },\n      \"urlErrorCount\": 0,\n      \"tencentSliderCount\": 0,\n      \"fmPriority\": true\n    }\n  ]\n}"
      }
    ]
  },
  {
    "id": "cookies-tencent-verifications",
    "group": "cookies",
    "method": "GET",
    "path": "/admin/cookies/tencent-verifications",
    "title": "待处理的 QQ 音乐验证",
    "auth": "admin",
    "summary": "列出仍存在滑块验证挑战或冷却尚未结束的 QQ 音乐账号。",
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": [\n    {\n      \"id\": \"ck_...\",\n      \"note\": \"QQ 音乐 · SVIP\",\n      \"nickname\": \"示例用户\",\n      \"accountId\": \"123456\",\n      \"songmid\": \"0039MnYb0qxYhV\",\n      \"confirmed\": true,\n      \"urlErrorCount\": 3,\n      \"tencentSliderCount\": 2,\n      \"tencentCooldownUntil\": 1700003600000\n    }\n  ]\n}"
      }
    ]
  },
  {
    "id": "cookies-verification-start",
    "group": "cookies",
    "method": "POST",
    "path": "/admin/cookies/:id/verification/start",
    "title": "启动 QQ 音乐滑块验证",
    "auth": "admin",
    "summary": "根据账号已记录的待验证歌曲启动服务端验证窗口。",
    "params": [
      {
        "name": "id",
        "in": "path",
        "type": "string",
        "required": true,
        "desc": "QQ 音乐 Cookie ID。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true\n}"
      },
      {
        "label": "需要重新获取播放地址",
        "code": "{ \"success\": false, \"error\": \"播放链接已恢复，无需滑块验证\" }"
      }
    ],
    "notes": [
      "账号不存在或不是 tencent 平台时返回 404；没有待处理验证或探测未要求验证时返回 400。",
      "启动失败（例如缺少浏览器）返回 502。"
    ]
  },
  {
    "id": "cookies-verification-frame",
    "group": "cookies",
    "method": "GET",
    "path": "/admin/cookies/:id/verification/frame",
    "title": "获取 QQ 音乐验证画面",
    "auth": "admin",
    "summary": "读取当前服务端验证窗口的截图，用于后台展示 iframe 内容。",
    "params": [
      {
        "name": "id",
        "in": "path",
        "type": "string",
        "required": true,
        "desc": "QQ 音乐 Cookie ID。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "Content-Type: image/webp\nCache-Control: no-store\n\n\u003c二进制 WebP 截图>"
      }
    ]
  },
  {
    "id": "cookies-verification-pointer",
    "group": "cookies",
    "method": "POST",
    "path": "/admin/cookies/:id/verification/pointer",
    "title": "向验证窗口发送指针事件",
    "auth": "admin",
    "summary": "把滑块拖动事件转发到服务端验证浏览器，坐标会被限制在窗口范围内。",
    "typeName": "TencentVerificationPointerBody",
    "typeCode": "interface TencentVerificationPointerBody {\n  type: \"down\" | \"move\" | \"up\";\n  x: number;\n  y: number;\n}",
    "params": [
      {
        "name": "id",
        "in": "path",
        "type": "string",
        "required": true,
        "desc": "QQ 音乐 Cookie ID。"
      },
      {
        "name": "type",
        "in": "body",
        "type": "\"down\" | \"move\" | \"up\"",
        "required": true,
        "desc": "指针事件类型。"
      },
      {
        "name": "x",
        "in": "body",
        "type": "number",
        "required": true,
        "desc": "横向坐标，服务端限制在 0-400。"
      },
      {
        "name": "y",
        "in": "body",
        "type": "number",
        "required": true,
        "desc": "纵向坐标，服务端限制在 0-720。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true\n}"
      }
    ]
  },
  {
    "id": "cookies-verification-close",
    "group": "cookies",
    "method": "POST",
    "path": "/admin/cookies/:id/verification/close",
    "title": "关闭 QQ 音乐验证窗口",
    "auth": "admin",
    "summary": "释放指定的服务端验证浏览器会话。",
    "params": [
      {
        "name": "id",
        "in": "path",
        "type": "string",
        "required": true,
        "desc": "QQ 音乐 Cookie ID。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true\n}"
      }
    ]
  },
  {
    "id": "cookies-retry-play",
    "group": "cookies",
    "method": "POST",
    "path": "/admin/cookies/:id/retry-play",
    "title": "验证后重试播放",
    "auth": "admin",
    "summary": "用记录的 songmid 再次获取播放地址；成功后关闭验证窗口并清空失败状态。",
    "params": [
      {
        "name": "id",
        "in": "path",
        "type": "string",
        "required": true,
        "desc": "QQ 音乐 Cookie ID。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true\n}"
      },
      {
        "label": "仍需验证",
        "code": "{\n  \"success\": false,\n  \"error\": \"仍需验证，请确认滑块已完成后重试\"\n}"
      }
    ]
  },
  {
    "id": "cookies-get",
    "group": "cookies",
    "method": "GET",
    "path": "/admin/cookies/:id",
    "title": "Cookie 详情",
    "auth": "login",
    "summary": "获取单个 Cookie 的展示视图；原始 Cookie 仅返回截断预览。",
    "params": [
      {
        "name": "id",
        "in": "path",
        "type": "string",
        "required": true,
        "desc": "Cookie ID。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"id\": \"ck_...\",\n    \"platform\": \"netease\",\n    \"cookiePreview\": \"MUSIC_U=...\",\n    \"isActive\": true,\n    \"isValid\": true,\n    \"fmPriority\": false\n  }\n}"
      }
    ]
  },
  {
    "id": "cookies-create",
    "group": "cookies",
    "method": "POST",
    "path": "/admin/cookies",
    "title": "新增 Cookie",
    "auth": "login",
    "summary": "校验格式并添加 Cookie；相同平台与备注的 Cookie 会走覆盖更新逻辑。",
    "typeName": "CreateCookieBody",
    "typeCode": "interface CreateCookieBody {\n  platform: \"netease\" | \"tencent\" | \"qishui\" | \"kugou\";\n  cookie: string;\n  note?: string;\n  skipValidation?: boolean;\n}",
    "params": [
      {
        "name": "platform",
        "in": "body",
        "type": "\"netease\" | \"tencent\" | \"qishui\" | \"kugou\"",
        "required": true,
        "desc": "所属平台。"
      },
      {
        "name": "cookie",
        "in": "body",
        "type": "string",
        "required": true,
        "desc": "完整 Cookie 字符串。"
      },
      {
        "name": "note",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "备注；同平台同备注可能触发覆盖更新。"
      },
      {
        "name": "skipValidation",
        "in": "body",
        "type": "boolean",
        "required": false,
        "desc": "跳过在线验证；默认 false。"
      }
    ],
    "responses": [
      {
        "label": "保存成功",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"id\": \"ck_...\",\n    \"platform\": \"netease\",\n    \"note\": \"主力账号\",\n    \"isActive\": true,\n    \"isValid\": true\n  }\n}"
      },
      {
        "label": "验证失败",
        "code": "{\n  \"success\": false,\n  \"error\": \"Cookie验证失败: ...\",\n  \"validationError\": \"...\"\n}"
      }
    ],
    "curl": "curl -X POST \"http://localhost:5677/admin/cookies\" -H \"X-Auth-Username: admin\" -H \"X-Auth-Token: \u003cSESSION_TOKEN>\" -H \"Content-Type: application/json\" -d '{\"platform\":\"netease\",\"cookie\":\"MUSIC_U=...\",\"note\":\"主力账号\"}'"
  },
  {
    "id": "cookies-update",
    "group": "cookies",
    "method": "PUT",
    "path": "/admin/cookies/:id",
    "title": "更新 Cookie",
    "auth": "login",
    "summary": "更新 Cookie 内容或元数据；变更 Cookie 内容时默认重新在线验证。",
    "typeName": "UpdateCookieBody",
    "typeCode": "interface UpdateCookieBody extends CookieUpdateInput {\n  skipValidation?: boolean;\n}",
    "params": [
      {
        "name": "id",
        "in": "path",
        "type": "string",
        "required": true,
        "desc": "Cookie ID。"
      },
      {
        "name": "cookie",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "新的 Cookie 内容。"
      },
      {
        "name": "note",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "新的备注。"
      },
      {
        "name": "isActive",
        "in": "body",
        "type": "boolean",
        "required": false,
        "desc": "是否启用。"
      },
      {
        "name": "skipValidation",
        "in": "body",
        "type": "boolean",
        "required": false,
        "desc": "跳过在线验证。"
      }
    ],
    "notes": [
      "CookieUpdateInput 中其余元数据字段也可作为请求体传入；更新 Cookie 内容会清空 QQ 音乐失败与验证标记。"
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"id\": \"ck_...\",\n    \"platform\": \"netease\",\n    \"note\": \"更新后的备注\",\n    \"updatedAt\": 1700000000000\n  }\n}"
      }
    ]
  },
  {
    "id": "cookies-delete",
    "group": "cookies",
    "method": "DELETE",
    "path": "/admin/cookies/:id",
    "title": "删除 Cookie",
    "auth": "login",
    "summary": "永久删除指定 Cookie 并写入操作日志。",
    "params": [
      {
        "name": "id",
        "in": "path",
        "type": "string",
        "required": true,
        "desc": "Cookie ID。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true\n}"
      }
    ]
  },
  {
    "id": "cookies-verify",
    "group": "cookies",
    "method": "POST",
    "path": "/admin/cookies/:id/verify",
    "title": "在线验证 Cookie",
    "auth": "login",
    "summary": "重新调用平台校验 Cookie，并更新有效性、会员信息与验证时间。",
    "params": [
      {
        "name": "id",
        "in": "path",
        "type": "string",
        "required": true,
        "desc": "Cookie ID。"
      }
    ],
    "responses": [
      {
        "label": "验证完成",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"id\": \"ck_...\",\n    \"isValid\": true,\n    \"validatedAt\": 1700000000000,\n    \"userInfo\": { \"isVip\": true, \"canPlayVip\": true },\n    \"validationError\": null\n  }\n}"
      }
    ]
  },
  {
    "id": "cookies-refresh",
    "group": "cookies",
    "method": "POST",
    "path": "/admin/cookies/:id/refresh",
    "title": "刷新 QQ 音乐 Cookie",
    "auth": "login",
    "summary": "仅支持 QQ 音乐，使用 refresh token 执行续期。",
    "params": [
      {
        "name": "id",
        "in": "path",
        "type": "string",
        "required": true,
        "desc": "QQ 音乐 Cookie ID。"
      }
    ],
    "responses": [
      {
        "label": "刷新成功",
        "code": "{\n  \"success\": true,\n  \"message\": \"Cookie刷新成功\",\n  \"data\": { \"id\": \"ck_...\" }\n}"
      }
    ]
  },
  {
    "id": "cookies-validate",
    "group": "cookies",
    "method": "POST",
    "path": "/admin/cookies/validate",
    "title": "校验 Cookie（不保存）",
    "auth": "login",
    "summary": "只在线验证一份 Cookie，不写入存储，也不触发操作日志。",
    "typeName": "ValidateCookieBody",
    "typeCode": "interface ValidateCookieBody {\n  platform: \"netease\" | \"tencent\" | \"qishui\" | \"kugou\";\n  cookie: string;\n}",
    "params": [
      {
        "name": "platform",
        "in": "body",
        "type": "\"netease\" | \"tencent\" | \"qishui\" | \"kugou\"",
        "required": true,
        "desc": "平台。"
      },
      {
        "name": "cookie",
        "in": "body",
        "type": "string",
        "required": true,
        "desc": "待校验 Cookie。"
      }
    ],
    "responses": [
      {
        "label": "校验结果",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"valid\": true,\n    \"error\": null,\n    \"userInfo\": { \"nickname\": \"示例用户\", \"isVip\": true, \"canPlayVip\": true }\n  }\n}"
      }
    ]
  },
  {
    "id": "contributions-submit",
    "group": "cookies",
    "method": "POST",
    "path": "/admin/contribute",
    "title": "提交共享 Cookie",
    "auth": "login",
    "summary": "验证一份带会员权益的 Cookie 并加入首页共享池，返回撤销凭证。",
    "typeName": "ContributeCookieBody",
    "typeCode": "interface ContributeCookieBody {\n  platform: \"netease\" | \"tencent\" | \"qishui\" | \"kugou\";\n  cookie: string;\n  providerName?: string;\n  provider?: string;\n  revokeToken: string;\n}",
    "params": [
      {
        "name": "platform",
        "in": "body",
        "type": "\"netease\" | \"tencent\" | \"qishui\" | \"kugou\"",
        "required": true,
        "desc": "平台。"
      },
      {
        "name": "cookie",
        "in": "body",
        "type": "string",
        "required": true,
        "desc": "共享的登录 Cookie。"
      },
      {
        "name": "providerName",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "提供者显示名称；也兼容 provider 字段。"
      },
      {
        "name": "revokeToken",
        "in": "body",
        "type": "string",
        "required": true,
        "desc": "16-64 位撤销凭证，只允许字母、数字、下划线和连字符。"
      }
    ],
    "responses": [
      {
        "label": "共享成功",
        "code": "{\n  \"success\": true,\n  \"data\": { \"id\": \"ck_...\", \"platform\": \"netease\" },\n  \"revokeToken\": \"revoke-token-123456\",\n  \"updated\": true,\n  \"message\": \"共享成功，谢谢你帮大家点亮更多好歌 ♪\"\n}"
      }
    ]
  },
  {
    "id": "contributions-revoke",
    "group": "cookies",
    "method": "POST",
    "path": "/admin/contributions/revoke",
    "title": "撤销共享 Cookie",
    "auth": "login",
    "summary": "按撤销凭证找到共享记录并删除。",
    "typeName": "RevokeContributionBody",
    "typeCode": "interface RevokeContributionBody {\n  revokeToken: string;\n}",
    "params": [
      {
        "name": "revokeToken",
        "in": "body",
        "type": "string",
        "required": true,
        "desc": "提交共享时返回的撤销凭证。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true\n}"
      },
      {
        "label": "找不到记录",
        "code": "{ \"success\": false, \"error\": \"找不到对应的共享记录，可能已经取消\" }"
      }
    ]
  },
  {
    "id": "contributions-list",
    "group": "cookies",
    "method": "GET",
    "path": "/admin/contributions",
    "title": "共享 Cookie 列表",
    "auth": "login",
    "summary": "列出共享池中的有效 Cookie 摘要，隐藏真实 Cookie 内容。",
    "params": [
      {
        "name": "limit",
        "in": "query",
        "type": "number",
        "required": false,
        "desc": "返回条数，默认 20，范围 1-100。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": [\n    {\n      \"providerName\": \"匿名用户\",\n      \"platform\": \"netease\",\n      \"tier\": \"vip\",\n      \"source\": \"homepage\",\n      \"updatedAt\": 1700000000000\n    }\n  ]\n}"
      }
    ]
  },
  {
    "id": "qr-create",
    "group": "qr",
    "method": "POST",
    "path": "/admin/qr/create",
    "title": "创建扫码登录会话",
    "auth": "login",
    "summary": "为网易云、QQ、汽水或酷狗创建二维码登录会话。",
    "typeName": "QrCreateBody",
    "typeCode": "interface QrCreateBody {\n  platform: \"netease\" | \"tencent\" | \"qishui\" | \"kugou\";\n}",
    "params": [
      {
        "name": "platform",
        "in": "body",
        "type": "\"netease\" | \"tencent\" | \"qishui\" | \"kugou\"",
        "required": true,
        "desc": "扫码平台。"
      }
    ],
    "responses": [
      {
        "label": "网易云示例",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"platform\": \"netease\",\n    \"key\": \"qr-session-key\",\n    \"qrurl\": \"https://...\",\n    \"message\": \"请使用网易云音乐 App 扫码\"\n  }\n}"
      }
    ],
    "notes": [
      "响应字段按平台不同：QQ 会带 qrimg、qrsig、ptqrtoken；汽水会带 qrimg、qrurl、expireTime；酷狗返回 key 与 qrurl。",
      "平台不支持时返回 400；创建二维码失败通常返回 502。"
    ]
  },
  {
    "id": "qr-check",
    "group": "qr",
    "method": "POST",
    "path": "/admin/qr/check",
    "title": "查询扫码状态",
    "auth": "login",
    "summary": "轮询二维码登录状态；确认后返回登录 Cookie。",
    "typeName": "QrCheckBody",
    "typeCode": "interface QrCheckBody {\n  platform: \"netease\" | \"tencent\" | \"qishui\" | \"kugou\";\n  key?: string;\n  token?: string;\n  qrsig?: string;\n}",
    "params": [
      {
        "name": "platform",
        "in": "body",
        "type": "\"netease\" | \"tencent\" | \"qishui\" | \"kugou\"",
        "required": true,
        "desc": "扫码平台。"
      },
      {
        "name": "key",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "创建会话返回的 key；酷狗、汽水、网易云使用。"
      },
      {
        "name": "token",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "key 的兼容别名。"
      },
      {
        "name": "qrsig",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "QQ 音乐扫码会话标识；也兼容 key。"
      }
    ],
    "responses": [
      {
        "label": "等待扫码",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"status\": \"waiting\",\n    \"message\": \"等待扫码\"\n  }\n}"
      },
      {
        "label": "确认登录",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"status\": \"confirmed\",\n    \"message\": \"登录成功\",\n    \"cookie\": \"MUSIC_U=...; __csrf=...\"\n  }\n}"
      },
      {
        "label": "汽水需要二次验证",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"platform\": \"qishui\",\n    \"status\": \"second_verify\",\n    \"loggedIn\": false,\n    \"secondVerify\": {\n      \"required\": true,\n      \"state\": \"pending\",\n      \"verifyWays\": [],\n      \"verifyScene\": \"...\"\n    }\n  }\n}"
      }
    ],
    "notes": [
      "状态值可能包括 waiting、scanned、confirmed、expired、second_verify；会话过期请重新创建二维码。"
    ]
  },
  {
    "id": "qr-security-asset",
    "group": "qr",
    "method": "GET",
    "path": "/admin/qr/qishui/security/:asset",
    "title": "汽水二次验证静态资源",
    "auth": "public",
    "summary": "提供汽水二次验证 iframe 使用的白名单静态资源。",
    "params": [
      {
        "name": "asset",
        "in": "path",
        "type": "string",
        "required": true,
        "desc": "security_host.html、react.js、react-dom.js、sdk-glue.js 或 bdms.js。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "Content-Type: text/html / application/javascript\nCache-Control: no-store\n\n\u003c静态资源内容>"
      },
      {
        "label": "资源不存在",
        "code": "{ \"success\": false, \"error\": \"汽水验证资源不存在\" }"
      }
    ],
    "notes": [
      "该路由公开可读，但只返回白名单资源；真正的鉴权边界在汽水二次验证 bridge 路由。"
    ]
  },
  {
    "id": "qr-qishui-request",
    "group": "qr",
    "method": "POST",
    "path": "/admin/qr/qishui/request",
    "title": "汽水二次验证桥接请求（旧路径）",
    "auth": "qver",
    "summary": "转发汽水安全验证 SDK 的请求到当前二维码会话对应的签名上下文。",
    "typeName": "QishuiSecondVerifyRequestBody",
    "typeCode": "interface QishuiSecondVerifyRequestBody {\n  key?: string;\n  token?: string;\n  request?: Record\u003cstring, unknown>;\n}",
    "params": [
      {
        "name": "key",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "二维码会话 key；也可通过 token 传入。"
      },
      {
        "name": "token",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "key 的兼容别名。"
      },
      {
        "name": "request",
        "in": "body",
        "type": "Record\u003cstring, unknown>",
        "required": false,
        "desc": "转发给汽水安全验证 SDK 的请求数据，默认 {}。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": { \"...\": \"汽水安全验证接口返回的数据\" }\n}"
      }
    ],
    "notes": [
      "鉴权方式：后台会话/API Token，或有效的汽水二维码会话 key（body 或 query 均可，兼容 token）。",
      "会话过期返回 QISHUI_QR_SESSION_EXPIRED，验证请求失败返回 502。"
    ]
  },
  {
    "id": "qr-qishui-verify-request",
    "group": "qr",
    "method": "POST",
    "path": "/admin/qr/qishui/verify/request",
    "title": "汽水二次验证桥接请求",
    "auth": "qver",
    "summary": "与 /admin/qr/qishui/request 相同，供 security_host iframe 的 bridgeRoot 使用。",
    "typeName": "QishuiSecondVerifyRequestBody",
    "typeCode": "interface QishuiSecondVerifyRequestBody {\n  key?: string;\n  token?: string;\n  request?: Record\u003cstring, unknown>;\n}",
    "params": [
      {
        "name": "key",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "二维码会话 key；也可通过 token 传入。"
      },
      {
        "name": "token",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "key 的兼容别名。"
      },
      {
        "name": "request",
        "in": "body",
        "type": "Record\u003cstring, unknown>",
        "required": false,
        "desc": "转发给汽水安全验证 SDK 的请求数据。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": { \"...\": \"汽水安全验证接口返回的数据\" }\n}"
      }
    ]
  },
  {
    "id": "qr-qishui-verify-start",
    "group": "qr",
    "method": "POST",
    "path": "/admin/qr/qishui/verify/start",
    "title": "初始化汽水二次验证",
    "auth": "qver",
    "summary": "查询当前扫码会话是否需要二次验证，并返回验证组件初始化参数。",
    "typeName": "QishuiSecondVerifySessionBody",
    "typeCode": "interface QishuiSecondVerifySessionBody {\n  key?: string;\n  token?: string;\n}",
    "params": [
      {
        "name": "key",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "二维码会话 key；未走管理员认证时必填。"
      },
      {
        "name": "token",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "key 的兼容别名。"
      }
    ],
    "responses": [
      {
        "label": "需要二次验证",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"required\": true,\n    \"state\": \"pending\",\n    \"decision\": {},\n    \"generalParams\": {},\n    \"verifyWays\": [],\n    \"verifyScene\": \"...\"\n  }\n}"
      },
      {
        "label": "当前会话无需验证",
        "code": "{\n  \"success\": false,\n  \"error\": \"当前会话不需要二次验证\"\n}"
      }
    ]
  },
  {
    "id": "qr-qishui-verify-complete",
    "group": "qr",
    "method": "POST",
    "path": "/admin/qr/qishui/verify/complete",
    "title": "完成汽水二次验证",
    "auth": "qver",
    "summary": "二次验证组件完成后，携带会话 key 重试扫码确认。",
    "typeName": "QishuiSecondVerifySessionBody",
    "typeCode": "interface QishuiSecondVerifySessionBody {\n  key?: string;\n  token?: string;\n}",
    "params": [
      {
        "name": "key",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "二维码会话 key；未走管理员认证时必填。"
      },
      {
        "name": "token",
        "in": "body",
        "type": "string",
        "required": false,
        "desc": "key 的兼容别名。"
      }
    ],
    "responses": [
      {
        "label": "确认成功",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"platform\": \"qishui\",\n    \"status\": \"confirmed\",\n    \"loggedIn\": true,\n    \"cookie\": \"sessionid=...\",\n    \"message\": \"登录成功\"\n  }\n}"
      }
    ]
  },
  {
    "id": "monitor-get",
    "group": "monitor",
    "method": "GET",
    "path": "/admin/monitor",
    "title": "读取监测配置",
    "auth": "admin",
    "summary": "读取 Cookie 定时监测开关与检查间隔。",
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": { \"enabled\": true, \"interval\": 60 }\n}"
      }
    ]
  },
  {
    "id": "monitor-update",
    "group": "monitor",
    "method": "PUT",
    "path": "/admin/monitor",
    "title": "更新监测配置",
    "auth": "admin",
    "summary": "调整定时监测开关与间隔，保存后立即重启监测调度器。",
    "typeName": "MonitorUpdateBody",
    "typeCode": "interface MonitorUpdateBody {\n  enabled?: boolean;\n  interval?: number | string;\n}",
    "params": [
      {
        "name": "enabled",
        "in": "body",
        "type": "boolean",
        "required": false,
        "desc": "是否启用定时监测。"
      },
      {
        "name": "interval",
        "in": "body",
        "type": "number | string",
        "required": false,
        "desc": "检查间隔分钟数，范围 5-1440。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": { \"enabled\": true, \"interval\": 60 }\n}"
      }
    ]
  },
  {
    "id": "monitor-status",
    "group": "monitor",
    "method": "GET",
    "path": "/admin/monitor/status",
    "title": "读取监测运行状态",
    "auth": "admin",
    "summary": "返回调度器的实际运行状态、最近检查时间和累计次数。",
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"isRunning\": true,\n    \"enabled\": true,\n    \"interval\": 60,\n    \"lastCheckTime\": 1700000000000,\n    \"checkCount\": 12,\n    \"errorCount\": 0,\n    \"webhookEnabled\": true,\n    \"webhookConfigured\": true\n  }\n}"
      }
    ]
  },
  {
    "id": "monitor-check",
    "group": "monitor",
    "method": "POST",
    "path": "/admin/monitor/check",
    "title": "立即检查 Cookie",
    "auth": "admin",
    "summary": "立即执行一轮全部启用账号的监测；未启用时返回 400。",
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"message\": \"检查已完成\"\n}"
      },
      {
        "label": "服务未启用",
        "code": "{\n  \"success\": false,\n  \"error\": \"监测服务未启用\"\n}"
      }
    ]
  },
  {
    "id": "monitor-logs",
    "group": "monitor",
    "method": "GET",
    "path": "/admin/monitor/logs",
    "title": "监测日志",
    "auth": "admin",
    "summary": "倒序分页获取监测与通知记录。",
    "params": [
      {
        "name": "limit",
        "in": "query",
        "type": "number",
        "required": false,
        "desc": "每页数量，默认 100。"
      },
      {
        "name": "offset",
        "in": "query",
        "type": "number",
        "required": false,
        "desc": "偏移量，默认 0。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": [\n    {\n      \"id\": \"ml_...\",\n      \"timestamp\": 1700000000000,\n      \"type\": \"check_complete\",\n      \"totalChecked\": 3\n    }\n  ]\n}"
      }
    ]
  },
  {
    "id": "config-get",
    "group": "monitor",
    "method": "GET",
    "path": "/admin/config",
    "title": "读取后台配置",
    "auth": "admin",
    "summary": "返回后台路径、Webhook、监测与汽水签名服务等配置摘要。",
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"adminPath\": \"admin\",\n    \"webhookUrl\": \"https://hooks.example.com/...\",\n    \"monitorEnabled\": true,\n    \"monitorInterval\": 60,\n    \"qishuiSignerUrl\": null,\n    \"fmPriorityCookieIds\": { \"netease\": \"ck_...\" }\n  }\n}"
      }
    ]
  },
  {
    "id": "config-qishui-signer",
    "group": "monitor",
    "method": "PUT",
    "path": "/admin/config/qishui-signer",
    "title": "设置汽水签名服务地址",
    "auth": "admin",
    "summary": "更新或清空 qishui-signer 远程签名地址。",
    "typeName": "QishuiSignerBody",
    "typeCode": "interface QishuiSignerBody {\n  url?: string | null;\n}",
    "params": [
      {
        "name": "url",
        "in": "body",
        "type": "string | null",
        "required": false,
        "desc": "http(s) 地址；留空表示使用本地签名模式。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": { \"qishuiSignerUrl\": \"http://qishui-signer:8080/sign\" }\n}"
      }
    ],
    "notes": [
      "地址必须以 http:// 或 https:// 开头。"
    ]
  },
  {
    "id": "config-fm-priority",
    "group": "monitor",
    "method": "PUT",
    "path": "/admin/config/fm-priority",
    "title": "设置 FM 优先账号",
    "auth": "admin",
    "summary": "为指定平台设置或清除 FM 优先 Cookie，账号必须属于该平台。",
    "typeName": "FmPriorityBody",
    "typeCode": "interface FmPriorityBody {\n  platform: \"netease\" | \"tencent\" | \"qishui\" | \"kugou\";\n  cookieId?: string | null;\n}",
    "params": [
      {
        "name": "platform",
        "in": "body",
        "type": "\"netease\" | \"tencent\" | \"qishui\" | \"kugou\"",
        "required": true,
        "desc": "目标平台。"
      },
      {
        "name": "cookieId",
        "in": "body",
        "type": "string | null",
        "required": false,
        "desc": "Cookie ID；为空或 null 时清除该平台的优先账号。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"fmPriorityCookieIds\": { \"netease\": \"ck_...\" }\n  }\n}"
      }
    ]
  },
  {
    "id": "config-admin-path",
    "group": "monitor",
    "method": "PUT",
    "path": "/admin/config/admin-path",
    "title": "修改后台访问路径",
    "auth": "admin",
    "summary": "设置后台页面路径，保存后需重启服务才能生效。",
    "typeName": "AdminPathBody",
    "typeCode": "interface AdminPathBody {\n  adminPath: string;\n}",
    "params": [
      {
        "name": "adminPath",
        "in": "body",
        "type": "string",
        "required": true,
        "desc": "至少 3 个字符，只能包含字母、数字、下划线、连字符；api 与 test 为保留路径。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": { \"adminPath\": \"secret-admin\" }\n}"
      }
    ]
  },
  {
    "id": "webhook-get",
    "group": "monitor",
    "method": "GET",
    "path": "/admin/webhook",
    "title": "读取 Webhook 配置",
    "auth": "admin",
    "summary": "读取通知开关、地址、Content-Type、请求头与 Body 模板。",
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"url\": \"https://hooks.example.com/...\",\n    \"enabled\": true,\n    \"contentType\": \"application/json\",\n    \"headers\": { \"Authorization\": \"Bearer ...\" },\n    \"bodyTemplate\": null\n  }\n}"
      }
    ]
  },
  {
    "id": "webhook-update",
    "group": "monitor",
    "method": "PUT",
    "path": "/admin/webhook",
    "title": "更新 Webhook 配置",
    "auth": "admin",
    "summary": "保存 Webhook 通知地址、开关、Headers 与 Body 模板。",
    "typeName": "WebhookUpdateBody",
    "typeCode": "interface WebhookUpdateBody {\n  url?: string | null;\n  enabled?: boolean;\n  contentType?: string | null;\n  headers?: string | Record\u003cstring, string>;\n  bodyTemplate?: unknown;\n}",
    "params": [
      {
        "name": "url",
        "in": "body",
        "type": "string | null",
        "required": false,
        "desc": "Webhook 地址，必须是合法 HTTP(S) URL。"
      },
      {
        "name": "enabled",
        "in": "body",
        "type": "boolean",
        "required": false,
        "desc": "是否启用通知。"
      },
      {
        "name": "contentType",
        "in": "body",
        "type": "string | null",
        "required": false,
        "desc": "请求 Content-Type。"
      },
      {
        "name": "headers",
        "in": "body",
        "type": "string | Record\u003cstring, string>",
        "required": false,
        "desc": "自定义请求头，可传 JSON 字符串或对象。"
      },
      {
        "name": "bodyTemplate",
        "in": "body",
        "type": "unknown",
        "required": false,
        "desc": "JSON 字符串或对象形式的 Body 模板。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": {\n    \"url\": \"https://hooks.example.com/...\",\n    \"enabled\": true,\n    \"contentType\": \"application/json\",\n    \"headers\": {},\n    \"bodyTemplate\": null\n  }\n}"
      }
    ],
    "notes": [
      "headers 与 bodyTemplate 为字符串时会校验 JSON 格式；格式错误返回 400。"
    ]
  },
  {
    "id": "webhook-test",
    "group": "monitor",
    "method": "POST",
    "path": "/admin/webhook/test",
    "title": "发送 Webhook 测试消息",
    "auth": "admin",
    "summary": "使用当前 Webhook 配置发送一条测试通知。",
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"message\": \"Webhook测试消息已发送\"\n}"
      },
      {
        "label": "失败",
        "code": "{\n  \"success\": false,\n  \"error\": \"发送失败原因\"\n}"
      }
    ]
  },
  {
    "id": "logs-api",
    "group": "logs",
    "method": "GET",
    "path": "/admin/logs/api",
    "title": "接口日志",
    "auth": "admin",
    "summary": "倒序分页读取接口请求日志，包含状态、耗时、错误码与响应片段。",
    "params": [
      {
        "name": "limit",
        "in": "query",
        "type": "number",
        "required": false,
        "desc": "每页数量，默认 100，范围 1-500。"
      },
      {
        "name": "offset",
        "in": "query",
        "type": "number",
        "required": false,
        "desc": "偏移量，默认 0。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": [\n    {\n      \"id\": \"api_...\",\n      \"timestamp\": 1700000000000,\n      \"category\": \"upstream\",\n      \"level\": \"error\",\n      \"method\": \"GET\",\n      \"path\": \"/api\",\n      \"status\": 502,\n      \"durationMs\": 1204,\n      \"platform\": \"tencent\",\n      \"cookieId\": \"ck_...\",\n      \"code\": \"UPSTREAM_REQUEST_FAILED\",\n      \"error\": \"...\"\n    }\n  ]\n}"
      }
    ]
  },
  {
    "id": "logs-operation",
    "group": "logs",
    "method": "GET",
    "path": "/admin/logs/operation",
    "title": "操作日志",
    "auth": "login",
    "summary": "倒序分页读取后台操作日志。",
    "params": [
      {
        "name": "limit",
        "in": "query",
        "type": "number",
        "required": false,
        "desc": "每页数量，默认 100。"
      },
      {
        "name": "offset",
        "in": "query",
        "type": "number",
        "required": false,
        "desc": "偏移量，默认 0。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "{\n  \"success\": true,\n  \"data\": [\n    {\n      \"id\": \"log_...\",\n      \"action\": \"cookie_add\",\n      \"details\": \"添加网易云 Cookie: 主力账号\",\n      \"username\": \"admin\",\n      \"timestamp\": 1700000000000,\n      \"ip\": \"\"\n    }\n  ]\n}"
      }
    ]
  },
  {
    "id": "page-home",
    "group": "pages",
    "method": "GET",
    "path": "/",
    "title": "项目首页",
    "auth": "public",
    "summary": "返回项目介绍与使用说明 HTML 页面。",
    "responses": [
      {
        "label": "成功",
        "code": "Content-Type: text/html\n\n\u003c!DOCTYPE html> ..."
      }
    ],
    "notes": [
      "后台页面位于 /{ADMIN_PATH}（默认 /admin），属于 HTML 页面入口，不在 JSON API 列表内。"
    ]
  },
  {
    "id": "page-test",
    "group": "pages",
    "method": "GET",
    "path": "/test",
    "title": "在线测试页面",
    "auth": "api",
    "summary": "返回内核测试用 HTML 页面，需要 API Token 鉴权。",
    "params": [
      {
        "name": "Authorization",
        "in": "header",
        "type": "string",
        "required": true,
        "desc": "Bearer \u003cAPI Token>。"
      }
    ],
    "responses": [
      {
        "label": "成功",
        "code": "Content-Type: text/html\n\n\u003c!DOCTYPE html> ..."
      }
    ]
  }
];
