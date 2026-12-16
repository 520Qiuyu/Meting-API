import { serve } from "@hono/node-server";
import "dotenv/config";
import app from "./app.ts";
import config from "./src/config.ts";

const port = Number(config.PORT);

if (!Number.isInteger(port) || port < 0 || port > 65535) {
  throw new Error(`PORT 无效: ${JSON.stringify(config.PORT)}`);
}

serve(
  {
    fetch: app.fetch,
    port,
  },
  info => {
    console.log("info", info);
    console.log(`Server is running on http://localhost:${port}`);
  },
);

