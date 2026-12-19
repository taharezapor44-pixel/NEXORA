import { createFileRoute } from '@tanstack/react-router'
import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'
import { sql } from 'drizzle-orm'

export const Route = createFileRoute('/api/db-check')({
  server: {
    handlers: {
      GET: async () => {
        const connectionString = process.env.DATABASE_URL?.trim()

        if (!connectionString) {
          return Response.json({ success: false, error: 'DATABASE_URL missing' }, { status: 500 })
        }

        const client = postgres(connectionString, {
          max: 1,
          connect_timeout: 10,
          ssl: 'require',
        })

        const db = drizzle({ client })

        try {
          const result = await db.execute(sql`SELECT 1 AS connected`)

          return Response.json({
            success: true,
            result: result,
          })
        } catch (error) {
          console.error('Drizzle test failed:', error)

          return Response.json({
            success: false,
            error: error instanceof Error ? error.message : String(error),
          }, { status: 503 })
        } finally {
          await client.end()
        }
      },
    },
  },
})

