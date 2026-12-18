import { integer, jsonb, pgTable, text } from 'drizzle-orm/pg-core'
import type { Workspace } from '../src/workspace/model'

export const workspaces = pgTable('workspaces', {
  id: text('id').primaryKey(),
  revision: integer('revision').notNull().default(0),
  data: jsonb('data').$type<Workspace>().notNull(),
})
