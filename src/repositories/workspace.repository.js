
import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';

import { db } from '../db/index.js';

import {
    projects,
    workspaces,
    workspaceMembers
} from '../db/schema.js';

// Find workspace by slug
export const findWorkspaceBySlug = async (slug) => {
    const result = await db
        .select()
        .from(workspaces)
        .where(eq(workspaces.slug, slug))
        .limit(1);

    return result[0] || null;
};

// Create workspace and automatically add creator as owner
export const createWorkspace = async (workspaceData, userId) => {
    return await db.transaction(async (tx) => {
        const [workspace] = await tx
            .insert(workspaces)
            .values({
                ...workspaceData,
                createdBy: userId
            })
            .returning();

        await tx
            .insert(workspaceMembers)
            .values({
                workspaceId: workspace.id,
                userId,
                role: 'owner'
            });

        return workspace;
    });
};

// Get all workspaces belonging to a user
export const findWorkspacesByUserId = async (userId, filters = {}) => {
    const safeLimit = Math.min(Math.max(Number(filters.limit) || 50, 1), 100);
    const safeOffset = Math.max(Number(filters.offset) || 0, 0);
    const conditions = [eq(workspaceMembers.userId, userId)];

    if (filters.search) {
        const pattern = `%${filters.search}%`;
        conditions.push(or(ilike(workspaces.name, pattern), ilike(workspaces.slug, pattern)));
    }

    const sortMap = { createdAt: workspaces.createdAt, updatedAt: workspaces.updatedAt };
    const sortColumn = sortMap[filters.sortBy] || workspaces.createdAt;
    const direction = filters.sortOrder === 'asc' ? asc : desc;

    const rows = await db
        .select({
            id: workspaces.id,
            name: workspaces.name,
            slug: workspaces.slug,
            description: workspaces.description,
            createdBy: workspaces.createdBy,
            createdAt: workspaces.createdAt,
            updatedAt: workspaces.updatedAt,
            role: workspaceMembers.role
        })
        .from(workspaceMembers)
        .innerJoin(
            workspaces,
            eq(workspaceMembers.workspaceId, workspaces.id)
        )
        .where(and(...conditions))
        .orderBy(direction(sortColumn), desc(workspaces.createdAt))
        .limit(safeLimit)
        .offset(safeOffset);

    if (!rows.length) return [];

    const workspaceIds = rows.map((w) => w.id);
    const [projectCountRows, memberCountRows] = await Promise.all([
        db
            .select({
                workspaceId: projects.workspaceId,
                projectCount: sql`count(*)::int`
            })
            .from(projects)
            .where(inArray(projects.workspaceId, workspaceIds))
            .groupBy(projects.workspaceId),
        db
            .select({
                workspaceId: workspaceMembers.workspaceId,
                memberCount: sql`count(*)::int`
            })
            .from(workspaceMembers)
            .where(inArray(workspaceMembers.workspaceId, workspaceIds))
            .groupBy(workspaceMembers.workspaceId)
    ]);

    const projectMap = new Map(projectCountRows.map((r) => [r.workspaceId, r.projectCount ?? 0]));
    const memberMap = new Map(memberCountRows.map((r) => [r.workspaceId, r.memberCount ?? 0]));

    return rows.map((w) => ({
        ...w,
        projectCount: projectMap.get(w.id) ?? 0,
        memberCount: memberMap.get(w.id) ?? 0
    }));
};

// Find workspace by ID
export const findWorkspaceById = async (workspaceId) => {
    const result = await db
        .select()
        .from(workspaces)
        .where(eq(workspaces.id, workspaceId))
        .limit(1);

    return result[0] || null;
};

// Find membership for a specific user in a specific workspace
export const findWorkspaceMembership = async (workspaceId, userId) => {
    const result = await db
        .select()
        .from(workspaceMembers)
        .where(
            and(
                eq(workspaceMembers.workspaceId, workspaceId),
                eq(workspaceMembers.userId, userId)
            )
        )
        .limit(1);

    return result[0] || null;
};

// Update workspace
export const updateWorkspace = async (workspaceId, updateData) => {
    const result = await db
        .update(workspaces)
        .set({
            ...updateData,
            updatedAt: new Date()
        })
        .where(eq(workspaces.id, workspaceId))
        .returning();

    return result[0] || null;
};

// Delete workspace
export const deleteWorkspace = async (workspaceId) => {
    const result = await db
        .delete(workspaces)
        .where(eq(workspaces.id, workspaceId))
        .returning({
            id: workspaces.id
        });

    return result[0] || null;
};
