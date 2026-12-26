import { useCallback } from "react"
import { useAuth } from "../contexts/AuthContext"
import type { Permission } from "../types/member.types"

/** Hides what the server would refuse. The server decides; this only keeps dead ends off the screen. */
export function useCan() {
  const permissions = useAuth().me?.permissions
  return useCallback((permission: Permission) => permissions?.includes(permission) ?? false, [permissions])
}
