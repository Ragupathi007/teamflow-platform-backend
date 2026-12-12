import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';

import { db } from '../db/index.js';
import { issues, projects, users, workspaceMembers, workspaces } from '../db/schema.js';

const baseIssueSelection = {
    id: issues.id,
    projectId: issues.projectId,
    issueNumber: issues.issueNumber,
    title: issues.title,
    description: issues.description,
    type: issues.type,
    status: issues.status,
    priority: issues.priority,
    reporterId: issues.reporterId,
    assigneeId: issues.assigneeId,
    createdAt: issues.createdAt,
    updatedAt: issues.updatedAt
};

export const createIssue = async (issueData) => {
    return await db.transaction(async (tx) => {
        // Lock project row to serialize issue number allocation for this project.
        await tx.execute(sql`select id from projects where id = ${issueData.projectId} for update`);

        const [lastIssue] = await tx
            .select({ issueNumber: issues.issueNumber })
            .from(issues)
            .where(eq(issues.projectId, issueData.projectId))
            .orderBy(desc(issues.issueNumber))
            .limit(1);

        const issueNumber = (lastIssue?.issueNumber || 0) + 1;

        const [created] = await tx
            .insert(issues)
            .values({
                ...issueData,
                issueNumber
            })
            .returning(baseIssueSelection);

        return created;
    });
};

export const findIssuesByProjectId = async (projectId, filters = {}) => {
    const conditions = [eq(issues.projectId, projectId)];

    if (filters.status) {
        conditions.push(eq(issues.status, filters.status));
    }

    if (filters.type) {
        conditions.push(eq(issues.type, filters.type));
    }

    if (filters.priority) {
        conditions.push(eq(issues.priority, filters.priority));
    }

    if (filters.assigneeId) {
        conditions.push(eq(issues.assigneeId, filters.assigneeId));
    }

    if (filters.reporterId) {
        conditions.push(eq(issues.reporterId, filters.reporterId));
    }

    if (filters.search) {
        const pattern = `%${filters.search}%`;
        conditions.push(or(ilike(issues.title, pattern), ilike(issues.description, pattern)));
    }

    const limit = Math.min(Math.max(Number(filters.limit) || 50, 1), 100);
    const offset = Math.max(Number(filters.offset) || 0, 0);

    const sortMap = {
        createdAt: issues.createdAt,
        updatedAt: issues.updatedAt,
        priority: issues.priority
    };
    const sortColumn = sortMap[filters.sortBy] || issues.createdAt;
    const direction = filters.sortOrder === 'asc' ? asc : desc;
    const orderBy = [direction(sortColumn)];
    if (filters.sortBy !== 'createdAt') {
        orderBy.push(desc(issues.createdAt));
    }
    orderBy.push(desc(issues.issueNumber));

    return await db
        .select(baseIssueSelection)
        .from(issues)
        .where(and(...conditions))
        .orderBy(...orderBy)
        .limit(limit)
        .offset(offset);
};

export const findIssuesByUserId = async (userId, filters = {}) => {
    const conditions = [eq(workspaceMembers.userId, userId)];

    if (filters.workspaceId) {
        conditions.push(eq(projects.workspaceId, filters.workspaceId));
    }
    if (filters.projectId) {
        conditions.push(eq(issues.projectId, filters.projectId));
    }
    if (filters.status) {
        conditions.push(eq(issues.status, filters.status));
    }
    if (filters.type) {
        conditions.push(eq(issues.type, filters.type));
    }
    if (filters.priority) {
        conditions.push(eq(issues.priority, filters.priority));
    }
    if (filters.assigneeId) {
        conditions.push(eq(issues.assigneeId, filters.assigneeId));
    }
    if (filters.reporterId) {
        conditions.push(eq(issues.reporterId, filters.reporterId));
    }
    if (filters.search) {
        const pattern = `%${filters.search}%`;
        conditions.push(or(ilike(issues.title, pattern), ilike(issues.description, pattern)));
    }

    const limit = Math.min(Math.max(Number(filters.limit) || 50, 1), 100);
    const offset = Math.max(Number(filters.offset) || 0, 0);

    const sortMap = {
        createdAt: issues.createdAt,
        updatedAt: issues.updatedAt,
        priority: issues.priority
    };
    const sortColumn = sortMap[filters.sortBy] || issues.createdAt;
    const direction = filters.sortOrder === 'asc' ? asc : desc;
    const orderBy = [direction(sortColumn)];
    if (filters.sortBy !== 'createdAt') {
        orderBy.push(desc(issues.createdAt));
    }
    orderBy.push(desc(issues.issueNumber));

    const rows = await db
        .select({
            ...baseIssueSelection,
            projectKey: projects.key,
            projectName: projects.name,
            workspaceId: projects.workspaceId,
            workspaceName: workspaces.name,
            workspaceRole: workspaceMembers.role
        })
        .from(issues)
        .innerJoin(projects, eq(issues.projectId, projects.id))
        .innerJoin(workspaces, eq(projects.workspaceId, workspaces.id))
        .innerJoin(
            workspaceMembers,
            and(
                eq(workspaceMembers.workspaceId, workspaces.id),
                eq(workspaceMembers.userId, userId)
            )
        )
        .where(and(...conditions))
        .orderBy(...orderBy)
        .limit(limit)
        .offset(offset);

    if (!rows.length) return [];

    const userIds = Array.from(
        new Set(
            rows.flatMap((r) => [r.reporterId, r.assigneeId].filter(Boolean))
        )
    );
    const userRows = userIds.length
        ? await db
            .select({ id: users.id, name: users.name })
            .from(users)
            .where(inArray(users.id, userIds))
        : [];
    const userMap = new Map(userRows.map((u) => [u.id, u.name]));

    return rows.map((row) => ({
        ...row,
        assigneeName: row.assigneeId ? userMap.get(row.assigneeId) ?? null : null,
        reporterName: userMap.get(row.reporterId) ?? null
    }));
};

export const findIssueById = async (issueId) => {
    const result = await db
        .select(baseIssueSelection)
        .from(issues)
        .where(eq(issues.id, issueId))
        .limit(1);

    return result[0] || null;
};

export const updateIssue = async (issueId, updateData) => {
    const result = await db
        .update(issues)
        .set({
            ...updateData,
            updatedAt: new Date()
        })
        .where(eq(issues.id, issueId))
        .returning(baseIssueSelection);

    return result[0] || null;
};

export const deleteIssue = async (issueId) => {
    const result = await db
        .delete(issues)
        .where(eq(issues.id, issueId))
        .returning({ id: issues.id });

    return result[0] || null;
};
