import { createClient } from "redis";
import { config } from "./config.js";

export const redis = createClient({
  url: config.redisUrl,
  socket: {
    connectTimeout: 5_000,
    // Reconnect forever with capped backoff; /health reports 503 meanwhile.
    reconnectStrategy: (retries) => Math.min(retries * 200, 5_000),
  },
});

redis.on("error", (err) => {
  console.error("[redis] error:", err.message);
});
redis.on("ready", () => console.log("[redis] ready"));
