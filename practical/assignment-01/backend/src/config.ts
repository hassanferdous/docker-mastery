// Fail fast on missing config: a misconfigured container should exit with a
// clear log line, not retry forever (see Scenario C in REQUIREMENTS.md).
function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`[config] missing required env var ${name}`);
    process.exit(1);
  }
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 8000),
  databaseUrl: required("DATABASE_URL"),
  redisUrl: required("REDIS_URL"),
  cacheTtlSeconds: Number(process.env.CACHE_TTL_SECONDS ?? 30),
};
