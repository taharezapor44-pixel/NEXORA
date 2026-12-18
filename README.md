# NEXORA — Intelligent Task OS

NEXORA is a private productivity workspace for tasks, projects, weekly planning, notes, and focused work. Persian (RTL) is the default. Switch to English (LTR) in the top bar or settings. The calendar uses the Persian calendar in Persian and the Gregorian calendar in English.

## Run locally

Use Node.js 24, pnpm, and a linked Netlify project with Netlify Database.

```sh
pnpm install
netlify dev --port 8889
```

Open `http://localhost:8889`. The UI uses React and TanStack Start; the workspace API runs in a Netlify Function through the TanStack Start adapter. Drizzle ORM connects the API to Netlify Database. Lucide icons, self-hosted Vazirmatn and Manrope, and CSS layouts make up the interface.

Netlify applies the migration in `netlify/database/migrations/`. The first workspace request adds editable example tasks and projects. Use **Settings → Workspace data** to remove the examples or export your workspace. Completion and productivity metrics are calculated from the stored tasks; focus metrics use completed timer sessions.

The workspace is shared by everyone who can access the private Netlify project. There are no separate in-app accounts. Keep the project private unless you add application authentication and data isolation. Task reminders are shown inside the app while it is open; they are not push notifications or emails. Dates and times use the browser’s local time zone. An expired focus timer is recorded when the workspace is next open.

## Checks and database changes

- `pnpm test` runs the workspace model tests.
- `pnpm build` and `pnpm test:browser` run the browser regression with a mocked workspace API, without writing to the database.
- After updating `db/schema.ts`, generate a migration with `pnpm exec drizzle-kit generate --name <action_name>` and include the generated directory.
