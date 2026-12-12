/**
 * @openapi
 * /api/v1/issues/{issueId}/comments:
 *   post:
 *     tags:
 *       - Comments
 *     summary: Create a comment on an issue
 *     description: >
 *       Creates a comment on the specified issue. The requester must be a
 *       workspace member with issue-management permission (workspace owner/admin
 *       or project lead/admin/member).
 *     operationId: createIssueComment
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: issueId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateCommentRequest'
 *     responses:
 *       '201':
 *         description: Comment created successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CommentResponse'
 *       '400':
 *         description: Validation failed.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationErrorResponse'
 *       '401':
 *         description: Authentication token is missing, invalid, or expired.
 *       '403':
 *         description: User does not have permission to comment on this issue.
 *       '404':
 *         description: Issue or workspace not found.
 *       '500':
 *         description: Unexpected server error.
 *   get:
 *     tags:
 *       - Comments
 *     summary: List comments for an issue
 *     description: Returns comments for an issue. Requester must be a workspace member.
 *     operationId: getIssueComments
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: issueId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *           maxLength: 255
 *         description: Search comment content (case-insensitive partial match)
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdAt, updatedAt]
 *           default: createdAt
 *         description: Field to sort by
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: asc
 *         description: Sort direction
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 50
 *         description: Maximum number of comments to return
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           minimum: 0
 *           default: 0
 *         description: Number of comments to skip
 *     responses:
 *       '200':
 *         description: Comments retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CommentsListResponse'
 *       '400':
 *         description: Invalid issue ID.
 *       '401':
 *         description: Authentication token is missing, invalid, or expired.
 *       '403':
 *         description: User does not have access to this workspace.
 *       '404':
 *         description: Issue or workspace not found.
 *       '500':
 *         description: Unexpected server error.
 *
 * /api/v1/comments/{commentId}:
 *   patch:
 *     tags:
 *       - Comments
 *     summary: Update a comment
 *     description: >
 *       Updates a comment. Only the comment author can update their own comment.
 *     operationId: updateIssueComment
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateCommentRequest'
 *     responses:
 *       '200':
 *         description: Comment updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CommentResponse'
 *       '400':
 *         description: Validation failed.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationErrorResponse'
 *       '401':
 *         description: Authentication token is missing, invalid, or expired.
 *       '403':
 *         description: User does not have permission to update this comment.
 *       '404':
 *         description: Comment or issue not found.
 *       '500':
 *         description: Unexpected server error.
 *   delete:
 *     tags:
 *       - Comments
 *     summary: Delete a comment
 *     description: >
 *       Deletes a comment. The comment author can delete their own comment.
 *       Workspace owners/admins and project leads/admins can also moderate by deleting comments.
 *     operationId: deleteIssueComment
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: commentId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       '200':
 *         description: Comment deleted successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/DeleteCommentResponse'
 *       '401':
 *         description: Authentication token is missing, invalid, or expired.
 *       '403':
 *         description: User does not have permission to delete this comment.
 *       '404':
 *         description: Comment not found.
 *       '500':
 *         description: Unexpected server error.
 */
