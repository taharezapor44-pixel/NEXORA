
import postgres from 'postgres'

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error('DATABASE_URL تنظیم نشده است.')
}

const sql = postgres(connectionString, {
  max: 1,
  connect_timeout: 20,
  ssl: 'require',
})

try {
  await sql`
    CREATE TABLE IF NOT EXISTS workspaces (
      id text PRIMARY KEY,
      revision integer NOT NULL DEFAULT 0,
      data jsonb NOT NULL
    )
  `

  console.log('Database table created successfully!')
} catch (error) {
  console.error('Database error:', error.message)
  process.exitCode = 1
} finally {
  await sql.end()
}
