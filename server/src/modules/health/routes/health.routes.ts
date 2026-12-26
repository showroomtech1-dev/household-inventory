import { Router } from "express";
import { HealthController as C } from "../controllers/health.controller";

export const healthRoutes = Router().get("/health", C.check);
