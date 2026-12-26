import type { Request, Response } from "express";
import { authUser, input } from "../../../shared/http/request";
import { ApiResponse } from "../../../shared/response/apiResponse";
import { NotificationService } from "../services/notification.service";
import * as s from "../validators/notification.schema";

const notifications = NotificationService.Instance;

export class NotificationController {
  static async list(req: Request, res: Response): Promise<void> {
    const { query } = input(req, s.listNotificationsSchema);
    const result = await notifications.list(authUser(req), query);
    res.json(ApiResponse.ok("Notifications fetched", result.data, result.meta));
  }
  static async unreadCount(req: Request, res: Response): Promise<void> {
    res.json(ApiResponse.ok("Unread count fetched", await notifications.unreadCount(authUser(req))));
  }
  static async setRead(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.markReadSchema);
    await notifications.setRead(authUser(req), params.id, body.read);
    res.json(ApiResponse.ok(body.read ? "Marked as read" : "Marked as unread", null));
  }
  static async markAllRead(req: Request, res: Response): Promise<void> {
    await notifications.markAllRead(authUser(req));
    res.json(ApiResponse.ok("All marked as read", null));
  }
  static async snooze(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.snoozeSchema);
    await notifications.snooze(authUser(req), params.id, body.until);
    res.json(ApiResponse.ok("Snoozed", null));
  }
  static async preferences(req: Request, res: Response): Promise<void> {
    res.json(ApiResponse.ok("Preferences fetched", await notifications.getPreferences(authUser(req))));
  }
  static async savePreferences(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.preferencesSchema);
    res.json(ApiResponse.ok("Preferences saved", await notifications.savePreferences(authUser(req), body.preferences)));
  }
}
