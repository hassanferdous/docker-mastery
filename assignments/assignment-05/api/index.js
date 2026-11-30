const express = require('express')
const {Pool} = require('pg')

const PORT = process.env.PORT || 8000
const DATABASE_URL = process.env.DATABASE_URL

if (!DATABASE_URL) {
	console.error('DATABASE_URL must be set')
	process.exit(1)
}

const db = new Pool({connectionString: DATABASE_URL})

const app = express()
app.use(express.json())

app.get('/health', async (req, res) => {
	try {
		await db.query('SELECT 1')
		res.json({status: 'ok', postgres: 'up'})
	} catch (err) {
		res.status(503).json({status: 'error', message: err.message})
	}
})

// TODO (Challenge 1): GET /notes — return every row from the notes table.

// TODO (Challenge 1): POST /notes — insert {text} and return the new row (201).
// Reject a missing or blank text with 400.

// TODO (Challenge 2): add a route (e.g. GET /version) and change its response
// while the stack is running to prove the bind mount + node --watch reload.

async function start() {
	// TODO (Challenge 1): create the notes table here with
	// CREATE TABLE IF NOT EXISTS so restarts don't fail.
	await db.query('SELECT 1')
	app.listen(PORT, () => console.log(`API listening on port ${PORT}`))
}

start().catch((err) => {
	console.error('Failed to start:', err.message)
	process.exit(1)
})
