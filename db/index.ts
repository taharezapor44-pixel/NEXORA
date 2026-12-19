
import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'
import * as schema from './schema.js'

const connectionString = process.env.DATABASE_URL?.trim()

if (!connectionString) {
  throw new Error('DATABASE_URL is not configured')
}

let databaseHost = 'unknown'
let databasePort = 'unknown'
let databaseName = 'unknown'

try {
  const parsedUrl = new URL(connectionString)

  databaseHost = parsedUrl.hostname
  databasePort = parsedUrl.port || '5432'
  databaseName = parsedUrl.pathname.replace(/^\//, '')
} catch {
  throw new Error('DATABASE_URL is not a valid PostgreSQL URL')
}

console.log('Database connection configuration:', {
  host: databaseHost,
  port: databasePort,
  database: databaseName,
  ssl: 'require',
})

const client = postgres(connectionString, {
  max: 5,
  idle_timeout: 20,
  connect_timeout: 10,
  ssl: 'require',
})

export const getDatabase = () => drizzle({ client, schema })

