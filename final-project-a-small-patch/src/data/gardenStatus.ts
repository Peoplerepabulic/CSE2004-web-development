export const STATUS_DURATION_MS = 2800;
/** Cancelling on replacement prevents an old toast timer dismissing a new one. */
export function scheduleStatusExpiry(expire: () => void) {
  const timer = setTimeout(expire, STATUS_DURATION_MS);
  return () => clearTimeout(timer);
}
