/** Permission → roles map read by `authorise()` (Backend Guide §13.2). Which *record* is decided by household scope in the repositories. */
export const HOUSEHOLD_ROLES = ["owner", "manager", "helper"] as const;
/** What someone is in one household. */
export type HouseholdRole = (typeof HOUSEHOLD_ROLES)[number];
export type AppRole = HouseholdRole | "admin";

const EVERYONE: readonly AppRole[] = HOUSEHOLD_ROLES;
/** Runs the household's records, spending included. */
const RUNS: readonly AppRole[] = ["owner", "manager"];
const OWNER: readonly AppRole[] = ["owner"];
/** Runs HomeStock itself (PLATFORM_ADMIN_EMAILS). Gives no access to anyone's household. */
const ADMIN: readonly AppRole[] = ["admin"];

export const PERMISSIONS = {
  "account.manage": EVERYONE,
  "household.manage": OWNER,
  "member.read": EVERYONE,
  "member.manage": OWNER,
  "catalogue.read": EVERYONE,
  "catalogue.manage": RUNS,
  "market.read": EVERYONE,
  "market.manage": RUNS,
  "meal.read": EVERYONE,
  "meal.manage": RUNS,
  "food.read": EVERYONE,
  /** Say what was cooked, what was eaten and when it finished. */
  "food.record": EVERYONE,
  "food.manage": RUNS,
  "list.read": EVERYONE,
  /** Put things on a list and tick them off while shopping. */
  "list.contribute": EVERYONE,
  "list.manage": RUNS,
  "inventory.read": EVERYONE,
  /** Say that something is low or finished. */
  "inventory.flag": EVERYONE,
  "inventory.manage": RUNS,
  /** Trips, prices and reports show what the household spends. */
  "trip.read": RUNS,
  "trip.manage": RUNS,
  "price.read": RUNS,
  "report.read": RUNS,
  "insight.read": EVERYONE,
  "notification.read": EVERYONE,
  "notification.manage": EVERYONE,
  "reminder.manage": EVERYONE,
  "sample.manage": EVERYONE,
  "ai.use": EVERYONE,
  "ai.ownkey": EVERYONE,
  /** Use of the shared keys is billed to whoever runs HomeStock. */
  "ai.managekeys": ADMIN,
  "ai.managecredits": ADMIN,
} as const satisfies Record<string, readonly AppRole[]>;

export type Permission = keyof typeof PERMISSIONS;

export const can = (who: { roles: readonly AppRole[] }, permission: Permission): boolean => who.roles.some((r) => (PERMISSIONS[permission] as readonly AppRole[]).includes(r));
/** Everything a person may do, sent to the client so it can hide what would be refused. */
export const permissionsOf = (who: { roles: readonly AppRole[] }): Permission[] => (Object.keys(PERMISSIONS) as Permission[]).filter((p) => can(who, p));
