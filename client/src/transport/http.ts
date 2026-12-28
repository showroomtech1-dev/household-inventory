import axios, { AxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from "axios"
import { sessionStore } from "../lib/session"
import type { ApiResponse } from "../types/api.types"
import type { SessionTokens } from "../types/auth.types"
import { ApiError } from "./ApiError"

const PREFIX = "/api/v1"
const origin = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "")
const baseURL = origin.endsWith(PREFIX) ? origin : `${origin}${PREFIX}`

const http = axios.create({ baseURL, timeout: 20_000, headers: { "Content-Type": "application/json" } })
type Retriable = InternalAxiosRequestConfig & { retried?: boolean }

export function normaliseError(err: unknown): ApiError {
  if (err instanceof ApiError) return err
  if (err instanceof AxiosError) {
    const body = err.response?.data as Partial<ApiResponse<{ reason?: string }>> | undefined
    if (err.response) return new ApiError(body?.message ?? "Something went wrong. Please try again.", err.response.status, body?.errors ?? [], body?.data?.reason ?? null)
    if (err.code === AxiosError.ECONNABORTED) return new ApiError("That took too long. Please try again.", 408)
    return new ApiError("Can't reach HomeStock right now. Check your connection and try again.", 0)
  }
  return new ApiError(err instanceof Error ? err.message : "Something went wrong. Please try again.", 500)
}

let refreshing: Promise<string | null> | null = null

/** One refresh at a time, shared by every request that hit a 401. Null means the session is over. */
function refreshSession(staleToken: string | undefined): Promise<string | null> {
  refreshing ??= (async () => {
    const session = sessionStore.reload()
    if (!session) return null
    if (staleToken && session.accessToken !== staleToken) return session.accessToken
    try {
      const { data } = await axios.post<ApiResponse<SessionTokens>>(`${baseURL}/auth/refresh`, { refreshToken: session.refreshToken }, { timeout: 20_000 })
      if (!data.data) return null
      // Signed out while this was on its way: use the token for the waiting request, but don't sign back in.
      if (sessionStore.reload()) sessionStore.set(data.data)
      return data.data.accessToken
    } catch (err) {
      const error = normaliseError(err)
      // Only a clear refusal ends the session. Losing signal must not sign anyone out.
      if (error.statusCode === 401 || error.statusCode === 422) {
        sessionStore.set(null)
        return null
      }
      throw error
    }
  })().finally(() => {
    refreshing = null
  })
  return refreshing
}

http.interceptors.request.use((config) => {
  const session = sessionStore.get()
  if (session) config.headers.Authorization = `Bearer ${session.accessToken}`
  return config
})

http.interceptors.response.use(undefined, async (error: unknown) => {
  const config = error instanceof AxiosError ? (error.config as Retriable | undefined) : undefined
  const signedIn = Boolean(config?.headers.Authorization)
  if (error instanceof AxiosError && error.response?.status === 401 && config && signedIn && !config.retried) {
    const token = await refreshSession(String(config.headers.Authorization).replace("Bearer ", ""))
    if (token) return http({ ...config, retried: true } as Retriable)
  }
  throw normaliseError(error)
})

export async function wrapCall<T = null>(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string, payload?: object, extra?: AxiosRequestConfig): Promise<ApiResponse<T>> {
  const body = method === "GET" ? { params: payload } : { data: payload }
  const res = await http.request<ApiResponse<T>>({ method, url: path, ...body, ...extra })
  return res.data
}

export function unwrap<T>(res: ApiResponse<T>): T {
  if (!res.success) throw new ApiError(res.message, res.statusCode, res.errors)
  return res.data as T
}

/** A photo is bigger than anything else sent, and market signal is slow. */
export const PHOTO_WAIT = { timeout: 60_000 }

/** For creates that must not run twice when a request is retried. */
export const idempotent = (key: string = crypto.randomUUID()): AxiosRequestConfig => ({ headers: { "Idempotency-Key": key } })
