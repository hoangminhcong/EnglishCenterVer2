import { useState } from 'react'
import { useResource, rows, keyOf, text } from '@/services/api/workflow'
import { feedback, table, search } from '@/shared/workflow'
export function RolesPage() {
  const roles = useResource('/staff/roles', { portal: 'STAFF' }),
    [q, setQ] = useState(''),
    audit = useResource('/staff/users/audit-logs', { accountId: q })
  return (
    <section className="wf">
      <h1>Vai trò và quyền</h1>
      {feedback(roles)}
      {table(
        ['Vai trò', 'Phạm vi', 'Quyền'],
        rows(roles.data, 'roles')
          .filter((r) => !['ACCOUNTANT', 'STUDENT'].includes(text(r, 'role', 'code')))
          .map((r) => ({
            key: keyOf(r, 'code') || text(r, 'role'),
            cells: [
              text(r, 'name', 'label', 'role', 'code'),
              text(r, 'scopeType') || String(r.scopeTypes ?? ''),
              Array.isArray(r.permissions)
                ? r.permissions.map((p) => (typeof p === 'string' ? p : text(p, 'code'))).join(', ')
                : '—',
            ],
          })),
      )}
      <h2>Nhật ký tài khoản</h2>
      {search('Lọc theo mã tài khoản', q, setQ)}
      {feedback(audit)}
      {table(
        ['Thời điểm', 'Người thực hiện', 'Tài khoản', 'Hành động', 'Lý do'],
        rows(audit.data).map((r, i) => ({
          key: keyOf(r, 'id') || String(i),
          cells: [
            text(r, 'occurredAt'),
            text(r, 'actorName', 'actorId'),
            text(r, 'accountId'),
            text(r, 'action'),
            text(r, 'reason'),
          ],
        })),
      )}
    </section>
  )
}
