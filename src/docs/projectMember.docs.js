/**
 * @openapi
 * /api/v1/projects/{projectId}/members:
 *   post:
 *     tags:
 *       - Project Members
 *     summary: Add a member to a project
 *     description: >
 *       Adds an existing user to a project. The requester must belong to the
 *       project's workspace. Workspace owner/admin and project lead/admin can add
 *       members. The target user must already belong to the same workspace. Only
 *       the workspace owner can assign lead or admin roles.
 *     operationId: addProjectMember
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
 *             $ref: '#/components/schemas/AddProjectMemberRequest'
 *           example:
 *             email: grace@example.com
 *             role: member
 *     responses:
 *       '201':
 *         description: Project member added successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AddProjectMemberResponse'
 *       '400':
 *         description: Validation failed or target user is not in the workspace.
 *       '401':
 *         description: Authentication token is missing, invalid, or expired.
 *       '403':
 *         description: Requester lacks permission.
 *       '404':
 *         description: Project or user not found.
 *       '409':
 *         description: User is already a project member.
 *   get:
 *     tags:
 *       - Project Members
 *     summary: List project members
 *     description: Returns all members of a project. Any workspace member can view.
 *     operationId: getProjectMembers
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
 *         name: search
 *         schema:
 *           type: string
 *           maxLength: 100
 *         description: Search by member name or email (case-insensitive partial match)
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [lead, admin, member, viewer]
 *         description: Filter by project role
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [joinedAt]
 *           default: joinedAt
 *         description: Field to sort by
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort direction
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 50
 *         description: Maximum number of members to return
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           minimum: 0
 *           default: 0
 *         description: Number of members to skip
 *     responses:
 *       '200':
 *         description: Project members retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/GetProjectMembersResponse'
 *       '401':
 *         description: Authentication token is missing, invalid, or expired.
 *       '403':
 *         description: Requester is not a workspace member.
 *       '404':
 *         description: Project not found.
 */

/**
 * @openapi
 * /api/v1/projects/{projectId}/members/{memberId}:
 *   get:
 *     tags:
 *       - Project Members
 *     summary: Get a project member
 *     description: Returns one project member by membership ID. Any workspace member can view.
 *     operationId: getProjectMemberById
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: path
 *         name: memberId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       '200':
 *         description: Project member retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/GetProjectMemberResponse'
 *       '401':
 *         description: Authentication token is missing, invalid, or expired.
 *       '403':
 *         description: Requester is not a workspace member.
 *       '404':
 *         description: Project or member not found.
 *   patch:
 *     tags:
 *       - Project Members
 *     summary: Update a project member role
 *     description: >
 *       Updates a project member role. Only the workspace owner can assign or
 *       transfer lead, and only the workspace owner can assign admin. Workspace
 *       admins/project lead/project admins can manage member/viewer roles with
 *       restrictions. Lead transfer is transactional.
 *     operationId: updateProjectMember
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: path
 *         name: memberId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateProjectMemberRequest'
 *           example:
 *             role: viewer
 *     responses:
 *       '200':
 *         description: Project member role updated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UpdateProjectMemberResponse'
 *       '400':
 *         description: Validation failed.
 *       '401':
 *         description: Authentication token is missing, invalid, or expired.
 *       '403':
 *         description: Requester lacks permission.
 *       '404':
 *         description: Project or member not found.
 *   delete:
 *     tags:
 *       - Project Members
 *     summary: Remove a project member
 *     description: >
 *       Removes a project member. The lead cannot be removed. Workspace owner can
 *       remove non-lead members. Workspace admins/project lead/project admins can
 *       remove regular members/viewers with restrictions.
 *     operationId: removeProjectMember
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: path
 *         name: memberId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       '200':
 *         description: Project member removed successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RemoveProjectMemberResponse'
 *       '401':
 *         description: Authentication token is missing, invalid, or expired.
 *       '403':
 *         description: Requester lacks permission.
 *       '404':
 *         description: Project or member not found.
 */
