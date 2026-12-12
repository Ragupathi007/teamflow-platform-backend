import { and, asc, desc, eq, ilike, or } from 'drizzle-orm';

import { db } from '../db/index.js';
import { projectMembers, users } from '../db/schema.js';

// Find user by email
export const findUserByEmail = async (email) => {
    const result = await db
        .select({
            id: users.id,
            name: users.name,
            email: users.email
        })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

    return result[0] || null;
};

// Find project membership by project + user
export const findProjectMembershipByUser = async (projectId, userId) => {
    const result = await db
        .select()
        .from(projectMembers)
        .where(
            and(
                eq(projectMembers.projectId, projectId),
                eq(projectMembers.userId, userId)
            )
        )
        .limit(1);

    return result[0] || null;
};

// Add project member
export const addProjectMember = async (memberData) => {
    const result = await db
        .insert(projectMembers)
        .values(memberData)
        .returning();

    return result[0];
};

// Get all project members
export const findProjectMembers = async (projectId, filters = {}) => {
    const safeLimit = Math.min(Math.max(Number(filters.limit) || 50, 1), 100);
    const safeOffset = Math.max(Number(filters.offset) || 0, 0);
    const conditions = [eq(projectMembers.projectId, projectId)];

    if (filters.role) {
        conditions.push(eq(projectMembers.role, filters.role));
    }
    if (filters.search) {
        const pattern = `%${filters.search}%`;
        conditions.push(or(ilike(users.name, pattern), ilike(users.email, pattern)));
    }

    const direction = filters.sortOrder === 'asc' ? asc : desc;

    return await db
        .select({
            id: projectMembers.id,
            projectId: projectMembers.projectId,
            userId: users.id,
            name: users.name,
            email: users.email,
            role: projectMembers.role,
            joinedAt: projectMembers.joinedAt
        })
        .from(projectMembers)
        .innerJoin(users, eq(projectMembers.userId, users.id))
        .where(and(...conditions))
        .orderBy(direction(projectMembers.joinedAt))
        .limit(safeLimit)
        .offset(safeOffset);
};

// Get one project member by membership ID
export const findProjectMemberById = async (projectId, memberId) => {
    const result = await db
        .select({
            id: projectMembers.id,
            projectId: projectMembers.projectId,
            userId: users.id,
            name: users.name,
            email: users.email,
            role: projectMembers.role,
            joinedAt: projectMembers.joinedAt
        })
        .from(projectMembers)
        .innerJoin(users, eq(projectMembers.userId, users.id))
        .where(
            and(
                eq(projectMembers.projectId, projectId),
                eq(projectMembers.id, memberId)
            )
        )
        .limit(1);

    return result[0] || null;
};

// Find current lead membership row
export const findProjectLead = async (projectId) => {
    const result = await db
        .select()
        .from(projectMembers)
        .where(
            and(
                eq(projectMembers.projectId, projectId),
                eq(projectMembers.role, 'lead')
            )
        )
        .limit(1);

    return result[0] || null;
};

// Update project member role
export const updateProjectMemberRole = async (projectId, memberId, role) => {
    const result = await db
        .update(projectMembers)
        .set({ role })
        .where(
            and(
                eq(projectMembers.projectId, projectId),
                eq(projectMembers.id, memberId)
            )
        )
        .returning();

    return result[0] || null;
};

// Transfer lead role transactionally
export const transferProjectLead = async (projectId, newLeadMemberId, previousLeadMemberId) => {
    return await db.transaction(async (tx) => {
        if (previousLeadMemberId) {
            await tx
                .update(projectMembers)
                .set({ role: 'member' })
                .where(
                    and(
                        eq(projectMembers.projectId, projectId),
                        eq(projectMembers.id, previousLeadMemberId)
                    )
                );
        }

        const [updated] = await tx
            .update(projectMembers)
            .set({ role: 'lead' })
            .where(
                and(
                    eq(projectMembers.projectId, projectId),
                    eq(projectMembers.id, newLeadMemberId)
                )
            )
            .returning();

        return updated || null;
    });
};

// Remove project member
export const removeProjectMember = async (projectId, memberId) => {
    const result = await db
        .delete(projectMembers)
        .where(
            and(
                eq(projectMembers.projectId, projectId),
                eq(projectMembers.id, memberId)
            )
        )
        .returning({ id: projectMembers.id });

    return result[0] || null;
};

// Add lead by transferring existing lead in one transaction (used when adding by email)
export const addProjectLeadMemberTransactional = async (projectId, userId, previousLeadMemberId) => {
    return await db.transaction(async (tx) => {
        if (previousLeadMemberId) {
            await tx
                .update(projectMembers)
                .set({ role: 'member' })
                .where(
                    and(
                        eq(projectMembers.projectId, projectId),
                        eq(projectMembers.id, previousLeadMemberId)
                    )
                );
        }

        const [created] = await tx
            .insert(projectMembers)
            .values({
                projectId,
                userId,
                role: 'lead'
            })
            .returning();

        return created;
    });
};
