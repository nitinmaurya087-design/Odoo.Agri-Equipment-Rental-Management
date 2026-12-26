import fs from 'node:fs'
import path from 'node:path'
import { Client } from 'pg'

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local')
  if (!fs.existsSync(envPath)) return
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const idx = trimmed.indexOf('=')
    if (idx === -1) continue
    const key = trimmed.slice(0, idx).trim()
    const val = trimmed.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '')
    if (!process.env[key]) process.env[key] = val
  }
}

loadEnvLocal()

const dbUrl = process.env.DATABASE_URL
if (!dbUrl) {
  console.error('DATABASE_URL is not set. Run `npm run local:setup` or create .env.local first.')
  process.exit(1)
}

const parsed = new URL(dbUrl)
if (!['localhost', '127.0.0.1'].includes(parsed.hostname)) {
  console.error(`Refusing to run local migration against non-local host: ${parsed.hostname}`)
  process.exit(1)
}

const migrationsDir = path.resolve(process.cwd(), 'db/migrations')
const files = fs
  .readdirSync(migrationsDir)
  .filter((f) => f.endsWith('.sql'))
  .sort()

const client = new Client({ connectionString: dbUrl })
await client.connect()

try {
  await client.query(`
    CREATE TABLE IF NOT EXISTS _local_migrations (
      filename TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `)

  for (const file of files) {
    const done = await client.query('SELECT 1 FROM _local_migrations WHERE filename = $1', [file])
    if (done.rowCount && done.rowCount > 0) {
      console.log(`SKIP (already applied): ${file}`)
      continue
    }
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8')
    console.log(`APPLY: ${file}`)
    await client.query('BEGIN')
    try {
      await client.query(sql)
      await client.query('INSERT INTO _local_migrations (filename) VALUES ($1)', [file])
      await client.query('COMMIT')
      console.log(`OK: ${file}`)
    } catch (err) {
      await client.query('ROLLBACK')
      throw new Error(`Migration ${file} failed: ${err.message}`)
    }
  }

  const countRes = await client.query(
    `SELECT COUNT(*)::int AS table_count FROM information_schema.tables WHERE table_schema = 'public'`
  )
  console.log(`DONE: ${countRes.rows[0].table_count} public tables verified on ${parsed.hostname}/${parsed.pathname.slice(1)}`)
} finally {
  await client.end()
}
