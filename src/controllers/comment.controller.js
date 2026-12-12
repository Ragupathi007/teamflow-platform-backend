import {
    createCommentService,
    deleteCommentService,
    getCommentsService,
    updateCommentService
} from '../services/comment.service.js';

// Create a comment on an issue
export const createComment = async (req, res, next) => {
    try {
        const comment = await createCommentService(
            req.params.issueId,
            req.user.id,
            req.body.content
        );

        return res.status(201).json({
            success: true,
            message: 'Comment created successfully',
            data: comment
        });
    } catch (error) {
        next(error);
    }
};

// Get comments for an issue
export const getComments = async (req, res, next) => {
    try {
        const comments = await getCommentsService(
            req.params.issueId,
            req.user.id,
            req.validatedQuery ?? req.query
        );

        return res.status(200).json({
            success: true,
            message: 'Comments retrieved successfully',
            data: comments
        });
    } catch (error) {
        next(error);
    }
};

// Update a comment
export const updateComment = async (req, res, next) => {
    try {
        const comment = await updateCommentService(
            req.params.commentId,
            req.user.id,
            req.body.content
        );

        return res.status(200).json({
            success: true,
            message: 'Comment updated successfully',
            data: comment
        });
    } catch (error) {
        next(error);
    }
};

// Delete a comment
export const deleteComment = async (req, res, next) => {
    try {
        await deleteCommentService(
            req.params.commentId,
            req.user.id
        );

        return res.status(200).json({
            success: true,
            message: 'Comment deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};
