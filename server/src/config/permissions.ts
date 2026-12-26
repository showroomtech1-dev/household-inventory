/** Permission → roles map read by `authorise()` (Backend Guide §13.2). Which *record* is decided by household scope in the repositories. */
export type AppRole = "owner" | "admin";
const MEMBER: readonly AppRole[] = ["owner"];
/** Runs HomeStock itself (PLATFORM_ADMIN_EMAILS). Gives no access to anyone's household. */
const ADMIN: readonly AppRole[] = ["admin"];

export const PERMISSIONS = {
  "account.manage": MEMBER,
  "household.manage": MEMBER,
  "catalogue.read": MEMBER,
  "catalogue.manage": MEMBER,
  "market.read": MEMBER,
  "market.manage": MEMBER,
  "meal.read": MEMBER,
  "meal.manage": MEMBER,
  "list.read": MEMBER,
  "list.manage": MEMBER,
  "inventory.read": MEMBER,
  "inventory.manage": MEMBER,
  "trip.read": MEMBER,
  "trip.manage": MEMBER,
  "price.read": MEMBER,
  "insight.read": MEMBER,
  "notification.read": MEMBER,
  "notification.manage": MEMBER,
  "reminder.manage": MEMBER,
  "sample.manage": MEMBER,
  "ai.use": MEMBER,
  "ai.ownkey": MEMBER,
  /** Use of the shared keys is billed to whoever runs HomeStock. */
  "ai.managekeys": ADMIN,
  "ai.managecredits": ADMIN,
} as const satisfies Record<string, readonly AppRole[]>;

export type Permission = keyof typeof PERMISSIONS;

export const can = (who: { roles: readonly AppRole[] }, permission: Permission): boolean => who.roles.some((r) => (PERMISSIONS[permission] as readonly AppRole[]).includes(r));
