import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query"
import { useCallback, useEffect, useRef, useState } from "react"
import { useToast, type ToastAction } from "../contexts/ToastContext"
import { unwrap } from "../transport/http"
import type { ApiResponse } from "../types/api.types"
import { errorMessage, fieldErrors } from "../utils/errors"

const STALE = 30_000
interface QueryOptions {
  enabled?: boolean
  staleTime?: number
  refetchInterval?: number
  /** Off where new numbers must not replace what someone is reading. */
  refetchOnFocus?: boolean
  /** Show the last result while new filters load. */
  keepPrevious?: boolean
}

export function useApiQuery<T>(key: QueryKey, fn: () => Promise<ApiResponse<T>>, options: QueryOptions = {}) {
  const { keepPrevious, refetchOnFocus, ...rest } = options
  const query = useQuery({ queryKey: key, queryFn: async () => unwrap(await fn()), staleTime: STALE, placeholderData: keepPrevious ? keepPreviousData : undefined, refetchOnWindowFocus: refetchOnFocus, ...rest })
  const { refetch } = query
  return {
    data: (query.data ?? null) as T | null,
    loading: query.isLoading,
    fetching: query.isFetching,
    error: query.error ? errorMessage(query.error) : null,
    refresh: useCallback(() => void refetch(), [refetch]),
  }
}

/** Offset pagination. Goes back to page 1 whenever the key changes, and remembers the total that only page 1 carries. */
export function usePaginatedQuery<T>(key: QueryKey, fn: (page: number) => Promise<ApiResponse<T[]>>, options: Omit<QueryOptions, "keepPrevious" | "refetchOnFocus"> = {}) {
  const hash = JSON.stringify(key)
  const [position, setPosition] = useState({ hash, page: 1 })
  const page = position.hash === hash ? position.page : 1
  const totals = useQueryClient()
  const query = useQuery({
    queryKey: [...key, "page", page],
    queryFn: async () => {
      const res = await fn(page)
      const items = unwrap(res)
      if (page === 1 && res.meta) totals.setQueryData([...key, "total"], res.meta.total)
      return { items, meta: res.meta ?? null }
    },
    staleTime: STALE,
    placeholderData: keepPreviousData,
    ...options,
  })
  const { refetch } = query
  const total = page === 1 && query.data?.meta ? query.data.meta.total : (totals.getQueryData<number>([...key, "total"]) ?? 0)
  return {
    items: query.data?.items ?? [],
    meta: query.data?.meta ?? null,
    total,
    page,
    goToPage: useCallback((next: number) => setPosition({ hash, page: next }), [hash]),
    loading: query.isLoading,
    fetching: query.isFetching,
    error: query.error ? errorMessage(query.error) : null,
    refresh: useCallback(() => void refetch(), [refetch]),
  }
}

type Success = string | { message: string; action?: ToastAction } | null
interface MutationOptions<R, V> {
  success?: Success | ((result: R, vars: V) => Success)
  /** Every list or detail that shows what changed. */
  invalidate?: QueryKey[]
  /** The error is shown beside the form instead of in a toast. */
  silentError?: boolean
  onSuccess?: (result: R, vars: V) => void
}

export function useApiMutation<R, V = void>(fn: (vars: V) => Promise<ApiResponse<R>>, options: MutationOptions<R, V> = {}) {
  const queryClient = useQueryClient()
  const { notify } = useToast()
  const latest = useRef(options)
  useEffect(() => {
    latest.current = options
  })
  const mutation = useMutation<R, unknown, V>({
    mutationFn: async (vars) => unwrap(await fn(vars)),
    // Waiting for signal in silence looks like a dead button; fail and say so.
    networkMode: "always",
    onSuccess: (result, vars) => {
      const { success, invalidate = [], onSuccess } = latest.current
      const toast = typeof success === "function" ? success(result, vars) : success
      if (typeof toast === "string") notify(toast)
      else if (toast) notify(toast.message, "success", toast.action)
      onSuccess?.(result, vars)
      void Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
    },
    onError: (err) => {
      if (!latest.current.silentError) notify(errorMessage(err), "error")
    },
  })
  return {
    run: mutation.mutate,
    runAsync: mutation.mutateAsync,
    loading: mutation.isPending,
    /** What is being saved now, so one row can show it. */
    variables: mutation.isPending ? mutation.variables : undefined,
    error: mutation.error ? errorMessage(mutation.error) : null,
    rawError: mutation.error,
    fieldErrors: fieldErrors(mutation.error),
    reset: mutation.reset,
  }
}
