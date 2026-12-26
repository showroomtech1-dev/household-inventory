import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { Analytics } from "@vercel/analytics/react"
import { RouterProvider } from "react-router-dom"
import { AuthProvider } from "./contexts/AuthContext"
import { ThemeProvider } from "./contexts/ThemeContext"
import { ToastProvider } from "./contexts/ToastContext"
import { hideIds } from "./lib/analytics"
import { router } from "./router"
import { isTemporary, statusCode } from "./utils/errors"

/** Refused or gone can mean a role or household changed on another device, so look at the account again. */
const recheckAccount = (err: unknown) => {
  if (statusCode(err) === 403 || statusCode(err) === 404) void queryClient.invalidateQueries({ queryKey: ["me"] })
}
const queryClient: QueryClient = new QueryClient({
  // The account's own request is left out, or a failure there would start itself again.
  queryCache: new QueryCache({ onError: (err, query) => query.queryKey[0] !== "me" && recheckAccount(err) }),
  mutationCache: new MutationCache({ onError: (err) => recheckAccount(err) }),
  defaultOptions: { queries: { retry: (count, err) => isTemporary(err) && count < 2, refetchOnWindowFocus: true } },
})
const go = (to: string) => void router.navigate(to)

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider navigate={go}>
          <AuthProvider>
            <RouterProvider router={router} />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
      <Analytics beforeSend={hideIds} />
    </QueryClientProvider>
  )
}
