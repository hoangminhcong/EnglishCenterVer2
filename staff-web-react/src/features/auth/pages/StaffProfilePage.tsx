import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { http, useResource, useSave, object, text } from '@/services/api/workflow'
import { field, feedback, tabs, values } from '@/shared/workflow'
export function StaffProfilePage() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'password' ? 'password' : 'profile',
    [message, setMessage] = useState(''),
    data = useResource('/auth/me/profile'),
    save = useSave(),
    raw = object(data.data),
    r = { ...object(raw.profile), ...raw }
  return (
    <section className="wf">
      <h1>Hồ sơ cá nhân</h1>
      {tabs(
        [
          ['profile', 'Thông tin công tác'],
          ['password', 'Đổi mật khẩu'],
        ],
        tab,
        (v) => {
          setParams(v === 'password' ? { tab: v } : {})
          setMessage('')
          save.reset()
        },
      )}
      {feedback(data, save)}
      {!!data.data && (
        <form
          className="wf-panel tab-panel"
          key={tab + data.dataUpdatedAt}
          onSubmit={(e) => {
            const f = values(e)
            if (tab === 'password' && f.newPassword !== f.confirmPassword) {
              setMessage('Hai mật khẩu chưa trùng khớp.')
              return
            }
            save.mutate(
              () =>
                tab === 'profile'
                  ? http.patch('/auth/me/profile', { phone: f.phone })
                  : http.post('/auth/change-password', f),
              { onSuccess: () => setMessage('Đã lưu thay đổi.') },
            )
          }}
        >
          <div className="wf-grid">
            {tab === 'profile' ? (
              <>
                {[
                  ['Họ tên', 'fullName'],
                  ['Email công vụ', 'email'],
                  ['Cơ sở', 'branch'],
                  ['Vai trò', 'role'],
                  ['Phạm vi', 'scopeType'],
                ].map(([l, k]) => (
                  <div key={k}>
                    <b>{l}</b>
                    <p>{text(r, k, k === 'branch' ? 'branchName' : k) || '—'}</p>
                  </div>
                ))}
                {field('Số điện thoại', 'phone', r.phone, 'tel', true)}
              </>
            ) : (
              <>
                {field('Mật khẩu hiện tại', 'currentPassword', '', 'password', true)}
                {field('Mật khẩu mới', 'newPassword', '', 'password', true)}
                {field('Nhập lại mật khẩu mới', 'confirmPassword', '', 'password', true)}
              </>
            )}
          </div>
          <div className="wf-actions">
            <button className="primary" disabled={save.isPending}>
              Lưu thay đổi
            </button>
          </div>
        </form>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  )
}
