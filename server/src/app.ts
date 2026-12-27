import compression from "compression";
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import pinoHttp from "pino-http";
import { env } from "./config/env";
import { logger } from "./infrastructure/logger/logger";
import { accountRoutes, publicAuthRoutes } from "./modules/accounts/routes/account.routes";
import { memberRoutes, publicInvitationRoutes } from "./modules/accounts/routes/member.routes";
import { aiRoutes, PHOTO_PATH } from "./modules/ai/routes/ai.routes";
import { catalogueRoutes } from "./modules/catalogue/routes/catalogue.routes";
import { dashboardRoutes } from "./modules/dashboard/routes/dashboard.routes";
import { foodRoutes } from "./modules/food/routes/food.routes";
import { healthRoutes } from "./modules/health/routes/health.routes";
import { insightRoutes } from "./modules/insights/routes/insight.routes";
import { inventoryRoutes } from "./modules/inventory/routes/inventory.routes";
import { listRoutes } from "./modules/lists/routes/list.routes";
import { marketRoutes } from "./modules/markets/routes/market.routes";
import { mealRoutes } from "./modules/meals/routes/meal.routes";
import { notificationRoutes } from "./modules/notifications/routes/notification.routes";
import { priceRoutes } from "./modules/prices/routes/price.routes";
import { sampleRoutes } from "./modules/sample/routes/sample.routes";
import { tripRoutes } from "./modules/trips/routes/trip.routes";
import { authMiddleware } from "./shared/middleware/auth.middleware";
import { globalErrorHandler, notFoundHandler } from "./shared/middleware/errorHandler.middleware";
import { apiRateLimiter } from "./shared/middleware/rateLimiter.middleware";
import { requestId } from "./shared/middleware/requestId.middleware";

export function createApp(): Express {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1); // Render's proxy, so rate limits see the real address
  app.use(requestId);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => (req as express.Request).requestId!,
      autoLogging: { ignore: (req) => Boolean(req.url?.endsWith("/health")) },
      customLogLevel: (_req, res) => (res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : env.isProduction ? "info" : "debug"),
      serializers: { req: (r: { method: string; url: string }) => ({ method: r.method, url: r.url.split("?")[0] }), res: (r: { statusCode: number }) => ({ statusCode: r.statusCode }) },
    }),
  );
  app.use(helmet());
  app.use(cors({ origin: [...env.corsOrigins], credentials: false, exposedHeaders: ["X-Request-Id", "Idempotent-Replay", "Retry-After"], maxAge: 86_400 }));
  app.use(compression());
  const readBody = express.json({ limit: "1mb" });
  // The photo route reads its own, larger body after sign-in has been checked.
  app.use((req, res, next) => (req.path === `${env.apiPrefix}${PHOTO_PATH}` ? next() : readBody(req, res, next)));

  app.use(env.apiPrefix, healthRoutes);
  app.use(env.apiPrefix, apiRateLimiter);
  app.use(env.apiPrefix, publicAuthRoutes);
  app.use(env.apiPrefix, publicInvitationRoutes);
  app.use(env.apiPrefix, authMiddleware); // the ONE place auth is applied (Backend Guide §14.1)
  [accountRoutes, memberRoutes, dashboardRoutes, catalogueRoutes, marketRoutes, mealRoutes, foodRoutes, listRoutes, inventoryRoutes, tripRoutes, priceRoutes, insightRoutes, notificationRoutes, sampleRoutes, aiRoutes].forEach((routes) =>
    app.use(env.apiPrefix, routes),
  );

  app.use(notFoundHandler);
  app.use(globalErrorHandler);
  return app;
}
