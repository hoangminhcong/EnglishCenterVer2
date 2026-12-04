import type {
  AuthenticatedStaffSessionDto,
  AccessScopeType,
  PermissionCode,
  StaffLoginRequestDto,
} from '@english-center/contracts'
import { http, object, text } from '@/services/api/workflow'
import { StaffApiClientError } from '@/services/api/httpClient'
export function normalizeStaffSession(input: unknown): AuthenticatedStaffSessionDto | null {
  const r = object(input),
    user = object(r.user),
    employee = object(r.employee),
    role = r.role === 'SALE' ? 'SALES' : r.role
  if (
    r.portal !== 'STAFF' ||
    !['ADMIN', 'SALES', 'TEACHER', 'ACADEMIC'].includes(String(role)) ||
    r.accountType === 'STUDENT' ||
    ['LOCKED', 'DISABLED'].includes(text(user, 'status') || text(r, 'status'))
  )
    return null
  const id = text(r, 'accountId') || text(user, 'id')
  if (!id) return null
  const primary = role as AuthenticatedStaffSessionDto['role']
  const permissions = Array.isArray(r.permissions)
    ? r.permissions.filter((p): p is PermissionCode => typeof p === 'string')
    : []
  const scope: AccessScopeType = ['OWN', 'BRANCH', 'TEAM', 'ALL'].includes(String(r.scopeType))
    ? (r.scopeType as AccessScopeType)
    : 'OWN'
  const email = text(user, 'email') || text(r, 'email')
  return {
    user: {
      id,
      username: text(user, 'username') || email,
      displayName: text(user, 'displayName') || text(r, 'fullName') || email,
      email,
      status: 'ACTIVE',
    },
    portal: 'STAFF',
    accountType: 'STAFF',
    role: primary,
    roles: [primary],
    employee: {
      id: text(employee, 'id') || id,
      employeeCode: text(employee, 'employeeCode'),
      profileType: primary === 'TEACHER' ? 'TEACHER' : 'EMPLOYEE',
      email,
      phone: text(employee, 'phone'),
      branchId: text(employee, 'branchId') || text(r, 'branchId'),
      branchName: text(employee, 'branchName') || text(r, 'branchName', 'branch'),
      departmentId: text(employee, 'departmentId'),
      departmentName: text(employee, 'departmentName'),
      status: 'ACTIVE',
    },
    scopes:
      r.scopes && typeof r.scopes === 'object'
        ? (r.scopes as AuthenticatedStaffSessionDto['scopes'])
        : Object.fromEntries(permissions.map((p) => [p, { type: scope }])),
    permissions,
    defaultLandingRoute: '/',
  }
}
export const httpAuthAdapter = {
  async getCurrentUser() {
    try {
      return normalizeStaffSession(await http.get('/auth/me'))
    } catch (error) {
      if (error instanceof StaffApiClientError && [401, 403].includes(error.status)) return null
      throw error
    }
  },
  async login(input: StaffLoginRequestDto) {
    const result = object(
      await http.post('/auth/login', { ...input, identifier: input.identifier.trim() }),
    )
    if (
      result.portal === 'CLIENT' ||
      result.accountType === 'STUDENT' ||
      result.targetPortal === 'CLIENT'
    )
      throw new Error('Tài khoản này thuộc cổng Học viên.')
    const session = normalizeStaffSession(result.session ?? result) ?? (await this.getCurrentUser())
    if (!session) throw new Error('Tài khoản chưa được cấp quyền truy cập cổng nhân sự.')
    return session
  },
  async logout() {
    await http.post('/auth/logout')
  },
}
