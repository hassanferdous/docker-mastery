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
app.get('/notes', async (req, res) => {
	try {
		const result = await db.query('SELECT * FROM notes')
		res.json({notes: result.rows})
	} catch (err) {
		res.status(500).json({message: err.message})
	}
})

// TODO (Challenge 1): POST /notes — insert {text} and return the new row (201).
// Reject a missing or blank text with 400.
app.post('/notes', async (req, res) => {
	try {
		const text = req.body.text.trim()
		if (!text) return res.status(400).json({error: 'Text is required'})
		const result = await db.query(
			'INSERT INTO notes (text) VALUES ($1) RETURNING *',
			[text],
		)
		res.status(201).json({note: result.rows[0]})
	} catch (err) {
		res.status(500).json({message: err.message})
	}
})

// TODO (Challenge 2): add a route (e.g. GET /version) and change its response
// while the stack is running to prove the bind mount + node --watch reload.
app.get('/version', (req, res) => {
	res.json({version: '1.0.0'})
})

async function start() {
	// TODO (Challenge 1): create the notes table here with
	// CREATE TABLE IF NOT EXISTS so restarts don't fail.
	await db.query(`CREATE TABLE IF NOT EXISTS notes (
		id SERIAL PRIMARY KEY,
		text TEXT NOT NULL,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	)`)
	await db.query('SELECT 1')
	app.listen(PORT, () => console.log(`API listening on port ${PORT}`))
}

start().catch((err) => {
	console.error('Failed to start:', err.message)
	process.exit(1)
})
