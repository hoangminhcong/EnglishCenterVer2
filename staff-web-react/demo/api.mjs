import { seed, day, demoPassword, permissions, schedules } from './seed.mjs'
import { adminContent, find, check, newId } from './views.mjs'
import { manage } from './staff.mjs'
import { sales } from './sales.mjs'
import { academic } from './academic.mjs'
import { teaching } from './teaching.mjs'

const cookieName = 'ec_react_demo'
const submission =
  'Bài nộp mẫu · Đỗ Minh An\nPart 5 – Câu 1: submits. Chủ ngữ team dùng động từ số ít.\n'
function send(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  res.end(JSON.stringify(status >= 400 ? { message: data } : { data }))
}
async function bodyBuffer(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    check(size <= 6 * 1024 * 1024, 'Tệp demo tối đa 6 MB.', 413)
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}
export function demoApi() {
  const db = seed(),
    accounts = new Map(db.staff.map((u) => [u.id, demoPassword])),
    content = adminContent(db),
    sessions = new Map(),
    files = new Map(),
    replays = new Map()
  const revoke = (id) => {
    for (const [k, v] of sessions) if (v === id) sessions.delete(k)
  }
  const profile = (u) => ({
    ...u,
    portal: 'STAFF',
    accountId: u.id,
    branch: find(db.branches, u.branchId).name,
    permissions: permissions(u.role),
  })
  return async function handle(req, res, next) {
    const url = new URL(req.url, 'http://127.0.0.1'),
      method = req.method
    if (url.pathname === '/demo-submission.txt') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' })
      return res.end(submission)
    }
    if (!url.pathname.startsWith('/api/')) return next()
    try {
      check(url.pathname.startsWith('/api/v1/'), 'Phiên bản API không có trong bản demo.', 404)
      const path = url.pathname.slice(8),
        q = Object.fromEntries(url.searchParams),
        host = 'http://127.0.0.1:' + req.socket.localPort
      if (!['GET', 'HEAD'].includes(method) && req.headers.origin)
        check(
          new URL(req.headers.origin).host === req.headers.host,
          'Yêu cầu ngoài trang demo.',
          403,
        )
      const token = req.headers.cookie
        ?.split(';')
        .map((s) => s.trim())
        .find((s) => s.startsWith(cookieName + '='))
        ?.slice(cookieName.length + 1)
      const user = db.staff.find((u) => u.id === sessions.get(token) && u.status === 'ACTIVE')
      if (path === 'files' && method === 'POST') {
        check(user?.role === 'ADMIN', 'Cần đăng nhập Admin.', 403)
        const bytes = await bodyBuffer(req),
          form = await new Response(bytes, {
            headers: { 'Content-Type': req.headers['content-type'] ?? '' },
          }).formData(),
          file = form.get('file')
        check(file && typeof file.arrayBuffer === 'function' && file.size, 'Thiếu tệp tải lên.')
        if (['COURSE_THUMBNAIL', 'BRANCH_IMAGE'].includes(form.get('purpose')))
          check(
            ['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(file.type),
            'Chọn ảnh PNG, JPEG, GIF hoặc WebP.',
            415,
          )
        const fileId = newId('file')
        files.set(fileId, { type: file.type, bytes: Buffer.from(await file.arrayBuffer()) })
        return send(res, 201, { fileId })
      }
      const raw = method === 'GET' || method === 'HEAD' ? null : await bodyBuffer(req)
      let b = {}
      if (raw?.length) {
        try {
          b = JSON.parse(raw.toString())
        } catch {
          check(false, 'Yêu cầu không phải JSON.', 400)
        }
      }
      if (path === 'auth/login' && method === 'POST') {
        const u = db.staff.find((r) => r.email === String(b.identifier).trim().toLowerCase())
        check(u && accounts.get(u.id) === b.password, 'Email hoặc mật khẩu demo chưa đúng.', 401)
        check(u.status === 'ACTIVE', 'Tài khoản đang bị khóa.', 403)
        if (token) sessions.delete(token)
        const t = crypto.randomUUID()
        sessions.set(t, u.id)
        res.setHeader(
          'Set-Cookie',
          cookieName +
            '=' +
            t +
            '; HttpOnly; SameSite=Strict; Path=/api/v1' +
            (b.rememberMe ? '; Max-Age=86400' : ''),
        )
        return send(res, 200, profile(u))
      }
      if (path === 'auth/logout' && method === 'POST') {
        sessions.delete(token)
        res.setHeader(
          'Set-Cookie',
          cookieName + '=; Max-Age=0; HttpOnly; SameSite=Strict; Path=/api/v1',
        )
        return send(res, 200, {})
      }
      check(user, 'Đăng nhập bằng một trong bốn tài khoản demo.', 401)
      if (path.startsWith('files/') && method === 'GET') {
        const f = files.get(path.slice(6))
        check(f, 'Không tìm thấy tệp.', 404)
        res.writeHead(200, {
          'Content-Type': ['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(f.type)
            ? f.type
            : 'application/octet-stream',
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'private, no-store',
        })
        return res.end(f.bytes)
      }
      if (path === 'auth/me' || path === 'auth/me/profile') {
        if (method === 'PATCH' && path.endsWith('profile')) {
          check(b.phone?.trim(), 'Nhập số điện thoại.')
          user.phone = b.phone
        }
        return send(res, 200, profile(user))
      }
      if (path === 'auth/change-password' && method === 'POST') {
        check(
          accounts.get(user.id) === b.currentPassword &&
            b.newPassword?.length >= 8 &&
            b.newPassword === b.confirmPassword,
          'Kiểm tra lại mật khẩu.',
        )
        accounts.set(user.id, b.newPassword)
        return send(res, 200, {})
      }
      if (path === 'public/branches')
        return send(
          res,
          200,
          db.branches.filter((c) => c.isActive),
        )
      if (path === 'public/schedules/references') return send(res, 200, { schedules })
      const owner = path.startsWith('staff/teacher/')
        ? 'TEACHER'
        : path.startsWith('staff/academic/')
          ? 'ACADEMIC'
          : path.startsWith('staff/sales/') || path === 'registration-options'
            ? 'SALE'
            : 'ADMIN'
      const shared =
        method === 'GET' &&
        ((path === 'staff/training/center-classes' && user.role === 'SALE') ||
          (path === 'staff/courses' &&
            user.role === 'ACADEMIC' &&
            ['CURRICULUM', 'CLASS_CREATE'].includes(q.context)))
      check(user.role === owner || shared, 'Vai trò này không có quyền truy cập.', 403)
      const once = (operation) => {
        const key = req.headers['idempotency-key']
        if (!key) return operation()
        const k = [user.id, path, key].join(':'),
          previous = replays.get(k),
          fingerprint = JSON.stringify(b)
        if (previous) {
          check(previous.fingerprint === fingerprint, 'Dữ liệu yêu cầu đã thay đổi.', 409)
          return previous.result
        }
        const result = operation()
        replays.set(k, { fingerprint, result })
        return result
      }
      const context = { db, user, path, method, body: b, q, once, accounts, content, revoke }
      const result =
        owner === 'TEACHER'
          ? teaching(context)
          : owner === 'ACADEMIC'
            ? academic(context)
            : owner === 'SALE'
              ? sales(context)
              : manage(context)
      check(result !== undefined, 'Thao tác này chưa có dữ liệu mô phỏng.', 404)
      if (owner === 'TEACHER' && path === 'staff/teacher/assignments' && method === 'GET')
        for (const r of result.roster) if (r.submissionUrl) r.submissionUrl = host + r.submissionUrl
      return send(res, 200, result)
    } catch (error) {
      return send(
        res,
        error.status ?? 500,
        error.status ? error.message : 'Không đọc được dữ liệu demo.',
      )
    }
  }
}
