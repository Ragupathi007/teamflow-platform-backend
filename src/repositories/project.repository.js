import { eq, desc, and } from 'drizzle-orm';

import { db } from '../db/index.js';
import { projects, projectMembers } from '../db/schema.js';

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

// Get all projects in a workspace
export const findProjectsByWorkspaceId = async (workspaceId, { limit = 50, offset = 0 } = {}) => {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
    const safeOffset = Math.max(Number(offset) || 0, 0);

    return await db
        .select()
        .from(projects)
        .where(eq(projects.workspaceId, workspaceId))
        .orderBy(desc(projects.createdAt))
        .limit(safeLimit)
        .offset(safeOffset);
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
