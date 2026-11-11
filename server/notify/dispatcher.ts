import type { NotificationQueue, NotificationJob } from './queue';
import { NotificationSendError, sendOwnerNotification } from './send';

const MAX_ATTEMPTS = 8;
const BASE_DELAY_MS = 2_000;
const MAX_DELAY_MS = 10 * 60 * 1000; // 10 Minuten Deckel — verhindert unbegrenztes Wachsen (Phase 5)

/** Bounded exponential backoff + Jitter. Kein Retry-Storm: Jitter verteilt gleichzeitige Retries. */
export function computeBackoffMs(attempts: number, rand: () => number = Math.random): number {
  const exp = Math.min(MAX_DELAY_MS, BASE_DELAY_MS * 2 ** attempts);
  const jitter = exp * 0.2 * rand();
  return Math.round(exp + jitter);
}

export type NotifyLogEvent =
  | 'notification_queued'
  | 'notification_attempt'
  | 'notification_success'
  | 'notification_retry'
  | 'notification_failed';

export type NotifyLogger = (event: NotifyLogEvent, meta: Record<string, unknown>) => void;

export function startNotificationDispatch(
  queue: NotificationQueue,
  opts: {
    send?: (job: NotificationJob) => Promise<void>;
    intervalMs?: number;
    maxAttempts?: number;
    log?: NotifyLogger;
    now?: () => number;
  } = {},
) {
  const send = opts.send ?? ((job: NotificationJob) => sendOwnerNotification(job.payload));
  const log = opts.log ?? (() => {});
  const maxAttempts = opts.maxAttempts ?? MAX_ATTEMPTS;
  const now = opts.now ?? (() => Date.now());
  let running = false;

  async function tick() {
    if (running) return;
    running = true;
    try {
      for (const job of queue.due(now())) {
        const attemptStart = now();
        log('notification_attempt', { orderNumber: job.orderNumber, attempt: job.attempts + 1 });
        try {
          await send(job);
          queue.markSent(job.id);
          log('notification_success', {
            orderNumber: job.orderNumber,
            attempt: job.attempts + 1,
            latencyMs: now() - attemptStart,
          });
        } catch (err) {
          const transient = err instanceof NotificationSendError ? err.transient : true;
          const errorClass = err instanceof NotificationSendError
            ? (transient ? 'transient' : 'permanent')
            : 'unknown';
          const message = err instanceof Error ? err.message : String(err);

          if (!transient || job.attempts + 1 >= maxAttempts) {
            queue.markFailedPermanent(job.id, message);
            log('notification_failed', {
              orderNumber: job.orderNumber,
              attempt: job.attempts + 1,
              errorClass,
              latencyMs: now() - attemptStart,
            });
          } else {
            const delay = computeBackoffMs(job.attempts);
            queue.markRetry(job.id, message, new Date(now() + delay).toISOString());
            log('notification_retry', {
              orderNumber: job.orderNumber,
              attempt: job.attempts + 1,
              errorClass,
              nextAttemptInMs: delay,
              latencyMs: now() - attemptStart,
            });
          }
        }
      }
    } finally {
      running = false;
    }
  }

  const timer = setInterval(tick, opts.intervalMs ?? 15_000);
  timer.unref?.();
  return { tick, stop: () => clearInterval(timer) };
}
