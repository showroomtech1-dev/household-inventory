import { Router } from "express";
import { authorise } from "../../../shared/middleware/authorise.middleware";
import { DashboardController as C } from "../controllers/dashboard.controller";

export const dashboardRoutes = Router().get("/dashboard", authorise("insight.read"), C.overview);
