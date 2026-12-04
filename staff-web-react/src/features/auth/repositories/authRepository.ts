import type { AuthenticatedStaffSessionDto, StaffLoginRequestDto } from '@english-center/contracts'
export interface AuthRepository {
  login(input: StaffLoginRequestDto): Promise<AuthenticatedStaffSessionDto>
  getCurrentUser(): Promise<AuthenticatedStaffSessionDto | null>
  logout(): Promise<void>
}
