import type { Request, Response } from "express";
import { authUser, input } from "../../../shared/http/request";
import { ApiResponse } from "../../../shared/response/apiResponse";
import { ReminderService } from "../services/reminder.service";
import * as s from "../validators/notification.schema";

const reminders = ReminderService.Instance;

export class ReminderController {
  static async list(req: Request, res: Response): Promise<void> {
    const { query } = input(req, s.listRemindersSchema);
    const result = await reminders.list(authUser(req), query);
    res.json(ApiResponse.ok("Reminders fetched", result.data, result.meta));
  }
  static async create(req: Request, res: Response): Promise<void> {
    const { body } = input(req, s.createReminderSchema);
    res.status(201).json(ApiResponse.created("Reminder set", await reminders.create(authUser(req), body)));
  }
  static async update(req: Request, res: Response): Promise<void> {
    const { params, body } = input(req, s.updateReminderSchema);
    await reminders.update(authUser(req), params.id, body);
    res.json(ApiResponse.ok("Reminder updated", null));
  }
  static async remove(req: Request, res: Response): Promise<void> {
    const { params } = input(req, s.reminderIdSchema);
    await reminders.remove(authUser(req), params.id);
    res.json(ApiResponse.ok("Reminder removed", null));
  }
}
