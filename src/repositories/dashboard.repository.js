import { desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import {
    activityLogs,
    issues,
    notifications,
    projects,
    users,
    workspaceMembers,
    workspaces
} from '../db/schema.js';

export const getDashboardSummaryData = async (userId) => {
    const userWorkspaces = await db
        .select({
            id: workspaces.id,
            name: workspaces.name,
            slug: workspaces.slug,
            role: workspaceMembers.role,
            updatedAt: workspaces.updatedAt
        })
        .from(workspaceMembers)
        .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
        .where(eq(workspaceMembers.userId, userId));

    const workspaceIds = userWorkspaces.map((w) => w.id);

    const userNotifications = await db
        .select({
            id: notifications.id,
            type: notifications.type,
            title: notifications.title,
            message: notifications.message,
            entityType: notifications.entityType,
            entityId: notifications.entityId,
            isRead: notifications.isRead,
            createdAt: notifications.createdAt,
            readAt: notifications.readAt
        })
        .from(notifications)
        .where(eq(notifications.userId, userId))
        .orderBy(desc(notifications.createdAt))
        .limit(5);

    const [unreadRow] = await db
        .select({ count: sql`count(*)::int` })
        .from(notifications)
        .where(sql`${notifications.userId} = ${userId} AND ${notifications.isRead} = false`);

    const unreadNotificationCount = unreadRow?.count ?? 0;

    if (workspaceIds.length === 0) {
        return {
            counts: {
                totalWorkspaces: 0,
                totalProjects: 0,
                totalIssues: 0,
                openIssues: 0,
                inProgressIssues: 0,
                completedIssues: 0
            },
            statusDistribution: [
                { status: 'backlog', count: 0 },
                { status: 'todo', count: 0 },
                { status: 'in_progress', count: 0 },
                { status: 'in_review', count: 0 },
                { status: 'done', count: 0 }
            ],
            priorityDistribution: [
                { priority: 'lowest', count: 0 },
                { priority: 'low', count: 0 },
                { priority: 'medium', count: 0 },
                { priority: 'high', count: 0 },
                { priority: 'highest', count: 0 }
            ],
            projectProgress: [],
            recentIssues: [],
            recentActivities: [],
            recentNotifications: userNotifications,
            unreadNotificationCount
        };
    }

    const userProjects = await db
        .select({
            id: projects.id,
            workspaceId: projects.workspaceId,
            workspaceName: workspaces.name,
            name: projects.name,
            key: projects.key,
            updatedAt: projects.updatedAt
        })
        .from(projects)
        .innerJoin(workspaces, eq(projects.workspaceId, workspaces.id))
        .where(inArray(projects.workspaceId, workspaceIds))
        .orderBy(desc(projects.updatedAt));

    const projectIds = userProjects.map((p) => p.id);

    const statusCountsMap = {
        backlog: 0,
        todo: 0,
        in_progress: 0,
        in_review: 0,
        done: 0
    };
    const priorityCountsMap = {
        lowest: 0,
        low: 0,
        medium: 0,
        high: 0,
        highest: 0
    };
    const perProjectStats = new Map();
    let totalIssues = 0;
    let recentIssues = [];

    if (projectIds.length > 0) {
        const statusRows = await db
            .select({
                projectId: issues.projectId,
                status: issues.status,
                count: sql`count(*)::int`
            })
            .from(issues)
            .where(inArray(issues.projectId, projectIds))
            .groupBy(issues.projectId, issues.status);

        for (const row of statusRows) {
            const count = row.count ?? 0;
            totalIssues += count;
            if (Object.prototype.hasOwnProperty.call(statusCountsMap, row.status)) {
                statusCountsMap[row.status] += count;
            }
            const current = perProjectStats.get(row.projectId) ?? {
                totalIssues: 0,
                completedIssues: 0,
                inProgressIssues: 0,
                openIssues: 0
            };
            current.totalIssues += count;
            if (row.status === 'done') {
                current.completedIssues += count;
            } else if (row.status === 'in_progress' || row.status === 'in_review') {
                current.inProgressIssues += count;
            } else {
                current.openIssues += count;
            }
            perProjectStats.set(row.projectId, current);
        }

        const priorityRows = await db
            .select({
                priority: issues.priority,
                count: sql`count(*)::int`
            })
            .from(issues)
            .where(inArray(issues.projectId, projectIds))
            .groupBy(issues.priority);

        for (const row of priorityRows) {
            if (Object.prototype.hasOwnProperty.call(priorityCountsMap, row.priority)) {
                priorityCountsMap[row.priority] = row.count ?? 0;
            }
        }

        recentIssues = await db
            .select({
                id: issues.id,
                projectId: issues.projectId,
                workspaceId: projects.workspaceId,
                projectKey: projects.key,
                projectName: projects.name,
                issueNumber: issues.issueNumber,
                title: issues.title,
                status: issues.status,
                priority: issues.priority,
                type: issues.type,
                assigneeId: issues.assigneeId,
                assigneeName: users.name,
                updatedAt: issues.updatedAt
            })
            .from(issues)
            .innerJoin(projects, eq(issues.projectId, projects.id))
            .leftJoin(users, eq(issues.assigneeId, users.id))
            .where(inArray(issues.projectId, projectIds))
            .orderBy(desc(issues.updatedAt))
            .limit(8);
    }

    const projectProgress = userProjects.slice(0, 6).map((p) => {
        const stats = perProjectStats.get(p.id) ?? {
            totalIssues: 0,
            completedIssues: 0,
            inProgressIssues: 0,
            openIssues: 0
        };
        const progressPercent =
            stats.totalIssues > 0
                ? Math.round((stats.completedIssues / stats.totalIssues) * 100)
                : 0;
        return {
            ...p,
            ...stats,
            progressPercent
        };
    });

    const recentActivities = await db
        .select({
            id: activityLogs.id,
            actorId: activityLogs.actorId,
            actorName: users.name,
            workspaceId: activityLogs.workspaceId,
            workspaceName: workspaces.name,
            projectId: activityLogs.projectId,
            projectName: projects.name,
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
        .where(inArray(activityLogs.workspaceId, workspaceIds))
        .orderBy(desc(activityLogs.createdAt))
        .limit(8);

    return {
        counts: {
            totalWorkspaces: userWorkspaces.length,
            totalProjects: userProjects.length,
            totalIssues,
            openIssues: statusCountsMap.backlog + statusCountsMap.todo,
            inProgressIssues: statusCountsMap.in_progress + statusCountsMap.in_review,
            completedIssues: statusCountsMap.done
        },
        statusDistribution: Object.entries(statusCountsMap).map(([status, count]) => ({
            status,
            count
        })),
        priorityDistribution: Object.entries(priorityCountsMap).map(([priority, count]) => ({
            priority,
            count
        })),
        projectProgress,
        recentIssues,
        recentActivities,
        recentNotifications: userNotifications,
        unreadNotificationCount
    };
};
