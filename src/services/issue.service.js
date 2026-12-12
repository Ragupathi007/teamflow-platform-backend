import { findProjectMembershipByUser } from '../repositories/projectMember.repository.js';
import {
    createIssue,
    deleteIssue,
    findIssueById,
    findIssuesByProjectId,
    findIssuesByUserId,
    updateIssue
} from '../repositories/issue.repository.js';
import { AppError } from '../utils/AppError.js';
import { requireProjectAccess } from '../utils/authorization.js';
import { dispatchNotifications, recordActivity } from './event.service.js';

const canManageIssue = (workspaceMembership, projectMembership) => {
    if (['owner', 'admin'].includes(workspaceMembership.role)) {
        return true;
    }

    return ['lead', 'admin', 'member'].includes(projectMembership?.role);
};

const canDeleteIssue = (workspaceMembership, projectMembership) => {
    if (['owner', 'admin'].includes(workspaceMembership.role)) {
        return true;
    }

    return ['lead', 'admin'].includes(projectMembership?.role);
};

const getProjectAccessContext = async (projectId, requesterId) => {
    const { project, workspaceMembership } = await requireProjectAccess(projectId, requesterId, {
        forbiddenMessage: 'You do not have access to this workspace'
    });

    const projectMembership = await findProjectMembershipByUser(projectId, requesterId);

    return { project, workspaceMembership, projectMembership };
};

const getIssueAccessContext = async (issueId, requesterId) => {
    const issue = await findIssueById(issueId);

    if (!issue) {
        throw new AppError('Issue not found', 404);
    }

    const access = await getProjectAccessContext(issue.projectId, requesterId);

    return { issue, ...access };
};

const ensureAssigneeIsProjectMember = async (projectId, assigneeId) => {
    const assigneeMembership = await findProjectMembershipByUser(projectId, assigneeId);

    if (!assigneeMembership) {
        throw new AppError('Assignee must be a member of this project', 400);
    }
};

export const createIssueService = async (projectId, requesterId, issueData) => {
    const { project, workspaceMembership, projectMembership } = await getProjectAccessContext(projectId, requesterId);

    if (!canManageIssue(workspaceMembership, projectMembership)) {
        throw new AppError('You do not have permission to create issues in this project', 403);
    }

    if (issueData.assigneeId) {
        await ensureAssigneeIsProjectMember(projectId, issueData.assigneeId);
    }

    try {
        const created = await createIssue({
            projectId,
            title: issueData.title,
            description: issueData.description,
            type: issueData.type,
            status: issueData.status,
            priority: issueData.priority,
            assigneeId: issueData.assigneeId ?? null,
            reporterId: requesterId
        });

        const issueKey = `${project.key}-${created.issueNumber}`;
        const tasks = [
            recordActivity({
                actorId: requesterId,
                workspaceId: project.workspaceId,
                projectId: project.id,
                entityType: 'issue',
                entityId: created.id,
                action: 'ISSUE_CREATED',
                metadata: { issueKey, title: created.title, status: created.status }
            })
        ];

        if (created.assigneeId) {
            tasks.push(
                dispatchNotifications(requesterId, [
                    {
                        userId: created.assigneeId,
                        type: 'ISSUE_ASSIGNED',
                        title: `Assigned ${issueKey}`,
                        message: `You were assigned to ${issueKey}: "${created.title}".`,
                        entityType: 'issue',
                        entityId: created.id
                    }
                ])
            );
        }

        await Promise.all(tasks);
        return created;
    } catch (error) {
        if (error.code === '23505') {
            throw new AppError('Issue number conflict. Please retry.', 409);
        }

        throw error;
    }
};

export const getProjectIssuesService = async (projectId, requesterId, filters) => {
    await getProjectAccessContext(projectId, requesterId);

    return await findIssuesByProjectId(projectId, filters);
};

export const getAllIssuesService = async (requesterId, filters) => {
    return await findIssuesByUserId(requesterId, filters);
};

export const getIssueByIdService = async (issueId, requesterId) => {
    const { issue } = await getIssueAccessContext(issueId, requesterId);

    return issue;
};

export const updateIssueService = async (issueId, requesterId, updateData) => {
    const { issue, project, workspaceMembership, projectMembership } = await getIssueAccessContext(issueId, requesterId);

    if (!canManageIssue(workspaceMembership, projectMembership)) {
        throw new AppError('You do not have permission to update this issue', 403);
    }

    if (Object.prototype.hasOwnProperty.call(updateData, 'assigneeId')) {
        if (updateData.assigneeId) {
            await ensureAssigneeIsProjectMember(issue.projectId, updateData.assigneeId);
        } else {
            updateData.assigneeId = null;
        }
    }

    const updated = await updateIssue(issueId, updateData);

    if (!updated) {
        throw new AppError('Issue not found', 404);
    }

    const issueKey = `${project.key}-${updated.issueNumber}`;
    const notificationsToSend = [];
    const watchers = [issue.reporterId, updated.assigneeId].filter(Boolean);

    const assigneeChanged =
        Object.prototype.hasOwnProperty.call(updateData, 'assigneeId') &&
        updated.assigneeId !== issue.assigneeId;
    const statusChanged = updated.status !== issue.status;
    const priorityChanged = updated.priority !== issue.priority;
    const contentChanged =
        updated.title !== issue.title ||
        updated.description !== issue.description ||
        updated.type !== issue.type;

    if (assigneeChanged && updated.assigneeId) {
        const type = issue.assigneeId ? 'ISSUE_REASSIGNED' : 'ISSUE_ASSIGNED';
        notificationsToSend.push({
            userId: updated.assigneeId,
            type,
            title: `${issue.assigneeId ? 'Reassigned' : 'Assigned'} ${issueKey}`,
            message: `You were ${issue.assigneeId ? 'reassigned' : 'assigned'} to ${issueKey}: "${updated.title}".`,
            entityType: 'issue',
            entityId: updated.id
        });
    }

    if (statusChanged) {
        for (const watcherId of watchers) {
            notificationsToSend.push({
                userId: watcherId,
                type: 'ISSUE_STATUS_CHANGED',
                title: `${issueKey} moved to ${updated.status.replace('_', ' ')}`,
                message: `Issue ${issueKey} ("${updated.title}") changed status from ${issue.status.replace('_', ' ')} to ${updated.status.replace('_', ' ')}.`,
                entityType: 'issue',
                entityId: updated.id
            });
        }
    }

    if (priorityChanged) {
        for (const watcherId of watchers) {
            notificationsToSend.push({
                userId: watcherId,
                type: 'ISSUE_PRIORITY_CHANGED',
                title: `${issueKey} priority set to ${updated.priority}`,
                message: `Issue ${issueKey} ("${updated.title}") priority changed from ${issue.priority} to ${updated.priority}.`,
                entityType: 'issue',
                entityId: updated.id
            });
        }
    }

    if (contentChanged && !statusChanged && !priorityChanged && !assigneeChanged) {
        for (const watcherId of watchers) {
            notificationsToSend.push({
                userId: watcherId,
                type: 'ISSUE_UPDATED',
                title: `${issueKey} updated`,
                message: `Issue ${issueKey} ("${updated.title}") details were updated.`,
                entityType: 'issue',
                entityId: updated.id
            });
        }
    }

    const action = statusChanged
        ? 'ISSUE_STATUS_CHANGED'
        : assigneeChanged
            ? 'ISSUE_ASSIGNED'
            : priorityChanged
                ? 'ISSUE_PRIORITY_CHANGED'
                : 'ISSUE_UPDATED';

    await Promise.all([
        dispatchNotifications(requesterId, notificationsToSend),
        recordActivity({
            actorId: requesterId,
            workspaceId: project.workspaceId,
            projectId: project.id,
            entityType: 'issue',
            entityId: updated.id,
            action,
            metadata: {
                issueKey,
                title: updated.title,
                status: updated.status,
                priority: updated.priority
            }
        })
    ]);

    return updated;
};

export const deleteIssueService = async (issueId, requesterId) => {
    const { workspaceMembership, projectMembership } = await getIssueAccessContext(issueId, requesterId);

    if (!canDeleteIssue(workspaceMembership, projectMembership)) {
        throw new AppError('You do not have permission to delete this issue', 403);
    }

    const deleted = await deleteIssue(issueId);

    if (!deleted) {
        throw new AppError('Issue not found', 404);
    }

    return deleted;
};
