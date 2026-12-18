
import { createFileRoute } from '@tanstack/react-router'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { getDatabase } from '../../db/index.js'
import { workspaces } from '../../db/schema.js'
import { workspaceSchema } from '../workspace/model'
import { createWorkspace } from '../workspace/seed'

const workspaceId = 'nexora'

const revisionSchema = z.object({
  revision: z.number().int().min(0).max(2147483646),
  data: workspaceSchema,
})

const fields = {
  revision: workspaces.revision,
  data: workspaces.data,
}

const json = (value: unknown, status = 200) =>
  Response.json(value, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  })

function logDatabaseError(label: string, error: unknown) {
  const cause = (error as any)?.cause

  console.error(label, {
    message: error instanceof Error ? error.message : String(error),
    cause: cause?.message,
    networkErrors: cause?.errors?.map((e: any) => ({
      code: e.code,
      address: e.address,
      port: e.port,
      syscall: e.syscall,
    })),
  })
}

async function readWorkspace() {
  const db = getDatabase()

  const [existing] = await db
    .select(fields)
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId))

  if (existing) return existing

  const [created] = await db
    .insert(workspaces)
    .values({
      id: workspaceId,
      data: createWorkspace(),
    })
    .onConflictDoNothing()
    .returning(fields)

  if (created) return created

  const [concurrent] = await db
    .select(fields)
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId))

  return concurrent
}

export const Route = createFileRoute('/api/workspace')({
  server: {
    handlers: {
      GET: async () => {
        try {
          const workspace = await readWorkspace()

          if (!workspace) {
            console.error('Workspace error: No workspace returned')
            return json({ error: 'workspace_not_found' }, 404)
          }

          return json(workspace)
        } catch (error) {
          logDatabaseError('Workspace GET database error:', error)
          return json({ error: 'workspace_unavailable' }, 503)
        }
      },

      PUT: async ({ request }) => {
        const site = request.headers.get('sec-fetch-site')

        if (site && site !== 'same-origin' && site !== 'none') {
          return json({ error: 'origin' }, 403)
        }

        if (
          !request.headers
            .get('content-type')
            ?.startsWith('application/json')
        ) {
          return json({ error: 'content_type' }, 415)
        }

        let body: unknown

        try {
          const payload = await request.text()

          if (new TextEncoder().encode(payload).length > 1500000) {
            return json({ error: 'too_large' }, 413)
          }

          body = JSON.parse(payload)
        } catch {
          return json({ error: 'invalid_json' }, 400)
        }

        const input = revisionSchema.safeParse(body)

        if (!input.success) {
          return json({ error: 'invalid_workspace' }, 400)
        }

        const { revision, data } = input.data

        try {
          const db = getDatabase()

          const [saved] = await db
            .update(workspaces)
            .set({
              revision: revision + 1,
              data,
            })
            .where(
              and(
                eq(workspaces.id, workspaceId),
                eq(workspaces.revision, revision),
              ),
            )
            .returning(fields)

          return saved
            ? json(saved)
            : json(
                {
                  error: 'conflict',
                  current: await readWorkspace(),
                },
                409,
              )
        } catch (error) {
          logDatabaseError('Workspace PUT database error:', error)
          return json({ error: 'workspace_unavailable' }, 503)
        }
      },
    },
  },
})
