/**
 * @openapi
 * /api/v1/notifications:
 *   get:
 *     tags:
 *       - Notifications
 *     summary: List notifications for the authenticated user
 *     description: Returns notifications belonging to the authenticated user. Supports pagination and optional read/type filters.
 *     operationId: listNotifications
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: isRead
 *         schema:
 *           type: boolean
 *         description: Filter by read status.
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [WORKSPACE_MEMBER_ADDED, WORKSPACE_ROLE_CHANGED, WORKSPACE_MEMBER_REMOVED, PROJECT_MEMBER_ADDED, PROJECT_ROLE_CHANGED, PROJECT_MEMBER_REMOVED, ISSUE_ASSIGNED, ISSUE_REASSIGNED, ISSUE_STATUS_CHANGED, ISSUE_PRIORITY_CHANGED, ISSUE_UPDATED, COMMENT_ADDED, USER_MENTIONED]
 *         description: Filter by notification type.
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdAt]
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
 *           default: 20
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           minimum: 0
 *           default: 0
 *     responses:
 *       '200':
 *         description: Notifications retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/NotificationsListResponse'
 *       '400':
 *         description: Validation failed.
 *       '401':
 *         description: Authentication token is missing, invalid, or expired.
 *       '500':
 *         description: Unexpected server error.
 *
 * /api/v1/notifications/unread-count:
 *   get:
 *     tags:
 *       - Notifications
 *     summary: Get unread notification count
 *     description: Returns the number of unread notifications for the authenticated user.
 *     operationId: getUnreadNotificationCount
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Unread notification count retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/NotificationUnreadCountResponse'
 *       '401':
 *         description: Authentication token is missing, invalid, or expired.
 *       '500':
 *         description: Unexpected server error.
 *
 * /api/v1/notifications/read-all:
 *   patch:
 *     tags:
 *       - Notifications
 *     summary: Mark all notifications as read
 *     description: Marks all unread notifications belonging to the authenticated user as read.
 *     operationId: markAllNotificationsRead
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Notifications marked as read.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/NotificationReadAllResponse'
 *       '401':
 *         description: Authentication token is missing, invalid, or expired.
 *       '500':
 *         description: Unexpected server error.
 *
 * /api/v1/notifications/{id}/read:
 *   patch:
 *     tags:
 *       - Notifications
 *     summary: Mark a notification as read
 *     description: Marks one notification as read. Only the notification owner can access it.
 *     operationId: markNotificationRead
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
 *         description: Notification marked as read.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/NotificationResponse'
 *       '400':
 *         description: Invalid notification ID.
 *       '401':
 *         description: Authentication token is missing, invalid, or expired.
 *       '404':
 *         description: Notification not found.
 *       '500':
 *         description: Unexpected server error.
 *
 * /api/v1/notifications/{id}:
 *   delete:
 *     tags:
 *       - Notifications
 *     summary: Delete a notification
 *     description: Deletes one notification owned by the authenticated user.
 *     operationId: deleteNotification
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
 *         description: Notification deleted successfully.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MessageResponse'
 *       '400':
 *         description: Invalid notification ID.
 *       '401':
 *         description: Authentication token is missing, invalid, or expired.
 *       '404':
 *         description: Notification not found.
 *       '500':
 *         description: Unexpected server error.
 */
