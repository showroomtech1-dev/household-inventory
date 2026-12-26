export const APP_NAME = "HomeStock";
export const PAGINATION = { defaultLimit: 20, maxLimit: 100 } as const;
export const AUTH_CACHE_TTL_MS = 60_000;
export const OTP = { digits: 6, maxAttempts: 5 } as const;
export const HOUSEHOLD = { maxPeople: 20, inviteDays: 7, maxOwned: 10 } as const;
export const DEFAULT_TIME_ZONE = "Africa/Lagos";
export const DEFAULT_CURRENCY = "NGN";
export const IDEMPOTENCY_TTL_HOURS = 24;

/**
 * Advisory locks are database-wide and this database is shared with other applications,
 * so every lock is taken as (namespace, id) and can never collide with theirs.
 */
export const JOB_LOCK_NAMESPACE = 72_914_403;
export const JOB_LOCK_IDS = { dispatchReminders: 1, deliverEmails: 2, sweepStaleItems: 3, remindNotReplenished: 4, purgeExpired: 5 } as const;

/** Due reminders and queued emails are cheap to check, so they run on their own short tick. */
export const FAST_TICK_MS = 60_000;
export const EMAIL_OUTBOX = { maxPerTick: 20, maxAttempts: 5, maxAgeHours: 24 } as const;

/** A finished item that has not been replaced after this many days gets one follow-up. */
export const NOT_REPLENISHED_AFTER_DAYS = 3;
export const DEFAULT_STALE_LIST_DAYS = 7;
export const MAX_LIST_ITEMS = 300;
