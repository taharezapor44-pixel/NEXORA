CREATE TABLE "workspaces" (
	"id" text PRIMARY KEY,
	"revision" integer DEFAULT 0 NOT NULL,
	"data" jsonb NOT NULL
);
