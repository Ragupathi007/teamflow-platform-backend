import { and, desc, eq, ilike, sql } from 'drizzle-orm';

import { db } from '../db/index.js';
import { issues, users } from '../db/schema.js';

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

    if (filters.search) {
        conditions.push(ilike(issues.title, `%${filters.search}%`));
    }

    const limit = Math.min(Math.max(Number(filters.limit) || 50, 1), 100);
    const offset = Math.max(Number(filters.offset) || 0, 0);

    return await db
        .select(baseIssueSelection)
        .from(issues)
        .where(and(...conditions))
        .orderBy(desc(issues.createdAt), desc(issues.issueNumber))
        .limit(limit)
        .offset(offset);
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
