import {serve} from '@hono/node-server'
import {Hono, type Context} from 'hono'

const app = new Hono({strict: false})

app.get('/', (c) => {
	return c.text('Hello Hono!')
})

const health = (c: Context) => {
	return c.json(
		{
			message: 'OK. The server is healthy',
		},
		200,
	)
}

// Public API, served under /api (nginx forwards the path unchanged)
const api = new Hono()

api.get('/health', health)

api.get('/', (c) => {
	return c.text('well come to the backend')
})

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
