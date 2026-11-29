import {connection} from 'next/server'

// Liveness probe for the compose healthcheck. connection() opts out of
// build-time prerendering so every probe hits the running server.
export async function GET() {
	await connection()
	return Response.json({status: 'ok', uptime: process.uptime()})
}
