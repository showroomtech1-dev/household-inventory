import type { ComponentType } from "react"
import { createBrowserRouter, Outlet } from "react-router-dom"
import { AppShell } from "./components/layout/AppShell"
import { PublicOnly, RequireAuth } from "./components/layout/guards"
import { RouteError } from "./components/layout/RouteError"
import { Spinner } from "./components/shared/States"

/** Every page is its own download, so the first visit loads the shell and one screen. */
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({ Component: (await load()).default })

export const router = createBrowserRouter([
  {
    element: <Outlet />,
    errorElement: <RouteError />,
    hydrateFallbackElement: <Spinner />,
    children: [
      {
        element: <PublicOnly />,
        children: [
          { path: "/sign-in", lazy: page(() => import("./pages/auth/SignInPage")) },
          { path: "/sign-up", lazy: page(() => import("./pages/auth/SignUpPage")) },
          { path: "/forgot-password", lazy: page(() => import("./pages/auth/ForgotPasswordPage")) },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          // Market Mode takes the whole screen, so it sits outside the shell.
          { path: "/lists/:id/market", lazy: page(() => import("./pages/lists/MarketModePage")) },
          {
            element: <AppShell />,
            children: [
              {
                errorElement: <RouteError inShell />,
                children: [
                  { path: "/", lazy: page(() => import("./pages/DashboardPage")) },
                  { path: "/meals", lazy: page(() => import("./pages/meals/MealsPage")) },
                  { path: "/meals/new", lazy: page(() => import("./pages/meals/MealFormPage")) },
                  { path: "/meals/plan", lazy: page(() => import("./pages/meals/MealPlanPage")) },
                  { path: "/meals/:id", lazy: page(() => import("./pages/meals/MealFormPage")) },
                  { path: "/lists", lazy: page(() => import("./pages/lists/ListsPage")) },
                  { path: "/lists/:id", lazy: page(() => import("./pages/lists/ListPage")) },
                  { path: "/inventory", lazy: page(() => import("./pages/inventory/InventoryPage")) },
                  { path: "/inventory/:id", lazy: page(() => import("./pages/inventory/InventoryItemPage")) },
                  { path: "/markets", lazy: page(() => import("./pages/MarketsPage")) },
                  { path: "/prices", lazy: page(() => import("./pages/prices/PricesPage")) },
                  { path: "/prices/:itemId", lazy: page(() => import("./pages/prices/ItemPricesPage")) },
                  { path: "/history", lazy: page(() => import("./pages/trips/TripsPage")) },
                  { path: "/history/new", lazy: page(() => import("./pages/trips/RecordTripPage")) },
                  { path: "/history/:id", lazy: page(() => import("./pages/trips/TripPage")) },
                  { path: "/history/:id/stock", lazy: page(() => import("./pages/trips/BringHomePage")) },
                  { path: "/reports", lazy: page(() => import("./pages/ReportsPage")) },
                  { path: "/notifications", lazy: page(() => import("./pages/NotificationsPage")) },
                  { path: "/settings", lazy: page(() => import("./pages/SettingsPage")) },
                  { path: "*", lazy: page(() => import("./pages/NotFoundPage")) },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
])
