import { createFileRoute } from '@tanstack/react-router'
import postgres from 'postgres'

export const Route = createFileRoute('/api/db-check')({
  server: {
    handlers: {
      GET: async () => {
        const connectionString = process.env.DATABASE_URL?.trim()

        if (!connectionString) {
          return Response.json(
            { success: false, error: 'DATABASE_URL missing' },
            { status: 500 },
          )
        }

        const sql = postgres(connectionString, {
          max: 1,
          connect_timeout: 10,
          ssl: 'require',
        })

        try {
          const result = await sql`SELECT 1 AS connected`

          return Response.json({
            success: true,
            connected: result[0].connected,
          })
        } catch (error) {
          console.error('Direct database test failed:', error)

          return Response.json(
            { success: false, error: 'Database connection failed' },
            { status: 503 },
          )
        } finally {
          await sql.end()
        }
      },
    },
  },
})
