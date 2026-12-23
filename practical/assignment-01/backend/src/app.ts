import express, { type NextFunction, type Request, type Response } from "express";
import { redis } from "./cache.js";
import { config } from "./config.js";
import { pool } from "./db.js";

// nginx strips the /api prefix (`proxy_pass http://backend:8000/;`),
// so routes here are mounted at the root.
export const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(express.json({ limit: "100kb" }));

const NOTES_CACHE_KEY = "notes:all";

async function check(fn: () => Promise<unknown>): Promise<"up" | "down"> {
  try {
    await fn();
    return "up";
  } catch {
    return "down";
  }
}

app.get("/health", async (_req, res) => {
  const [postgres, cache] = await Promise.all([
    check(() => pool.query("SELECT 1")),
    // isReady is false while reconnecting; ping would otherwise queue until timeout.
    check(async () => {
      if (!redis.isReady) throw new Error("not ready");
      await redis.ping();
    }),
  ]);
  const healthy = postgres === "up" && cache === "up";
  res.status(healthy ? 200 : 503).json({
    status: healthy ? "ok" : "degraded",
    postgres,
    redis: cache,
    uptime: Math.round(process.uptime()),
  });
});

app.get("/notes", async (_req, res) => {
  const cached = redis.isReady ? await redis.get(NOTES_CACHE_KEY).catch(() => null) : null;
  if (cached) {
    res.set("X-Cache", "HIT").json(JSON.parse(cached));
    return;
  }

  const { rows } = await pool.query(
    "SELECT id, content, created_at FROM notes ORDER BY id DESC LIMIT 100",
  );
  if (redis.isReady) {
    await redis
      .set(NOTES_CACHE_KEY, JSON.stringify(rows), {
        expiration: { type: "EX", value: config.cacheTtlSeconds },
      })
      .catch(() => {});
  }
  res.set("X-Cache", "MISS").json(rows);
});

app.post("/notes", async (req, res) => {
  const content = typeof req.body?.content === "string" ? req.body.content.trim() : "";
  if (!content) {
    res.status(400).json({ error: "content is required" });
    return;
  }

  const { rows } = await pool.query(
    "INSERT INTO notes (content) VALUES ($1) RETURNING id, content, created_at",
    [content],
  );
  if (redis.isReady) await redis.del(NOTES_CACHE_KEY).catch(() => {});
  res.status(201).json(rows[0]);
});

app.use((_req, res) => {
  res.status(404).json({ error: "not found" });
});

// Express 5 forwards rejected promises from async handlers here.
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[http]", err.message);
  res.status(500).json({ error: "internal server error" });
});
