import { PageHeader } from '@/shared/components/PageHeader'
import { Link } from 'react-router-dom'
import { KeyRound } from 'lucide-react'
import { useMutation } from '@tanstack/react-query'
import { useStaffAuth } from '@/features/auth/hooks/useStaffAuth'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  http,
  useResource,
  useSave,
  rows,
  keyOf,
  text,
  routeId,
  type Row,
} from '@/services/api/workflow'
import {
  accountStates,
  staffRoles,
  tabs,
  select,
  search,
  table,
  dialog,
  field,
  choices,
  formSelect,
  formActions,
  values,
  feedback,
  translated,
} from '@/shared/workflow'

export function AccountsPage() {
  const { can } = useStaffAuth()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'student' ? 'student' : 'staff',
    [q, setQ] = useState(''),
    [status, setStatus] = useState(''),
    [role, setRole] = useState(''),
    [page, setPage] = useState(1)
  const [item, setItem] = useState<Row | null>(null),
    [mode, setMode] = useState('')
  const student = tab === 'student',
    path = student ? '/staff/student-accounts' : '/staff/users'
  const list = useResource(path, {
    q,
    status,
    role: student ? undefined : role,
    page,
    pageSize: 25,
  })
  const branches = useResource(
    '/staff/cms/branches',
    { isActive: true },
    ['create', 'edit'].includes(mode),
  )
  const data = rows(list.data),
    save = useSave(),
    details = useMutation({ mutationFn: (read: () => Promise<unknown>) => read() })
  const grants = useResource('/staff/roles', { portal: 'STAFF' }, ['edit', 'create'].includes(mode))
  const matrix = (grants.data ?? {}) as Row,
    allowed = matrix.grantableRoles ?? matrix.roles
  const codes = (v: unknown) =>
    Array.isArray(v)
      ? v.map((entry) => (typeof entry === 'string' ? entry : text(entry, 'code', 'role', 'type')))
      : []
  const roles = staffRoles.filter(([code]) =>
    codes(allowed).some((v) => (v === 'SALES' ? 'SALE' : v) === code),
  )
  const scopeNames: Record<string, string> = {
    OWN: 'Dữ liệu cá nhân phụ trách',
    BRANCH: 'Theo cơ sở',
    TEAM: 'Theo nhóm',
    ALL: 'Toàn hệ thống',
  }
  const scopes = codes(matrix.scopeTypes).map((v) => [v, v + ' – ' + (scopeNames[v] || v)] as const)
  const close = () => {
    setMode('')
    setItem(null)
  }
  const open = (action: string, row: Row = {}) => {
    save.reset()
    setItem(row)
    setMode(action)
  }
  const reset = (fn: (s: string) => void) => (s: string) => {
    fn(s)
    setPage(1)
  }
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    const data = values(e)
    const id = routeId(keyOf(item ?? {}, 'accountId'))
    save.mutate(
      async () => {
        if (student && mode === 'status') {
          data.reason = data.reason.trim()
          if (!data.reason) throw new Error('Nhập lý do thay đổi trạng thái.')
        }
        if (mode === 'create') return http.post(path, data)
        if (mode === 'edit') return http.patch(path + '/' + id, { ...data, version: item?.version })
        if (mode === 'reset') return http.post(path + '/' + id + '/password-reset', data)
        const locking = item?.status !== 'LOCKED'
        return student
          ? http.patch(path + '/' + id + '/status', {
              status: locking ? 'LOCKED' : 'ACTIVE',
              reason: data.reason,
              version: item?.version,
            })
          : http.post(path + '/' + id + (locking ? '/lock' : '/unlock'), {})
      },
      { onSuccess: close },
    )
  }
  return (
    <section className="wf account-admin">
      <PageHeader
        title="Quản lý tài khoản"
        badge={
          <span className="count-badge">
            {Number((list.data as Row)?.filteredTotal ?? data.length)}{' '}
            {student ? 'học viên' : 'nhân sự'}
          </span>
        }
        actions={
          <>
            {can('roles.view') && (
              <Link className="access-link" to="/accounts/roles">
                <KeyRound size={14} />
                Vai trò và quyền
              </Link>
            )}
            {!student && can('accounts.create') && (
              <button className="primary" onClick={() => open('create')}>
                + Tạo tài khoản
              </button>
            )}
          </>
        }
      />
      {tabs(
        [
          ['staff', 'Nhân sự'],
          ['student', 'Học viên'],
        ],
        tab,
        (v) => {
          setParams(v === 'student' ? { tab: v } : {})
          setQ('')
          setRole('')
          setStatus('')
          setPage(1)
        },
      )}
      <div key={tab} className="tab-panel">
        <div className="wf-bar">
          {search(
            student
              ? 'Tìm tên, mã học viên, tên đăng nhập hoặc email'
              : 'Tìm họ tên, email hoặc số điện thoại',
            q,
            reset(setQ),
          )}
          {select('Trạng thái', status, reset(setStatus), accountStates, 'Tất cả')}
          {!student && select('Vai trò', role, reset(setRole), staffRoles, 'Tất cả')}
        </div>
        {feedback(list, details)}
        {table(
          student
            ? [
                'Họ tên / Mã học viên',
                'Tên đăng nhập / Email',
                'Cổng truy cập',
                'Trạng thái',
                'Thao tác',
              ]
            : [
                'Họ tên / Email',
                'Điện thoại',
                'Vai trò',
                'Cơ sở',
                'Phạm vi',
                'Trạng thái',
                'Thao tác',
              ],
          data.map((r) => ({
            key: keyOf(r, 'accountId'),
            cells: [
              <>
                {text(r, 'fullName')}
                <small>{text(r, student ? 'studentCode' : 'email')}</small>
              </>,
              ...(student
                ? [
                    <>
                      {text(r, 'username')}
                      <small>{text(r, 'email')}</small>
                    </>,
                    'Cổng Học viên',
                  ]
                : [
                    text(r, 'phone'),
                    translated(text(r, 'role'), staffRoles),
                    text(r, 'branch', 'branchName', 'branchId'),
                    scopeNames[text(r, 'scopeType')] || text(r, 'scopeType'),
                  ]),
              translated(text(r, 'status'), accountStates),
              <div className="wf-buttons">
                {student && <button onClick={() => open('view', r)}>Xem</button>}
                {!student && (
                  <>
                    <button
                      disabled={!can('accounts.update') || details.isPending}
                      onClick={() =>
                        details.mutate(
                          () => http.get(path + '/' + routeId(keyOf(r, 'accountId'))),
                          {
                            onSuccess: (result) => open('edit', { ...r, ...(result as Row) }),
                          },
                        )
                      }
                    >
                      Sửa
                    </button>
                    <button
                      disabled={!can('accounts.reset_password')}
                      onClick={() => open('reset', r)}
                    >
                      Đặt lại mật khẩu
                    </button>
                  </>
                )}
                <button disabled={!can('accounts.lock')} onClick={() => open('status', r)}>
                  {r.status === 'LOCKED' ? 'Mở khóa' : 'Khóa'}
                </button>
              </div>,
            ],
          })),
        )}
        <div className="wf-pagination">
          <button disabled={page === 1} onClick={() => setPage(page - 1)}>
            Trước
          </button>
          Trang {page}
          <button disabled={data.length < 25} onClick={() => setPage(page + 1)}>
            Sau
          </button>
        </div>
      </div>
      {mode === 'view' &&
        item &&
        dialog(
          'Chi tiết tài khoản học viên',
          close,
          <>
            <dl className="summary-values">
              {[
                ['Họ và tên', text(item, 'fullName')],
                ['Mã học viên', text(item, 'studentCode')],
                ['Tên đăng nhập', text(item, 'username')],
                ['Email', text(item, 'email')],
                ['Cổng truy cập', 'Cổng Học viên'],
                ['Trạng thái', translated(text(item, 'status'), accountStates)],
                ...(text(item, 'statusReason', 'reason')
                  ? [['Lý do thay đổi gần nhất', text(item, 'statusReason', 'reason')]]
                  : []),
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value || '—'}</dd>
                </div>
              ))}
            </dl>
            <div className="wf-actions">
              <button type="button" onClick={close}>
                Đóng
              </button>
            </div>
          </>,
        )}
      {mode &&
        mode !== 'view' &&
        item &&
        dialog(
          mode === 'create'
            ? 'Tạo hồ sơ nhân sự & tài khoản đăng nhập'
            : mode === 'edit'
              ? 'Sửa tài khoản nhân sự'
              : mode === 'reset'
                ? 'Đặt lại mật khẩu'
                : (item.status === 'LOCKED' ? 'Mở khóa ' : 'Khóa ') + text(item, 'fullName'),
          close,
          <form onSubmit={submit}>
            {['create', 'edit'].includes(mode) ? (
              branches.isLoading || grants.isLoading ? null : (
                <div className="account-form">
                  <fieldset>
                    <legend>Hồ sơ nhân sự</legend>
                    <div className="wf-grid">
                      {field('Họ và tên', 'fullName', item.fullName, 'text', true)}
                      {field('Số điện thoại', 'phone', item.phone, 'tel', true)}
                      {field('Email', 'email', item.email, 'email', true)}
                      {formSelect(
                        'Cơ sở công tác',
                        'branchId',
                        choices(rows(branches.data), 'id', 'name'),
                        text(item, 'branchId') || text((item.branch ?? {}) as Row, 'id'),
                      )}
                      {mode === 'create' &&
                        field('Mật khẩu', 'password', '', 'password', true, { minLength: 8 })}
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend>Vai trò &amp; phạm vi dữ liệu</legend>
                    <div className="wf-grid">
                      {formSelect('Vai trò hệ thống', 'role', roles, text(item, 'role'))}
                      {formSelect('Phạm vi dữ liệu', 'scopeType', scopes, text(item, 'scopeType'))}
                    </div>
                  </fieldset>
                </div>
              )
            ) : mode === 'reset' ? (
              <>
                {field('Mật khẩu mới', 'newPassword', '', 'password', true, { minLength: 8 })}
                {field('Lý do', 'reason', '', 'text', true)}
              </>
            ) : student ? (
              field('Lý do thay đổi trạng thái', 'reason', '', 'text', true, { maxLength: 200 })
            ) : (
              <p>Xác nhận thay đổi quyền đăng nhập của nhân sự này?</p>
            )}
            {feedback(save, branches, grants)}
            {formActions(
              close,
              save.isPending || branches.isLoading || grants.isLoading,
              mode === 'create' ? 'Tạo tài khoản' : 'Xác nhận',
            )}
          </form>,
        )}
    </section>
  )
}
