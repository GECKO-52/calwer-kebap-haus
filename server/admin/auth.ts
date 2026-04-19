import type { RequestHandler } from 'express';
import { timingSafeEqual } from 'crypto';

export interface AdminAuthOptions {
  token: string;
}

/**
 * Admin-only middleware. Requires X-Admin-Token header to match the configured
 * token via timing-safe comparison. Fails closed: if no token is configured,
 * the factory throws at setup time rather than letting a blank password protect
 * privileged endpoints.
 */
export function requireAdmin(opts: AdminAuthOptions): RequestHandler {
  if (!opts.token || typeof opts.token !== 'string') {
    throw new Error(
      'ADMIN_API_TOKEN is required to mount admin routes (fail-closed)'
    );
  }
  const expected = Buffer.from(opts.token, 'utf8');

  return (req, res, next) => {
    const provided = req.header('X-Admin-Token') ?? '';
    const given = Buffer.from(provided, 'utf8');

    if (given.length !== expected.length) {
      res.status(401).type('text/plain').send('Unauthorized');
      return;
    }
    if (!timingSafeEqual(given, expected)) {
      res.status(401).type('text/plain').send('Unauthorized');
      return;
    }
    next();
  };
}

export function requireAdminFromEnv(): RequestHandler {
  return requireAdmin({ token: process.env.ADMIN_API_TOKEN ?? '' });
}
