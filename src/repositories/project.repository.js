import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';

import { db } from '../db/index.js';
import {
    issues,
    projects,
    projectMembers,
    workspaceMembers,
    workspaces
} from '../db/schema.js';

const attachProjectStats = async (rows) => {
    if (!rows.length) return [];
    const projectIds = rows.map((r) => r.id);

    const [issueStatsRows, memberCountRows] = await Promise.all([
        db
            .select({
                projectId: issues.projectId,
                totalIssues: sql`count(*)::int`,
                completedIssues: sql`count(*) filter (where ${issues.status} = 'done')::int`
            })
            .from(issues)
            .where(inArray(issues.projectId, projectIds))
            .groupBy(issues.projectId),
        db
            .select({
                projectId: projectMembers.projectId,
                memberCount: sql`count(*)::int`
            })
            .from(projectMembers)
            .where(inArray(projectMembers.projectId, projectIds))
            .groupBy(projectMembers.projectId)
    ]);

    const issueMap = new Map(issueStatsRows.map((r) => [r.projectId, r]));
    const memberMap = new Map(memberCountRows.map((r) => [r.projectId, r.memberCount ?? 0]));

    return rows.map((row) => {
        const stats = issueMap.get(row.id);
        const totalIssues = stats?.totalIssues ?? 0;
        const completedIssues = stats?.completedIssues ?? 0;
        return {
            ...row,
            totalIssues,
            completedIssues,
            memberCount: memberMap.get(row.id) ?? 0
        };
    });
};

// Create a project and add creator as project lead
export const createProject = async (projectData, userId) => {
    return await db.transaction(async (tx) => {
        const [project] = await tx
            .insert(projects)
            .values({
                ...projectData,
                createdBy: userId
            })
            .returning();

        await tx
            .insert(projectMembers)
            .values({
                projectId: project.id,
                userId,
                role: 'lead'
            });

        return project;
    });
};

// Get all projects across workspaces for a user
export const findProjectsByUserId = async (userId, filters = {}) => {
    const safeLimit = Math.min(Math.max(Number(filters.limit) || 50, 1), 100);
    const safeOffset = Math.max(Number(filters.offset) || 0, 0);
    const conditions = [eq(workspaceMembers.userId, userId)];

    if (filters.workspaceId) {
        conditions.push(eq(projects.workspaceId, filters.workspaceId));
    }

    if (filters.search) {
        const pattern = `%${filters.search}%`;
        conditions.push(or(ilike(projects.name, pattern), ilike(projects.key, pattern)));
    }

    const sortMap = { createdAt: projects.createdAt, updatedAt: projects.updatedAt };
    const sortColumn = sortMap[filters.sortBy] || projects.createdAt;
    const direction = filters.sortOrder === 'asc' ? asc : desc;

    const rows = await db
        .select({
            id: projects.id,
            workspaceId: projects.workspaceId,
            workspaceName: workspaces.name,
            workspaceSlug: workspaces.slug,
            workspaceRole: workspaceMembers.role,
            name: projects.name,
            key: projects.key,
            description: projects.description,
            createdBy: projects.createdBy,
            createdAt: projects.createdAt,
            updatedAt: projects.updatedAt
        })
        .from(projects)
        .innerJoin(workspaces, eq(projects.workspaceId, workspaces.id))
        .innerJoin(
            workspaceMembers,
            and(
                eq(workspaceMembers.workspaceId, workspaces.id),
                eq(workspaceMembers.userId, userId)
            )
        )
        .where(and(...conditions))
        .orderBy(direction(sortColumn), desc(projects.createdAt))
        .limit(safeLimit)
        .offset(safeOffset);

    return await attachProjectStats(rows);
};

// Get all projects in a workspace
export const findProjectsByWorkspaceId = async (workspaceId, filters = {}) => {
    const safeLimit = Math.min(Math.max(Number(filters.limit) || 50, 1), 100);
    const safeOffset = Math.max(Number(filters.offset) || 0, 0);
    const conditions = [eq(projects.workspaceId, workspaceId)];

    if (filters.search) {
        const pattern = `%${filters.search}%`;
        conditions.push(or(ilike(projects.name, pattern), ilike(projects.key, pattern)));
    }

    const sortMap = { createdAt: projects.createdAt, updatedAt: projects.updatedAt };
    const sortColumn = sortMap[filters.sortBy] || projects.createdAt;
    const direction = filters.sortOrder === 'asc' ? asc : desc;

    const rows = await db
        .select()
        .from(projects)
        .where(and(...conditions))
        .orderBy(direction(sortColumn), desc(projects.createdAt))
        .limit(safeLimit)
        .offset(safeOffset);

    return await attachProjectStats(rows);
};

// Find project by ID
export const findProjectById = async (projectId) => {
    const result = await db
        .select()
        .from(projects)
        .where(eq(projects.id, projectId))
        .limit(1);

    return result[0] || null;
};

// Find project by ID within a workspace
export const findProjectByIdAndWorkspaceId = async (projectId, workspaceId) => {
    const result = await db
        .select()
        .from(projects)
        .where(
            and(
                eq(projects.id, projectId),
                eq(projects.workspaceId, workspaceId)
            )
        )
        .limit(1);

    return result[0] || null;
};

// Update project
export const updateProject = async (projectId, updateData) => {
    const result = await db
        .update(projects)
        .set({
            ...updateData,
            updatedAt: new Date()
        })
        .where(eq(projects.id, projectId))
        .returning();

    return result[0] || null;
};

// Delete project (related rows are removed by database cascades)
export const deleteProject = async (projectId) => {
    const result = await db
        .delete(projects)
        .where(eq(projects.id, projectId))
        .returning({
            id: projects.id
        });

    return result[0] || null;
};
