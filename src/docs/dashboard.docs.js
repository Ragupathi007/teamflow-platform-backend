/**
 * @openapi
 * /api/v1/dashboard/summary:
 *   get:
 *     summary: Get aggregated dashboard summary for the authenticated user
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard summary retrieved successfully
 *       401:
 *         description: Authentication required
 */
