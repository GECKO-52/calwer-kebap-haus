import type { RequestHandler } from 'express';
import { timingSafeEqual } from 'crypto';

/**
 * Rollenbasierte Zugriffskontrolle für Personal-Endpunkte.
 *
 * - admin  → Header `X-Admin-Token`  == ADMIN_API_TOKEN
 * - driver → Header `X-Driver-Token` == DRIVER_API_TOKEN
 *
 * Fail-closed: Ist ein Token nicht konfiguriert, kann diese Rolle sich nicht
 * anmelden. Ist gar kein Token konfiguriert, antworten geschützte Routen mit 503
 * statt offen zu sein.
 */
export type StaffRole = 'admin' | 'driver' | 'printer' | 'voice' | 'camera';

export interface StaffAuthOptions {
  adminToken?: string;
  driverToken?: string;
  printerToken?: string;
  voiceToken?: string;
  cameraToken?: string;
}

function safeEqual(provided: string, expected: string): boolean {
  if (!expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function resolveStaffRole(
  headers: { admin?: string; driver?: string; printer?: string; voice?: string; camera?: string },
  opts: StaffAuthOptions,
): StaffRole | null {
  if (headers.admin && safeEqual(headers.admin, opts.adminToken ?? '')) return 'admin';
  if (headers.driver && safeEqual(headers.driver, opts.driverToken ?? '')) return 'driver';
  if (headers.printer && safeEqual(headers.printer, opts.printerToken ?? '')) return 'printer';
  if (headers.voice && safeEqual(headers.voice, opts.voiceToken ?? '')) return 'voice';
  if (headers.camera && safeEqual(headers.camera, opts.cameraToken ?? '')) return 'camera';
  return null;
}

export function requireRole(allowed: StaffRole[], opts: StaffAuthOptions): RequestHandler {
  return (req, res, next) => {
    if (!opts.adminToken && !opts.driverToken && !opts.printerToken && !opts.voiceToken && !opts.cameraToken) {
      res.status(503).json({ error: 'Personal-Zugang nicht konfiguriert' });
      return;
    }
    const role = resolveStaffRole(
      {
        admin: req.header('X-Admin-Token') ?? '',
        driver: req.header('X-Driver-Token') ?? '',
        printer: req.header('X-Printer-Token') ?? '',
        voice: req.header('X-Voice-Token') ?? '',
        camera: req.header('X-Camera-Token') ?? '',
      },
      opts,
    );
    if (!role || !allowed.includes(role)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    res.locals.staffRole = role;
    next();
  };
}

export function staffOptsFromEnv(): StaffAuthOptions {
  return {
    adminToken: process.env.ADMIN_API_TOKEN ?? '',
    driverToken: process.env.DRIVER_API_TOKEN ?? '',
    printerToken: process.env.PRINTER_API_TOKEN ?? '',
    voiceToken: process.env.VOICE_TOOL_TOKEN ?? '',
    cameraToken: process.env.CAMERA_API_TOKEN ?? '',
  };
}

/** Admin oder Fahrer. */
export const requireStaffFromEnv = () => requireRole(['admin', 'driver'], staffOptsFromEnv());
/** Nur Admin. */
export const requireAdminRoleFromEnv = () => requireRole(['admin'], staffOptsFromEnv());
/** Admin oder die Kamera-Pi-Einheit selbst (Kamera-Alert/Heartbeat). */
export const requireCameraOrAdminFromEnv = () => requireRole(['admin', 'camera'], staffOptsFromEnv());
