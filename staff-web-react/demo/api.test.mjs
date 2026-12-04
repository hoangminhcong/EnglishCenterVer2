import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { demoApi } from './api.mjs'
import { demoPassword } from './seed.mjs'
test('Bốn tài khoản dùng chung ghi danh và phân công của trung tâm mẫu', async (t) => {
  const handle = demoApi(),
    server = createServer((req, res) =>
      handle(req, res, () => {
        res.writeHead(404)
        res.end()
      }),
    )
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => new Promise((resolve) => server.close(resolve)))
  const base = 'http://127.0.0.1:' + server.address().port + '/api/v1/'
  async function login(name) {
    const r = await fetch(base + 'auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: name + '@ec.test', password: demoPassword }),
    })
    assert.equal(r.status, 200)
    const cookie = r.headers.get('set-cookie').split(';')[0]
    return async function api(path, method = 'GET', body, extra = {}) {
      const res = await fetch(base + path, {
        method,
        headers: { Cookie: cookie, 'Content-Type': 'application/json', ...extra },
        body: body ? JSON.stringify(body) : undefined,
      })
      const parsed = await res.json()
      assert.equal(res.status, 200, path + ' ' + JSON.stringify(parsed))
      return parsed.data
    }
  }
  const admin = await login('admin'),
    sale = await login('sale'),
    teacher = await login('giangvien'),
    academic = await login('giaovu')
  assert.equal((await admin('staff/users')).items.length, 4)
  assert.equal((await admin('staff/student-accounts')).items.length, 6)
  const selection = { leadId: 'ha', kind: 'COMBO', comboId: 'combo-650', classId: 'f01' }
  const preview = await sale('staff/sales/registrations/preview', 'POST', selection)
  const register = () =>
    sale(
      'staff/sales/registrations',
      'POST',
      { ...selection, offerVersion: preview.offerVersion },
      { 'Idempotency-Key': 'demo-repeat' },
    )
  const added = await register()
  assert.equal((await register()).registrationId, added.registrationId)
  assert.ok(
    (await academic('staff/academic/students?q=Thu%20Ha')).items.some(
      (r) => r.classCode === 'FD-01',
    ),
  )
  const attendance = await teacher('staff/teacher/attendance/f01-s1')
  assert.equal(attendance.entries.filter((r) => r.fullName === 'Nguyễn Thu Hà').length, 1)
  const newRequest = await teacher('staff/teacher/teaching-requests', 'POST', { classId: 'p02' })
  const approval = (await academic('staff/academic/classes?tab=APPROVAL')).find(
    (r) => r.applicationId === newRequest.id,
  )
  await academic('staff/academic/classes/p02/approve', 'POST', {
    applicationId: approval.applicationId,
    version: approval.version,
  })
  assert.ok((await teacher('staff/teacher/classes')).items.some((c) => c.code === 'BP-02'))
  const row = (await admin('staff/student-accounts?q=thu%20ha')).items[0]
  await admin('staff/student-accounts/' + row.accountId + '/status', 'PATCH', {
    reason: 'Kiểm tra bản mẫu',
    status: 'LOCKED',
    version: row.version,
  })
  assert.equal((await admin('staff/student-accounts?q=thu%20ha')).items[0].status, 'LOCKED')
  const locked = await fetch(base + 'auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: 'admin@ec.test', password: 'sai' }),
  })
  assert.equal(locked.status, 401)
})
