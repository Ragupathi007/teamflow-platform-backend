import {
    createProjectService,
    getUserProjectsService,
    getWorkspaceProjectsService,
    getProjectByIdService,
    updateProjectService,
    deleteProjectService
} from '../services/project.service.js';

// 1. Create project
export const createProject = async (req, res, next) => {
    try {
        const project = await createProjectService(
            req.params.workspaceId,
            req.user.id,
            req.body
        );

        return res.status(201).json({
            success: true,
            message: 'Project created successfully',
            data: project
        });
    } catch (error) {
        next(error);
    }
};

// 2. Get all projects in a workspace
export const getWorkspaceProjects = async (req, res, next) => {
    try {
        const projects = await getWorkspaceProjectsService(
            req.params.workspaceId,
            req.user.id,
            req.validatedQuery ?? req.query
        );

        return res.status(200).json({
            success: true,
            message: 'Projects retrieved successfully',
            data: projects
        });
    } catch (error) {
        next(error);
    }
};

// 2b. Get all projects across user's workspaces
export const getUserProjects = async (req, res, next) => {
    try {
        const projects = await getUserProjectsService(
            req.user.id,
            req.validatedQuery ?? req.query
        );

        return res.status(200).json({
            success: true,
            message: 'Projects retrieved successfully',
            data: projects
        });
    } catch (error) {
        next(error);
    }
};

// 3. Get project by ID
export const getProjectById = async (req, res, next) => {
    try {
        const project = await getProjectByIdService(
            req.params.id,
            req.user.id
        );

        return res.status(200).json({
            success: true,
            message: 'Project retrieved successfully',
            data: project
        });
    } catch (error) {
        next(error);
    }
};

// 4. Update project
export const updateProject = async (req, res, next) => {
    try {
        const project = await updateProjectService(
            req.params.id,
            req.user.id,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: 'Project updated successfully',
            data: project
        });
    } catch (error) {
        next(error);
    }
};

// 5. Delete project
export const deleteProject = async (req, res, next) => {
    try {
        await deleteProjectService(
            req.params.id,
            req.user.id
        );

        return res.status(200).json({
            success: true,
            message: 'Project deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};
