import type {
  AuthenticatedStaffSessionDto,
  PermissionCode,
  StaffLoginRequestDto,
} from '@english-center/contracts'
import type { StaffUser } from '@/types/rbac.types'
export interface StaffAuthContextValue {
  session: AuthenticatedStaffSessionDto | null
  user: StaffUser | null
  isInitializing: boolean
  login: (input: StaffLoginRequestDto) => Promise<void>
  logout: () => Promise<void>
  can: (permission: PermissionCode) => boolean
  canAny: (codes: readonly PermissionCode[]) => boolean
  canAll: (codes: readonly PermissionCode[]) => boolean
}
