import { ENV } from '../_core/env';
import type { NotificationPayload } from '../_core/notification';

/**
 * Fehlerklasse mit expliziter Transient/Permanent-Unterscheidung (P0-6 Phase 5).
 * transient=true  → Timeout, Netzwerkfehler, 429, 5xx → Retry sinnvoll.
 * transient=false → fehlende/ungültige Konfiguration, 4xx-Auth/Validierungsfehler → Retry sinnlos, sofort sichtbar machen.
 */
export class NotificationSendError extends Error {
  constructor(message: string, public readonly transient: boolean) {
    super(message);
    this.name = 'NotificationSendError';
  }
}

const buildEndpointUrl = (baseUrl: string): string => {
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return new URL('webdevtoken.v1.WebDevService/SendNotification', normalizedBase).toString();
};

/**
 * Versendet eine Betreiber-Benachrichtigung mit explizitem Timeout (P0-6 Phase 6 —
 * kein externer Provider-Call darf unbegrenzt hängen). Wird ausschließlich vom
 * Notification-Dispatcher aufgerufen, niemals direkt im Request-Pfad der Bestellung.
 */
export async function sendOwnerNotification(
  payload: NotificationPayload,
  timeoutMs = 5000,
): Promise<void> {
  if (!ENV.forgeApiUrl || !ENV.forgeApiKey) {
    throw new NotificationSendError('Notification-Service nicht konfiguriert (BUILT_IN_FORGE_API_URL/KEY fehlt)', false);
  }

  const endpoint = buildEndpointUrl(ENV.forgeApiUrl);
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        authorization: `Bearer ${ENV.forgeApiKey}`,
        'content-type': 'application/json',
        'connect-protocol-version': '1',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    // Timeout (AbortError) und Netzwerkfehler sind beide transient — derselbe Provider-Call kann später klappen.
    throw new NotificationSendError(
      `Netzwerkfehler/Timeout: ${err instanceof Error ? err.message : String(err)}`,
      true,
    );
  }

  if (response.ok) return;

  const transient = response.status === 429 || response.status >= 500;
  const detail = await response.text().catch(() => '');
  throw new NotificationSendError(
    `HTTP ${response.status} ${response.statusText}${detail ? `: ${detail.slice(0, 200)}` : ''}`,
    transient,
  );
}
