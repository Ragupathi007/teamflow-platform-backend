import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from '../db/index.js';
import { activityLogs, projects, users, workspaceMembers, workspaces } from '../db/schema.js';

export const createActivityLog = async (data, executor = db) => {
    const [row] = await executor
        .insert(activityLogs)
        .values({
            actorId: data.actorId,
            workspaceId: data.workspaceId ?? null,
            projectId: data.projectId ?? null,
            entityType: data.entityType,
            entityId: data.entityId,
            action: data.action,
            metadata: data.metadata ?? {}
        })
        .returning();
    return row || null;
};

export const findActivityLogsForUser = async (userId, filters = {}) => {
    const safeLimit = Math.min(Math.max(Number(filters.limit) || 30, 1), 100);
    const safeOffset = Math.max(Number(filters.offset) || 0, 0);

    const memberships = await db
        .select({ workspaceId: workspaceMembers.workspaceId })
        .from(workspaceMembers)
        .where(eq(workspaceMembers.userId, userId));

    const userWorkspaceIds = memberships.map((m) => m.workspaceId);
    if (!userWorkspaceIds.length) return [];

    const conditions = [inArray(activityLogs.workspaceId, userWorkspaceIds)];

    if (filters.workspaceId) {
        if (!userWorkspaceIds.includes(filters.workspaceId)) {
            return [];
        }
        conditions.push(eq(activityLogs.workspaceId, filters.workspaceId));
    }

    if (filters.projectId) {
        conditions.push(eq(activityLogs.projectId, filters.projectId));
    }

    if (filters.entityType) {
        conditions.push(eq(activityLogs.entityType, filters.entityType));
    }

    return await db
        .select({
            id: activityLogs.id,
            actorId: activityLogs.actorId,
            actorName: users.name,
            actorEmail: users.email,
            workspaceId: activityLogs.workspaceId,
            workspaceName: workspaces.name,
            projectId: activityLogs.projectId,
            projectName: projects.name,
            projectKey: projects.key,
            entityType: activityLogs.entityType,
            entityId: activityLogs.entityId,
            action: activityLogs.action,
            metadata: activityLogs.metadata,
            createdAt: activityLogs.createdAt
        })
        .from(activityLogs)
        .innerJoin(users, eq(activityLogs.actorId, users.id))
        .leftJoin(workspaces, eq(activityLogs.workspaceId, workspaces.id))
        .leftJoin(projects, eq(activityLogs.projectId, projects.id))
        .where(and(...conditions))
        .orderBy(desc(activityLogs.createdAt))
        .limit(safeLimit)
        .offset(safeOffset);
};
