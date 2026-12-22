import { getDb } from '../../server/analytics/db.js';
import { handleReport } from '../../server/analytics/handlers.js';

export const GET = (request: Request) => handleReport(request, getDb());
export const DELETE = (request: Request) => handleReport(request, getDb());
