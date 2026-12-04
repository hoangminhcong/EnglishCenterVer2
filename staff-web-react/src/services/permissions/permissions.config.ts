import type { PermissionCode, PermissionScopeGrant } from '@english-center/contracts'
type Subject =
  | {
      permissions: readonly PermissionCode[]
      scopes: Partial<Record<PermissionCode, PermissionScopeGrant>>
    }
  | null
  | undefined
export const STAFF_ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Quản trị hệ thống',
  SALES: 'Tư vấn tuyển sinh',
  ACADEMIC: 'Giáo vụ',
  TEACHER: 'Giảng viên',
}
export function hasPermission(subject: Subject, permission: PermissionCode) {
  return subject?.permissions.includes(permission) ?? false
}
export function getEffectivePermissionScope(
  subject: Subject,
  permission: PermissionCode,
): PermissionScopeGrant | null {
  return subject && hasPermission(subject, permission)
    ? (subject.scopes[permission] ?? { type: 'OWN' })
    : null
}
