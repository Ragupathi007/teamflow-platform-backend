import {
    createIssueService,
    deleteIssueService,
    getAllIssuesService,
    getIssueByIdService,
    getProjectIssuesService,
    updateIssueService
} from '../services/issue.service.js';

export const createIssue = async (req, res, next) => {
    try {
        const issue = await createIssueService(
            req.params.projectId,
            req.user.id,
            req.body
        );

        return res.status(201).json({
            success: true,
            message: 'Issue created successfully',
            data: issue
        });
    } catch (error) {
        next(error);
    }
};

export const getProjectIssues = async (req, res, next) => {
    try {
        const issues = await getProjectIssuesService(
            req.params.projectId,
            req.user.id,
            req.validatedQuery ?? req.query
        );

        return res.status(200).json({
            success: true,
            message: 'Issues retrieved successfully',
            data: issues
        });
    } catch (error) {
        next(error);
    }
};

export const getAllIssues = async (req, res, next) => {
    try {
        const issues = await getAllIssuesService(
            req.user.id,
            req.validatedQuery ?? req.query
        );

        return res.status(200).json({
            success: true,
            message: 'Issues retrieved successfully',
            data: issues
        });
    } catch (error) {
        next(error);
    }
};

export const getIssueById = async (req, res, next) => {
    try {
        const issue = await getIssueByIdService(req.params.id, req.user.id);

        return res.status(200).json({
            success: true,
            message: 'Issue retrieved successfully',
            data: issue
        });
    } catch (error) {
        next(error);
    }
};

export const updateIssue = async (req, res, next) => {
    try {
        const issue = await updateIssueService(
            req.params.id,
            req.user.id,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: 'Issue updated successfully',
            data: issue
        });
    } catch (error) {
        next(error);
    }
};

export const deleteIssue = async (req, res, next) => {
    try {
        await deleteIssueService(req.params.id, req.user.id);

        return res.status(200).json({
            success: true,
            message: 'Issue deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};
