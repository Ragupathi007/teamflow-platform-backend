ALTER TYPE "public"."notification_type" ADD VALUE IF NOT EXISTS 'ISSUE_REASSIGNED';
--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE IF NOT EXISTS 'ISSUE_PRIORITY_CHANGED';
