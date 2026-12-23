import { setTimeout as sleep } from "node:timers/promises";
import { app } from "./app.js";
import { redis } from "./cache.js";
import { config } from "./config.js";
import { migrate, pool } from "./db.js";

const MAX_ATTEMPTS = 10;

// Compose `depends_on: service_healthy` covers the normal start, but a manual
// `docker compose up backend` or a slow db still needs a bounded retry.
async function withRetry(name: string, fn: () => Promise<unknown>) {
  for (let attempt = 1; ; attempt++) {
    try {
      await fn();
      console.log(`[boot] ${name} ready`);
      return;
    } catch (err) {
      if (attempt >= MAX_ATTEMPTS) throw err;
      const delay = Math.min(attempt * 1_000, 5_000);
      console.warn(
        `[boot] ${name} not ready (${(err as Error).message}), retry ${attempt}/${MAX_ATTEMPTS} in ${delay}ms`,
      );
      await sleep(delay);
    }
  }
}

async function main() {
  await withRetry("postgres", migrate);
  await withRetry("redis", () => redis.connect());

  const server = app.listen(config.port, () => {
    console.log(`[boot] api listening on :${config.port}`);
  });

  // docker stop sends SIGTERM; drain HTTP, then close pools before the 10s SIGKILL.
  const shutdown = (signal: string) => {
    console.log(`[shutdown] ${signal} received`);
    server.close(async () => {
      await Promise.allSettled([pool.end(), redis.close()]);
      console.log("[shutdown] done");
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 8_000).unref();
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((err) => {
  console.error("[boot] fatal:", err.message);
  process.exit(1);
});
