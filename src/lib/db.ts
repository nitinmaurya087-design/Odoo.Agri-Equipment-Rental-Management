import { Pool, type PoolClient, type QueryResultRow } from 'pg'

declare global {
  var __krishifleetPgPool: Pool | undefined
}

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL
  if (!url || url.includes('ep-example')) return false
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'postgres:' || parsed.protocol === 'postgresql:'
  } catch {
    return false
  }
}

export function getPool(): Pool {
  if (!globalThis.__krishifleetPgPool) {
    const dbUrl = process.env.DATABASE_URL || ''
    const isLocal =
      dbUrl.includes('localhost') ||
      dbUrl.includes('127.0.0.1') ||
      dbUrl.includes('sslmode=disable')
    globalThis.__krishifleetPgPool = new Pool({
      connectionString: dbUrl,
      max: 10,
      idleTimeoutMillis: 30000,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    })
  }
  return globalThis.__krishifleetPgPool
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<{ rows: T[]; rowCount: number }> {
  const pool = getPool()
  const res = await pool.query<T>(text, params)
  return { rows: res.rows, rowCount: res.rowCount ?? 0 }
}

export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}
