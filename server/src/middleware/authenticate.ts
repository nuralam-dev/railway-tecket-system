import type { Request, RequestHandler } from 'express';
import { HttpError } from './error-handler.js';
import { resolveRequestAuth, type RequestAuthContext } from '../modules/identity/index.js';

declare module 'express-serve-static-core' {
  interface Request {
    auth?: RequestAuthContext;
  }
}

export interface AuthenticatedRequest extends Request {
  auth: RequestAuthContext;
}

/**
 * Verifies the Better Auth database-backed session cookie server-side and
 * attaches typed `request.auth` (`user`, `session`). Rejects missing, invalid,
 * expired, logged-out, or inactive-user sessions with an RFC 9457 401 Problem
 * response (AD-07, SEC-01).
 */
export const authenticate: RequestHandler = async (request, _response, next) => {
  try {
    const auth = await resolveRequestAuth(request.headers);
    if (!auth) {
      next(new HttpError(401, 'unauthorized', 'Authentication required'));
      return;
    }
    request.auth = auth;
    next();
  } catch (error) {
    next(error);
  }
};
