import { pool } from '../config/database.js';

/**
 * Ensures notification and activity_logs schema updates (0009 & 0010) are
 * applied idempotently at startup, including in production environments where
 * `npm start` runs without a separate `drizzle-kit migrate` step.
 */
export const ensureSchema = async () => {
    await pool.query(`
        DO $$ BEGIN
            CREATE TYPE "public"."notification_type" AS ENUM(
                'WORKSPACE_MEMBER_ADDED',
                'WORKSPACE_ROLE_CHANGED',
                'WORKSPACE_MEMBER_REMOVED',
                'PROJECT_MEMBER_ADDED',
                'PROJECT_ROLE_CHANGED',
                'PROJECT_MEMBER_REMOVED',
                'ISSUE_ASSIGNED',
                'ISSUE_REASSIGNED',
                'ISSUE_STATUS_CHANGED',
                'ISSUE_PRIORITY_CHANGED',
                'ISSUE_UPDATED',
                'COMMENT_ADDED',
                'USER_MENTIONED'
            );
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    `);

    // Add enum values outside transaction blocks safely
    await pool.query(`ALTER TYPE "public"."notification_type" ADD VALUE IF NOT EXISTS 'ISSUE_REASSIGNED';`);
    await pool.query(`ALTER TYPE "public"."notification_type" ADD VALUE IF NOT EXISTS 'ISSUE_PRIORITY_CHANGED';`);

    await pool.query(`
        DO $$ BEGIN
            ALTER TABLE "notifications" DROP CONSTRAINT IF EXISTS "notifications_issue_id_issues_id_fk";
            ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "type" "notification_type";
            ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "title" varchar(200);
            ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "entity_type" varchar(30);
            ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "entity_id" uuid;
            ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "read_at" timestamp with time zone;

            UPDATE "notifications" SET "type" = 'ISSUE_UPDATED' WHERE "type" IS NULL;
            UPDATE "notifications" SET "title" = 'Notification' WHERE "title" IS NULL;
            UPDATE "notifications" SET "entity_type" = 'issue' WHERE "entity_type" IS NULL;

            IF EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'issue_id'
            ) THEN
                UPDATE "notifications" SET "entity_id" = "issue_id" WHERE "entity_id" IS NULL AND "issue_id" IS NOT NULL;
                ALTER TABLE "notifications" DROP COLUMN IF EXISTS "issue_id";
            END IF;

            UPDATE "notifications" SET "entity_id" = "user_id" WHERE "entity_id" IS NULL;

            ALTER TABLE "notifications" ALTER COLUMN "type" SET NOT NULL;
            ALTER TABLE "notifications" ALTER COLUMN "title" SET NOT NULL;
            ALTER TABLE "notifications" ALTER COLUMN "entity_type" SET NOT NULL;
            ALTER TABLE "notifications" ALTER COLUMN "entity_id" SET NOT NULL;

            CREATE INDEX IF NOT EXISTS "notifications_user_created_idx" ON "notifications" USING btree ("user_id","created_at");
            CREATE INDEX IF NOT EXISTS "notifications_user_unread_idx" ON "notifications" USING btree ("user_id","is_read","created_at");

            ALTER TABLE "activity_logs" DROP CONSTRAINT IF EXISTS "activity_logs_issue_id_issues_id_fk";
            ALTER TABLE "activity_logs" DROP CONSTRAINT IF EXISTS "activity_logs_user_id_users_id_fk";
            ALTER TABLE "activity_logs" ADD COLUMN IF NOT EXISTS "actor_id" uuid;
            ALTER TABLE "activity_logs" ADD COLUMN IF NOT EXISTS "workspace_id" uuid;
            ALTER TABLE "activity_logs" ADD COLUMN IF NOT EXISTS "project_id" uuid;
            ALTER TABLE "activity_logs" ADD COLUMN IF NOT EXISTS "entity_type" varchar(30);
            ALTER TABLE "activity_logs" ADD COLUMN IF NOT EXISTS "entity_id" uuid;
            ALTER TABLE "activity_logs" ADD COLUMN IF NOT EXISTS "metadata" jsonb DEFAULT '{}'::jsonb;

            IF EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_schema = 'public' AND table_name = 'activity_logs' AND column_name = 'user_id'
            ) THEN
                UPDATE "activity_logs" SET "actor_id" = "user_id" WHERE "actor_id" IS NULL AND "user_id" IS NOT NULL;
                ALTER TABLE "activity_logs" DROP COLUMN IF EXISTS "user_id";
            END IF;

            IF EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_schema = 'public' AND table_name = 'activity_logs' AND column_name = 'issue_id'
            ) THEN
                UPDATE "activity_logs" SET "entity_id" = "issue_id" WHERE "entity_id" IS NULL AND "issue_id" IS NOT NULL;
                ALTER TABLE "activity_logs" DROP COLUMN IF EXISTS "issue_id";
            END IF;

            IF EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_schema = 'public' AND table_name = 'activity_logs' AND column_name = 'details'
            ) THEN
                UPDATE "activity_logs" SET "metadata" = jsonb_build_object('details', "details")
                WHERE "details" IS NOT NULL AND ("metadata" = '{}'::jsonb OR "metadata" IS NULL);
                ALTER TABLE "activity_logs" DROP COLUMN IF EXISTS "details";
            END IF;

            UPDATE "activity_logs" SET "entity_type" = 'issue' WHERE "entity_type" IS NULL;
            UPDATE "activity_logs" SET "entity_id" = "actor_id" WHERE "entity_id" IS NULL AND "actor_id" IS NOT NULL;
            DELETE FROM "activity_logs" WHERE "actor_id" IS NULL OR "entity_id" IS NULL;

            ALTER TABLE "activity_logs" ALTER COLUMN "actor_id" SET NOT NULL;
            ALTER TABLE "activity_logs" ALTER COLUMN "entity_type" SET NOT NULL;
            ALTER TABLE "activity_logs" ALTER COLUMN "entity_id" SET NOT NULL;
            ALTER TABLE "activity_logs" ALTER COLUMN "metadata" SET NOT NULL;

            IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'activity_logs_actor_id_users_id_fk') THEN
                ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_actor_id_users_id_fk"
                    FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
            END IF;

            IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'activity_logs_workspace_id_workspaces_id_fk') THEN
                ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_workspace_id_workspaces_id_fk"
                    FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;
            END IF;

            IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'activity_logs_project_id_projects_id_fk') THEN
                ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_project_id_projects_id_fk"
                    FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;
            END IF;

            CREATE INDEX IF NOT EXISTS "activity_workspace_created_idx" ON "activity_logs" USING btree ("workspace_id","created_at");
            CREATE INDEX IF NOT EXISTS "activity_project_created_idx" ON "activity_logs" USING btree ("project_id","created_at");
        END $$;
    `);
};
