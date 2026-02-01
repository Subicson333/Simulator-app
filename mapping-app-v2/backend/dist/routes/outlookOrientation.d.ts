/**
 * Outlook Orientation Routes
 *
 * This file defines all API routes for the Outlook-based orientation scheduling feature.
 *
 * Routes:
 * - GET    /api/outlook-orientation/sessions          - List orientation sessions with capacity
 * - GET    /api/outlook-orientation/hires/:id         - Get scheduling status for a hire
 * - POST   /api/outlook-orientation/retry/:id         - Retry failed scheduling
 * - GET    /api/outlook-orientation/alerts            - Get capacity alerts
 * - GET    /api/outlook-orientation/stats             - Get statistics
 * - POST   /api/outlook-orientation/job/run           - Manually trigger scheduling job
 * - GET    /api/outlook-orientation/test-auth         - Test Microsoft Graph authentication
 * - GET    /api/outlook-orientation/upcoming          - Get upcoming orientations
 * - GET    /api/outlook-orientation/records           - Get all scheduling records
 */
declare const router: import("express-serve-static-core").Router;
export default router;
//# sourceMappingURL=outlookOrientation.d.ts.map