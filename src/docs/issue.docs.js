/**
 * @openapi
 * /api/v1/issues:
 *   get:
 *     tags:
 *       - Issues
 *     summary: List accessible issues across all projects
 *     operationId: getAllIssues
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: workspaceId
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: projectId
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [backlog, todo, in_progress, in_review, done]
 *       - in: query
 *         name: priority
 *         schema:
 *           type: string
 *           enum: [lowest, low, medium, high, highest]
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [task, bug, story, epic]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: Issues retrieved successfully.
 */

/**
 * @openapi
 * /api/v1/projects/{projectId}/issues:
 *   post:
 *     tags:
 *       - Issues
 *     summary: Create an issue in a project
 *     description: >
 *       Creates a new issue in the specified project. The requester must be a
 *       member of the project's workspace and have issue-management permission
 *       (workspace owner/admin or project lead/admin/member). Project viewers
 *       are read-only. The reporter is set from the authenticated user and the
 *       issue number is generated server-side.
 *     operationId: createIssue
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateIssueRequest'
 *     responses:
 *       '201':
 *         description: Issue created successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/IssueResponse'
 *       '400':
 *         description: Validation failed or assignee is not a project member.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationErrorResponse'
 *       '401':
 *         description: Authentication token is missing, invalid, or expired.
 *       '403':
 *         description: User does not have permission to create issues.
 *       '404':
 *         description: Project or workspace not found.
 *       '409':
 *         description: Issue number conflict.
 *       '500':
 *         description: Unexpected server error.
 *   get:
 *     tags:
 *       - Issues
 *     summary: List issues in a project
 *     description: Returns issues for a project. Requester must be a workspace member.
 *     operationId: getProjectIssues
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [backlog, todo, in_progress, in_review, done]
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [task, bug, story, epic]
 *       - in: query
 *         name: priority
 *         schema:
 *           type: string
 *           enum: [lowest, low, medium, high, highest]
 *       - in: query
 *         name: assigneeId
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: reporterId
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Searches issue title and description (case-insensitive).
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdAt, updatedAt, priority]
 *           default: createdAt
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 50
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           minimum: 0
 *           default: 0
 *     responses:
 *       '200':
 *         description: Issues retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/IssuesListResponse'
 *       '400':
 *         description: Invalid parameters.
 *       '401':
 *         description: Authentication token is missing, invalid, or expired.
 *       '403':
 *         description: User does not have access to this workspace.
 *       '404':
 *         description: Project or workspace not found.
 *       '500':
 *         description: Unexpected server error.
 *
 * /api/v1/issues/{id}:
 *   get:
 *     tags:
 *       - Issues
 *     summary: Get an issue by ID
 *     description: Returns a single issue. Requester must be a member of the issue's workspace.
 *     operationId: getIssueById
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       '200':
 *         description: Issue retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/IssueResponse'
 *       '400':
 *         description: Invalid issue ID.
 *       '401':
 *         description: Authentication token is missing, invalid, or expired.
 *       '403':
 *         description: User does not have access to this workspace.
 *       '404':
 *         description: Issue not found.
 *       '500':
 *         description: Unexpected server error.
 *   patch:
 *     tags:
 *       - Issues
 *     summary: Update an issue
 *     description: >
 *       Updates an issue. Requester must be workspace owner/admin or project
 *       lead/admin/member. Viewers are read-only. Assignee must be a project member.
 *     operationId: updateIssue
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateIssueRequest'
 *     responses:
 *       '200':
 *         description: Issue updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/IssueResponse'
 *       '400':
 *         description: Validation failed or assignee is not a project member.
 *       '401':
 *         description: Authentication token is missing, invalid, or expired.
 *       '403':
 *         description: User does not have permission to update this issue.
 *       '404':
 *         description: Issue not found.
 *       '500':
 *         description: Unexpected server error.
 *   delete:
 *     tags:
 *       - Issues
 *     summary: Delete an issue
 *     description: >
 *       Permanently deletes an issue. Requester must be workspace owner/admin or
 *       project lead/admin. Related comments/labels/attachments/sprint links/activity
 *       logs are removed by database cascade.
 *     operationId: deleteIssue
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       '200':
 *         description: Issue deleted successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SimpleSuccessResponse'
 *       '400':
 *         description: Invalid issue ID.
 *       '401':
 *         description: Authentication token is missing, invalid, or expired.
 *       '403':
 *         description: User does not have permission to delete this issue.
 *       '404':
 *         description: Issue not found.
 *       '500':
 *         description: Unexpected server error.
 */
