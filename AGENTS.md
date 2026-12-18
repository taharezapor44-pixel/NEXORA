# NEXORA workspace

- `src/routes/__root.tsx` installs the persistent app shell and share metadata. `src/routes/index.tsx` renders the overview, and `src/routes/$section.tsx` dispatches the nine named workspace sections. TanStack Start generates the route tree.
- `src/workspace/Shell.tsx` owns the workspace snapshot, language, navigation, dialogs, reminders, and timer completion. Changes use the `save` callback from `src/workspace/context.ts`. Use that path for mutations so errors, loading, and revision conflicts are handled consistently.
- `src/workspace/model.ts` defines the shared Zod schema plus date, status, and metric helpers. The five Kanban lanes map to three task statuses. Completing a task sets its completion timestamp; reopening a task clears it.
- `src/routes/api.workspace.ts` is a same-origin TanStack Start server route, not a browser data module. `db/` is server-only and stores a bounded single-workspace snapshot with a revision used for atomic saves. Keep the project private; there is no separate application authentication.
- `src/workspace/theme.css` defines app-shell and dashboard tokens, and `src/workspace/views.css` defines view-specific and responsive styles. Use CSS logical properties for positioning and spacing. Pass Persian and English copy through `tr()` in the same order and do not translate user-entered data.
- Use local date keys for scheduling and ISO timestamps for recorded events. Keep validation in the model and derive metrics from persisted records. Starter records carry an `exampleTitle`; renamed records become user-owned.
- Generate database migrations with Drizzle Kit, never by editing a migration already applied. Unit tests cover the model, while the browser spec mocks `/api/workspace` without mutating a deployed workspace.
