import type { Id } from "./api.types"
import type { HouseholdRole, Permission } from "./member.types"

export interface SessionTokens {
  accessToken: string
  refreshToken: string
}
export interface Me {
  id: Id
  email: string
  fullName: string
  avatarUrl: string | null
  timeZone: string
  staleListDays: number
  hasPassword: boolean
  viewingSample: boolean
  hasSample: boolean
  /** In the household being viewed. */
  role: HouseholdRole
  permissions: Permission[]
  /** Runs this copy of HomeStock: may add shared AI keys and give out tokens. */
  isAdmin: boolean
  household: { id: Id; name: string; currency: string }
}
export interface RegisterInput {
  fullName: string
  email: string
  password: string
  timeZone?: string
}
export interface UpdateMeInput {
  fullName?: string
  timeZone?: string
  staleListDays?: number
}
