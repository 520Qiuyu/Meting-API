import type { Handler } from "hono";
import { createRequire } from "node:module";
import config from "../config.ts";
import { renderHomepage } from "../homepage.js";
import type { AppEnv } from "../types/hono.ts";
import { get_runtime, get_url } from "../util.js";

const require = createRequire(import.meta.url);
const { version: APP_VERSION } = require("../../package.json") as { version: string };

/** 首页：把当前请求的对外基址、运行时与版本号交给模板 */
export const homeHandler: Handler<AppEnv> = c => {
  return c.html(
    renderHomepage({
      baseUrl: get_url(c),
      runtime: get_runtime(),
      port: config.PORT,
      overseas: Boolean(config.OVERSEAS),
      version: APP_VERSION,
    }),
  );
};

