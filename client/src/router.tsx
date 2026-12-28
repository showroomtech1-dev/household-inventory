import type { ComponentType } from "react"
import { createBrowserRouter, Outlet, type RouteObject } from "react-router-dom"
import { AppShell } from "./components/layout/AppShell"
import { PublicOnly, RequireAuth, RequirePermission } from "./components/layout/guards"
import { RouteError } from "./components/layout/RouteError"
import { Spinner } from "./components/shared/States"
import type { Permission } from "./types/member.types"

/** Every page is its own download, so the first visit loads the shell and one screen. */
/** Pages only some roles can open. */
const needs = (permission: Permission, children: RouteObject[]): RouteObject => ({ element: <RequirePermission permission={permission} />, children })
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({ Component: (await load()).default })

export const router = createBrowserRouter([
  {
    element: <Outlet />,
    errorElement: <RouteError />,
    hydrateFallbackElement: <Spinner />,
    children: [
      // Opened from an email, signed in or not.
      { path: "/invite/:token", lazy: page(() => import("./pages/invite/InvitePage")) },
      { path: "/privacy", lazy: page(() => import("./pages/PrivacyPage")) },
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
                  { path: "/meals/cooked", lazy: page(() => import("./pages/meals/CookedFoodPage")) },
                  { path: "/meals/cooked/:id", lazy: page(() => import("./pages/meals/EditFoodPage")) },
                  { path: "/meals/cooked/new", lazy: page(() => import("./pages/meals/CookPage")) },
                  { path: "/meals/:id/steps", lazy: page(() => import("./pages/meals/HowToMakePage")) },
                  { path: "/meals/:id", lazy: page(() => import("./pages/meals/MealFormPage")) },
                  { path: "/lists", lazy: page(() => import("./pages/lists/ListsPage")) },
                  { path: "/lists/:id", lazy: page(() => import("./pages/lists/ListPage")) },
                  { path: "/inventory", lazy: page(() => import("./pages/inventory/InventoryPage")) },
                  { path: "/inventory/:id", lazy: page(() => import("./pages/inventory/InventoryItemPage")) },
                  needs("meal.manage", [{ path: "/meals/new", lazy: page(() => import("./pages/meals/MealFormPage")) }]),
                  needs("list.manage", [{ path: "/meals/plan", lazy: page(() => import("./pages/meals/MealPlanPage")) }]),
                  needs("market.manage", [{ path: "/markets", lazy: page(() => import("./pages/MarketsPage")) }]),
                  needs("price.read", [
                    { path: "/prices", lazy: page(() => import("./pages/prices/PricesPage")) },
                    { path: "/prices/:itemId", lazy: page(() => import("./pages/prices/ItemPricesPage")) },
                  ]),
                  needs("trip.read", [
                    { path: "/history", lazy: page(() => import("./pages/trips/TripsPage")) },
                    { path: "/history/day/:date", lazy: page(() => import("./pages/trips/DayReviewPage")) },
                    { path: "/history/:id", lazy: page(() => import("./pages/trips/TripPage")) },
                  ]),
                  needs("trip.manage", [
                    { path: "/history/new", lazy: page(() => import("./pages/trips/RecordTripPage")) },
                    { path: "/history/:id/stock", lazy: page(() => import("./pages/trips/BringHomePage")) },
                  ]),
                  needs("report.read", [{ path: "/reports", lazy: page(() => import("./pages/ReportsPage")) }]),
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
