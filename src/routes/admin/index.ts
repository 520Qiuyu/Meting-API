import { Hono } from "hono";
import type { AppEnv } from "../../types/hono.ts";
import authRouter from "./auth.ts";
import cookiesRouter from "./cookies.ts";
import qrRouter from "./qr.ts";
import musicRouter from "./music.ts";
import logsRouter from "./logs.ts";
import contributionsRouter from "./contributions.ts";
import usersRouter from "./users.ts";
import configRouter from "./config.ts";
import webhookRouter from "./webhook.ts";
import monitorRouter from "./monitor.ts";
import twofaRouter from "./twofa.ts";
import tokensRouter from "./tokens.ts";

const admin = new Hono<AppEnv>();

// 管理端认证接口
admin.route("/", authRouter);
// cookie管理
admin.route("/cookies", cookiesRouter);
// 扫码登录管理
admin.route("/qr", qrRouter);
admin.route("/", musicRouter);
// 日志管理
admin.route("/logs", logsRouter);
// 共享Cookie管理
admin.route("/", contributionsRouter);
// 管理平台用户管理
admin.route("/users", usersRouter);
// 配置管理
admin.route("/config", configRouter);
// 回调管理
admin.route("/webhook", webhookRouter);
// cookie监测管理
admin.route("/monitor", monitorRouter);
// 双因素认证管理
admin.route("/2fa", twofaRouter);
// 令牌管理(用于调用本API的接口)
admin.route("/tokens", tokensRouter);

export default admin;
