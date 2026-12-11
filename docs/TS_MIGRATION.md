# TypeScript 迁移手册

> 状态：**阶段 0 已完成**（工具链落地，代码仍是 JS，行为零变更）。

## 1. 已装什么

| 包 | 版本 | 用途 |
| --- | --- | --- |
| `typescript` | 7.0.2 | `tsc` 只做类型检查（`noEmit`），不参与产线构建 |
| `@types/node` | 26.6.11 | 对齐 `.vscode/launch.json` 里跑的 Node 26 |
| `tsx` | 4.23.15 | 本地直接跑 `.ts` 入口（esbuild 内核，无需先编译） |

`package-lock.json` 已同步（Dockerfile 走 `npm ci`），`pnpm-lock.yaml` 也已更新（`pnpm*` 在 `.gitignore` 里，不进仓库）。

## 2. 常用命令

```bash
pnpm run typecheck        # tsc -p tsconfig.json（当前 0 error）
pnpm run typecheck:watch  # 边改边看
pnpm run test             # vitest，270 passed
pnpm run dev              # tsx watch ./serve.js（迁移后仍可用）
```

### 本机环境注意（Volta shim 会挂）

这台机器上 `node -v` / `pnpm -v` 走 Volta shim 会卡住，但 `node_modules/.bin/*.CMD` 正常。
所以：

- 跑脚本没问题：`pnpm run typecheck`、`pnpm exec vitest run` 都能过。
- 需要裸 `node` 时用绝对路径：
  `& "$env:LOCALAPPDATA\Volta\tools\image\node\22.21.1\node.exe" serve.js`
- `pnpm-workspace.yaml` 只有 `allowBuilds`、没有 `packages`，pnpm 8 装不上（lock 是 v9.0），
  用 corepack 缓存里的 pnpm 11：`node "$env:LOCALAPPDATA\node\corepack\v1\pnpm\11.7.0\bin\pnpm.cjs" ...`

## 3. tsconfig 基线

关键取舍：

- `allowJs: true` + `checkJs: false`：`.js` 只解析、不校验，可以逐个文件改名，不会一次爆上千错误。
- `noEmit: true`：编译输出交给 esbuild，`tsc` 只当类型检查器，产物链路不变。
- `module`/`moduleResolution` = `NodeNext`：项目是 `"type": "module"`，代码里 `import './x.js'` 的写法
  在改名为 `.ts` 后依然能解析（TS 会把 `./x.js` 映射到 `x.ts`），**所以迁移期间不用改 import 路径**。
- `strict: false` 起步，每迁完一批再逐项打开。

## 4. 迁移路线

按「被依赖多 → 被依赖少」的外围先动，每步都能独立回归（`typecheck` + `vitest` + 冒烟 `GET /`）。

### 阶段 1：叶子工具模块（零依赖，最安全）
`src/util.js`、`src/service/music-errors.js`、
`src/service/qishui-signer-config.js`、`src/vendor/folia/qrcDecrypt.js`

做法：`git mv x.js x.ts` → 补参数/返回类型 → `pnpm run typecheck`。
环境变量统一走 `src/env.ts` 的 `readEnv/readEnvString/readEnvBoolean/readEnvInt`，不要再写 `process.env.X || ...`。

> 已完成：`src/config.ts`（含 `src/env.ts`、`src/types/config.ts`）。

### 阶段 2：service 层
`src/service/api.js`、`structured-lyrics.js`、`netease-pagination.js`。
这一步起给 Hono `Context` 上泛型：`Context<Env>`，把 `c.get('apiLogContext')`、`c.get('httpError')`
这类字符串 key 收进一个 `AppEnv` 类型里（`app.js` 里的日志中间件已经在用）。

### 阶段 3：providers（量最大，按平台切）
顺序建议：`netease` → `tencent` → `kugou` → `qishui`（qishui 里有 `security/` 的 240KB 内联 SDK，
**不要迁**，加进 `exclude` 当第三方产物看待）。
每迁一个平台：改 `providers/index.js` 的类型签名 → 跑该平台对应的 `*.test.js`。

### 阶段 4：admin（体积最大，`page.js` 151KB / `store.js` 58KB / `api.js` 40KB）
`store.js` 先动（纯数据层，测试最多：`store-priority`、`store-kugou`），
`page.js` 主要是模板字符串，建议只加 `Params` 类型、不动内部。
`cookie-validator.js`、`cookie-monitor.js` 涉及定时器与外部请求，放在 `store` 之后。

### 阶段 5：入口
- `serve.js`、`app.js` → `.ts`
- 只保留 Node 运行时，没有打包步骤：Deno 入口、Vercel 适配层（`api/index.js`）与
  Cloudflare Workers 的 esbuild 产物都已移除，入口由 `node serve.js` 直接跑源码。

### 阶段 6：收紧
1. `checkJs: true` 打开，把剩余 JS 的隐式 any 清掉；
2. `strict: true`，逐项：`noImplicitAny` → `strictNullChecks` → `strictFunctionTypes`；
3. 最后把 `include` 里的 `*.js` 收掉，只留 TS。

## 5. 每步的验证清单

```bash
pnpm run typecheck      # 0 error
pnpm run test           # 264 passed（新增类型不改行为）
node serve.js           # GET / 200；/api 无 token 时 401 属正常（apiTokenMiddleware）
```

## 6. 已知坑

- `qrcode` 没有自带类型，迁到 `src/providers/*/qr*.ts` 时需要 `@types/qrcode`；
  `puppeteer-core`、`hono`、`mqtt`、`nanoid` 自带类型，不用装。
- `vitest` 是 0.29，`vitest/globals` 类型与 TS 7 组合未验证；测试文件里现在是显式
  `import { describe, it, expect } from 'vitest'`，保持这个写法最稳。
- `tsc` 只做类型检查不 emit，产物就是源码本身；CI 里加 `typecheck` 步骤即可，没有 build。
- `node_modules/.pnpm/.../typescript` 是 pnpm 布局，`tsc.CMD` 里已带 `NODE_PATH`，直接用没问题。
- 加密相关一律用 `node:crypto` / `node:buffer`，不要再引 `crypto-browserify`、`buffer` 这类浏览器垫片。
