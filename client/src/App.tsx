import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { RouterProvider } from "react-router-dom"
import { AuthProvider } from "./contexts/AuthContext"
import { ThemeProvider } from "./contexts/ThemeContext"
import { ToastProvider } from "./contexts/ToastContext"
import { router } from "./router"
import { isTemporary } from "./utils/errors"

const queryClient = new QueryClient({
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
    </QueryClientProvider>
  )
}
