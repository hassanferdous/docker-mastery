import { connection } from "next/server";

// Liveness probe for the Docker healthcheck. Lives outside /api because nginx
// sends /api/* to the backend. Deliberately does not call the backend, so an
// API outage doesn't mark the frontend unhealthy too.
export async function GET() {
	// With cacheComponents, a GET handler without runtime data is prerendered at
	// build time; connection() forces it to run on every request.
	await connection();

	return Response.json(
		{ status: "ok", uptime: Math.round(process.uptime()) },
		{ headers: { "Cache-Control": "no-store" } },
	);
}
