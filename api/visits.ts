import { getDb } from '../server/analytics/db.js';
import { handleCollect } from '../server/analytics/handlers.js';

export const POST = (request: Request) => handleCollect(request, getDb());
