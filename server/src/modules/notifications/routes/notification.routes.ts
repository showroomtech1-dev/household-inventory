import { Router } from "express";
import { authorise } from "../../../shared/middleware/authorise.middleware";
import { validate } from "../../../shared/middleware/validate.middleware";
import { NotificationController as N } from "../controllers/notification.controller";
import { ReminderController as R } from "../controllers/reminder.controller";
import * as s from "../validators/notification.schema";

export const notificationRoutes = Router()
  .get("/notifications", authorise("notification.read"), validate(s.listNotificationsSchema), N.list)
  .get("/notifications/unread-count", authorise("notification.read"), N.unreadCount)
  .get("/notifications/preferences", authorise("notification.read"), N.preferences)
  .put("/notifications/preferences", authorise("notification.manage"), validate(s.preferencesSchema), N.savePreferences)
  .post("/notifications/read-all", authorise("notification.manage"), N.markAllRead)
  .post("/notifications/:id/read", authorise("notification.manage"), validate(s.markReadSchema), N.setRead)
  .post("/notifications/:id/snooze", authorise("notification.manage"), validate(s.snoozeSchema), N.snooze)
  .get("/reminders", authorise("reminder.manage"), validate(s.listRemindersSchema), R.list)
  .post("/reminders", authorise("reminder.manage"), validate(s.createReminderSchema), R.create)
  .put("/reminders/:id", authorise("reminder.manage"), validate(s.updateReminderSchema), R.update)
  .delete("/reminders/:id", authorise("reminder.manage"), validate(s.reminderIdSchema), R.remove);
