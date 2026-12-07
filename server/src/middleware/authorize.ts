import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { RequestAuthContext, UserRole } from '../modules/identity/index.js';
import { authenticate, type AuthenticatedRequest } from './authenticate.js';
import { HttpError } from './error-handler.js';

export type OwnershipFailureMode = 'forbidden' | 'not_found';

export interface OwnershipPolicy {
  /** Permit Admin on an existing owned resource; defaults to `false` (fail closed). */
  allowAdmin?: boolean;
  /** Response on ownership denial: `403 forbidden` (default) or `404 not_found` to hide existence. */
  failureMode?: OwnershipFailureMode;
  /** Explicit roles permitted on this resource; defaults to `['passenger', 'admin']`. */
  allowedRoles?: readonly UserRole[];
}

export type OwnerIdResolver<TRequest extends AuthenticatedRequest = AuthenticatedRequest> = (
  request: TRequest,
) => Promise<string | null | undefined> | string | null | undefined;

const DEFAULT_AUTHENTICATED_ROLES: readonly UserRole[] = ['passenger', 'admin'];

function ensureAuthenticated(
  request: Request,
  response: Response,
  next: NextFunction,
  onAuthenticated: (auth: RequestAuthContext) => Promise<void> | void,
): void {
  const run = (auth: RequestAuthContext): void => {
    void Promise.resolve().then(() => onAuthenticated(auth)).catch(next);
  };

  if (request.auth) {
    if (request.auth.user.status !== 'active') {
      next(new HttpError(401, 'unauthorized', 'Authentication required'));
      return;
    }
    run(request.auth);
    return;
  }

  void authenticate(request, response, (error?: unknown) => {
    if (error) {
      next(error);
      return;
    }
    if (!request.auth || request.auth.user.status !== 'active') {
      next(new HttpError(401, 'unauthorized', 'Authentication required'));
      return;
    }
    run(request.auth);
  });
}

/**
 * Pure server-side ownership check (SEC-03, AD-08). Compares the authenticated
 * user's server-resolved ID against the stored resource `ownerId`. Never permits
 * inactive users, empty IDs, or unlisted roles.
 */
export function checkOwnership(
  auth: RequestAuthContext,
  ownerId: string | null | undefined,
  policy: OwnershipPolicy = {},
): boolean {
  if (auth.user.status !== 'active' || auth.user.id.length === 0
    || typeof ownerId !== 'string' || ownerId.length === 0) {
    return false;
  }
  const allowedRoles = policy.allowedRoles ?? DEFAULT_AUTHENTICATED_ROLES;
  if (allowedRoles.length === 0 || !allowedRoles.includes(auth.user.role)) {
    return false;
  }
  if (policy.allowAdmin === true && auth.user.role === 'admin') {
    return true;
  }
  return auth.user.id === ownerId;
}

/**
 * Asserts resource ownership or throws an RFC 9457 `HttpError` (`403 forbidden`
 * by default, or `404 not_found` when hiding resource existence).
 */
export function assertOwnership(
  auth: RequestAuthContext,
  ownerId: string | null | undefined,
  policy: OwnershipPolicy = {},
): void {
  if (checkOwnership(auth, ownerId, policy)) {
    return;
  }
  if (policy.failureMode === 'not_found') {
    throw new HttpError(404, 'not_found', 'Not Found');
  }
  throw new HttpError(403, 'forbidden', 'Forbidden');
}

/**
 * Role guard (SEC-03, AD-08). Denies by default: unauthenticated callers (Guests)
 * receive `401 unauthorized`, and empty or non-matching role sets receive `403 forbidden`.
 */
export function requireRole(...allowedRoles: readonly UserRole[]): RequestHandler {
  return (request, response, next) => {
    ensureAuthenticated(request, response, next, (auth) => {
      if (allowedRoles.length === 0 || !allowedRoles.includes(auth.user.role)) {
        next(new HttpError(403, 'forbidden', 'Forbidden'));
        return;
      }
      next();
    });
  };
}

/**
 * Ownership guard (SEC-03, AD-08, FR-36, FR-37). Resolves the resource `ownerId`
 * server-side via `resolveOwnerId` (never from client-supplied owner fields),
 * returns `404 not_found` when absent, and enforces `assertOwnership`.
 */
export function requireOwnership(
  resolveOwnerId: OwnerIdResolver,
  policy: OwnershipPolicy = {},
): RequestHandler {
  const allowedRoles = policy.allowedRoles ?? DEFAULT_AUTHENTICATED_ROLES;
  return (request, response, next) => {
    ensureAuthenticated(request, response, next, async (auth) => {
      if (allowedRoles.length === 0 || !allowedRoles.includes(auth.user.role)) {
        next(new HttpError(403, 'forbidden', 'Forbidden'));
        return;
      }
      const ownerId = await resolveOwnerId(request as AuthenticatedRequest);
      if (ownerId === null || ownerId === undefined) {
        next(new HttpError(404, 'not_found', 'Not Found'));
        return;
      }
      assertOwnership(auth, ownerId, policy);
      next();
    });
  };
}
