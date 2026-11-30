import {serve} from '@hono/node-server'
import {Hono, type Context} from 'hono'

import {Pool} from '../node_modules/@types/pg/index.js'

const DATABASE_URL = process.env.DATABASE_URL || ''

if (!DATABASE_URL) {
	console.error('DATABASE_URL is not defined')
	process.exit(1)
}

// create pool connection
const db = new Pool({
	connectionString: DATABASE_URL,
})

// create notes table on startup (no migrations); exit if db is unreachable
try {
	await db.query(`CREATE TABLE IF NOT EXISTS notes (
		id SERIAL PRIMARY KEY,
		text TEXT NOT NULL,
		created_at TIMESTAMPTZ NOT NULL DEFAULT now()
	)`)
} catch (error) {
	console.error('Failed to initialize database', error)
	process.exit(1)
}

const app = new Hono({strict: false})

app.get('/', (c) => {
	return c.text('Hello Hono!')
})

const health = async (c: Context) => {
	try {
		await db.query('SELECT $1::text as message', ['Hello world!'])
		return c.json(
			{
				status: 'OK',
				postgresql: 'OK',
				message: 'The server is healthy',
			},
			200,
		)
	} catch (error) {
		return c.json({status: 'ERROR', postgresql: 'DOWN'}, 503)
	}
}

// Public API, served under /api (nginx forwards the path unchanged)
const api = new Hono()

api.get('/', (c) => {
	return c.text('well come to the backend')
})

api.post('/notes', async (c) => {
	try {
		const body = await c.req.json<{text?: unknown}>().catch(() => null)
		if (!body) return c.json({error: 'Invalid JSON body'}, 400)
		const text = typeof body.text === 'string' ? body.text.trim() : ''
		if (!text) return c.json({error: 'Note text is required'}, 400)
		const {rows} = await db.query(
			'INSERT INTO notes (text) VALUES ($1) RETURNING id, text, created_at',
			[text],
		)
		return c.json({note: rows[0]}, 201)
	} catch (error) {
		return c.json({error: 'Failed to add note'}, 500)
	}
})

api.get('/notes', async (c) => {
	try {
		const {rows} = await db.query(
			'SELECT id, text, created_at FROM notes ORDER BY id DESC',
		)

		return c.json({notes: rows}, 200)
	} catch (error) {
		return c.json({error: 'Failed to fetch notes'}, 500)
	}
})

api.get('/health', health)

app.route('/api', api)

serve(
	{
		fetch: app.fetch,
		port: Number(process.env.PORT) || 8000,
	},
	(info) => {
		console.log(`Server is running on http://localhost:${info.port}`)
	},
)
