import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { GraduationCap } from 'lucide-react'
import { useStaffAuth } from '../hooks/useStaffAuth'
import { http } from '@/services/api/workflow'
import { StaffApiClientError } from '@/services/api/httpClient'
import { field, values } from '@/shared/workflow'

const localDemoLogin =
  import.meta.env.DEV && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
    ? 'http://127.0.0.1:' + import.meta.env.VITE_STAFF_DEMO_PORT + '/login'
    : null

export function StaffLoginPage() {
  const { session, login } = useStaffAuth(),
    loc = useLocation(),
    [mode, setMode] = useState(new URLSearchParams(loc.search).has('token') ? 'reset' : 'login'),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false)
  if (session) return <Navigate to={loc.state?.from ?? '/'} replace />
  function switchTo(next: string) {
    setMode(next)
    setMessage('')
  }
  return (
    <main className="wf login-stage">
      <div className="login-card">
        <div className="login-brand">
          <GraduationCap /> English Center
        </div>
        <h1>
          {mode === 'login'
            ? 'Đăng nhập nhân sự'
            : mode === 'forgot'
              ? 'Khôi phục mật khẩu'
              : 'Đặt lại mật khẩu'}
        </h1>
        <form
          key={mode}
          onSubmit={async (e) => {
            const f = values(e)
            setBusy(true)
            setMessage('')
            try {
              if (mode === 'login')
                await login({
                  identifier: f.identifier,
                  password: f.password,
                  rememberMe: f.rememberMe === 'on',
                })
              else if (mode === 'forgot') {
                await http.post('/auth/forgot-password', { email: f.email })
                setMode('reset')
                setMessage('Đã tiếp nhận yêu cầu. Kiểm tra email để lấy mã.')
              } else {
                if (f.newPassword !== f.confirmPassword)
                  throw new Error('Hai mật khẩu chưa trùng khớp.')
                await http.post('/auth/reset-password', f)
                setMode('login')
                setMessage('Đã lưu mật khẩu mới.')
              }
            } catch (err) {
              const backendUnavailable =
                localDemoLogin &&
                mode === 'login' &&
                err instanceof StaffApiClientError &&
                [0, 502, 503, 504].includes(err.status)
              setMessage(
                backendUnavailable
                  ? 'Chưa kết nối được máy chủ nhân sự. Nếu dùng tài khoản mẫu, hãy mở bản demo bên dưới.'
                  : err instanceof Error
                    ? err.message
                    : 'Chưa thực hiện được.',
              )
            } finally {
              setBusy(false)
            }
          }}
        >
          {mode === 'login' ? (
            <>
              {field('Email công vụ', 'identifier', '', 'email', true, {
                autoComplete: 'username',
              })}
              {field('Mật khẩu', 'password', '', 'password', true, {
                autoComplete: 'current-password',
              })}
              <label>
                <input type="checkbox" name="rememberMe" /> Ghi nhớ đăng nhập
              </label>
            </>
          ) : mode === 'forgot' ? (
            field('Email công vụ', 'email', '', 'email', true)
          ) : (
            <>
              {field(
                'Mã xác nhận',
                'token',
                new URLSearchParams(loc.search).get('token'),
                'text',
                true,
              )}
              {field('Mật khẩu mới', 'newPassword', '', 'password', true)}
              {field('Xác nhận mật khẩu', 'confirmPassword', '', 'password', true)}
            </>
          )}
          {message && <p role="status">{message}</p>}
          <button disabled={busy} className="primary">
            {mode === 'login'
              ? 'Đăng nhập'
              : mode === 'forgot'
                ? 'Gửi mã xác nhận'
                : 'Lưu mật khẩu'}
          </button>
          <button type="button" onClick={() => switchTo(mode === 'login' ? 'forgot' : 'login')}>
            {mode === 'login' ? 'Quên mật khẩu?' : 'Về đăng nhập'}
          </button>
        </form>
        {localDemoLogin && mode === 'login' && (
          <p className="mt-4 text-center">
            <a href={localDemoLogin}>Đăng nhập bản demo với tài khoản mẫu</a>
          </p>
        )}
      </div>
    </main>
  )
}
