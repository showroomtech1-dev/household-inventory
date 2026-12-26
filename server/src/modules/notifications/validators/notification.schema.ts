import { z } from "zod";
import { paginationQuery } from "../../../shared/pagination/paginate";
import { idParams, isoDateTime, trimmed, uuid } from "../../../shared/utils/zod";
import { NOTIFICATION_TYPES, NOTIFICATION_VIEWS, REPEATS } from "../dto/notification.dto";

const future = isoDateTime.refine((d) => Date.parse(d) > Date.now(), "Choose a time in the future");
const reminder = z.object({ title: trimmed(2, 160), remindAt: future, repeat: z.enum(REPEATS).default("none"), shoppingListId: uuid.nullish() });

export const listNotificationsSchema = z.object({ query: z.object({ ...paginationQuery, view: z.enum(NOTIFICATION_VIEWS).default("all") }) });
export const notificationIdSchema = z.object({ params: idParams("id") });
export const markReadSchema = z.object({ params: idParams("id"), body: z.object({ read: z.boolean().default(true) }) });
export const snoozeSchema = z.object({ params: idParams("id"), body: z.object({ until: future }) });
export const preferencesSchema = z.object({
  body: z.object({
    preferences: z
      .array(z.object({ type: z.enum(NOTIFICATION_TYPES), inApp: z.boolean(), email: z.boolean() }))
      .min(1)
      .max(NOTIFICATION_TYPES.length),
  }),
});
export const listRemindersSchema = z.object({ query: z.object({ ...paginationQuery, status: z.enum(["pending", "done"]).default("pending") }) });
export const createReminderSchema = z.object({ body: reminder });
export const updateReminderSchema = z.object({ params: idParams("id"), body: reminder });
export const reminderIdSchema = z.object({ params: idParams("id") });

export type ListNotificationsQuery = z.infer<typeof listNotificationsSchema>["query"];
export type ListRemindersQuery = z.infer<typeof listRemindersSchema>["query"];
export type ReminderInput = z.infer<typeof createReminderSchema>["body"];
