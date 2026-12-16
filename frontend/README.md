# Meting 控制台前端

以 `proto/` 静态原型为蓝本，使用 **React 19 + Vite + TypeScript + React Router** 重建的管理后台。视觉、响应式布局和交互均保留原型的 Apple 风格：半透明材质、系统主题色、克制层级、弹簧动效与无障碍偏好降级。

## 快速开始

```bash
cd frontend
npm install
npm run dev       # http://127.0.0.1:5173
npm run build     # 类型检查并生成 dist/
npm run preview   # http://127.0.0.1:4173
```

演示账号：任意用户名 + 任意密码。管理后台数据都在内存中，刷新页面恢复初始演示数据；登录会话与主题偏好写入 `localStorage`。启用双因素认证后，登录验证码输入任意 6 位数字即可。

## 路由

| 路径 | 页面 | 访问控制 |
| --- | --- | --- |
| `/` | 按登录状态跳转 | 自动 |
| `/login` | 登录、双因素验证 | 仅未登录可访问 |
| `/dashboard` | 仪表盘 | 需登录 |
| `/cookies` | Cookie 管理 | 需登录 |
| `/monitor` | Cookie 监测 | 需登录 |
| `/tokens` | API Token | 需登录 |
| `/logs` | 操作日志 | 需登录 |
| `/api-logs` | 接口日志 | 需登录 |
| `/users` | 用户管理 | 需登录 |
| `/settings` | 设置 | 需登录 |

`ProtectedRoute` 保存来源地址，登录后会返回原先访问的受保护页面。`PublicOnlyRoute` 阻止已登录用户回到登录页。

部署到静态服务器时，需要把未知路径回退到 `index.html`，以支持 BrowserRouter 刷新子路由。

## 目录结构

```text
frontend/
├── public/
│   └── favicon.svg
├── src/
│   ├── main.tsx                 # 应用入口与 Provider 组合
│   ├── App.tsx                  # 路由表
│   ├── routes/
│   │   └── RouteGuards.tsx      # 登录守卫与公开路由守卫
│   ├── pages/                   # 每个路由对应一个页面
│   │   ├── LoginPage.tsx
│   │   ├── DashboardPage.tsx
│   │   ├── CookiesPage.tsx
│   │   ├── MonitorPage.tsx
│   │   ├── TokensPage.tsx
│   │   ├── OperationLogsPage.tsx
│   │   ├── ApiLogsPage.tsx
│   │   ├── UsersPage.tsx
│   │   └── SettingsPage.tsx
│   ├── components/
│   │   ├── layout/              # ConsoleLayout、Sidebar、Topbar
│   │   ├── ui/                  # Icon、Modal、Toast、Confirm、Badge、Switch 等
│   │   ├── cookies/             # 新增/编辑 Cookie、扫码、滑块验证
│   │   ├── tokens/              # 创建 Token、一次性展示 Token
│   │   ├── users/               # 用户表单弹层
│   │   ├── settings/            # 双因素认证三步弹层
│   │   └── logs/                # 接口日志详情抽屉
│   ├── store/
│   │   ├── AppProvider.tsx      # 全局状态 Context
│   │   ├── appReducer.ts        # 领域动作与操作日志写入
│   │   └── seed.ts              # 演示数据与时间种子
│   ├── theme/
│   │   └── ThemeProvider.tsx    # 跟随系统 / 浅色 / 深色
│   ├── styles/                  # 按层次拆分的样式
│   │   ├── 01-foundation.css    # 设计令牌、重置、基础排版
│   │   ├── 02-shell.css         # 应用外壳、侧栏、顶栏、内容标题
│   │   ├── 03-components.css    # 卡片、按钮、表单、表格、徽章
│   │   ├── 04-pages.css         # 监测页专属样式
│   │   ├── 05-overlays.css      # 弹层、抽屉、登录页、Toast
│   │   ├── 06-motion-responsive.css
│   │   ├── 07-app.css           # React Router 链接补充
│   │   └── index.css
│   ├── config/
│   │   └── platforms.ts         # 平台元数据、导航与路由元数据
│   ├── lib/                     # 时间/数字格式化、剪贴板、存储
│   └── types/
│       └── index.ts             # 领域模型与状态类型
├── index.html
├── vite.config.ts
├── tsconfig.json
└── package.json
```

## 分层约定

- **页面**只负责组装视图和页面级交互状态；可复用的弹层、抽屉、表单放到 `components/<领域>/`。
- **通用交互组件**（Modal、Toast、Confirm、Switch 等）放在 `components/ui/`，不依赖具体页面。
- **领域状态**集中在 `store/appReducer.ts`，所有写操作（包括自动追加操作日志）走同一套 action。
- **展示数据**与导航元数据分别放在 `store/seed.ts`、`config/platforms.ts`，页面不硬编码平台名称和路由标签。
- **样式**沿用原型的 class 命名并按层次拆分，页面只使用语义化结构，不写行内布局样式。

## 演示环境说明

- 真实服务调用均未接入；所有验证、扫码、Webhook、开关和增删改均为本地演示。
- 二维码由本地确定性算法生成，仅用于视觉还原，不能实际扫码。
- QQ 音乐滑块拖到接近 92% 即通过，再点击“完成并重试”会移除待处理横幅。
- 操作日志、接口日志、监测设置、Token、用户等信息刷新后恢复初始值。
- 主题偏好和登录会话会保留；双因素认证开关本身属于演示数据，刷新后也恢复初始值。

## 接入真实后端

建议保留页面和组件，只替换 `src/store/` 层：

1. 把 `seed.ts` 的演示数据替换为初始化请求。
2. 把 `appReducer.ts` 中各 action 改为调用管理接口，成功后更新状态并追加操作日志。
3. 把登录、双因素验证和会话恢复接入真实认证接口；`ProtectedRoute` 和 `RouteGuards.tsx` 的边界无需改动。
