import { staffPages } from '../src/services/permissions/navigation.config'
import { test, expect, type Page, type Request } from '@playwright/test'
type Handler = (request: Request, path: string) => unknown
const branches = [{ id: 'branch-1', name: 'Hà Đông' }]
const baseCourse = {
  id: 'c1',
  name: 'Foundation',
  minEntryScore: 0,
  passingScore: 450,
  sessionsCount: 24,
  listedTuitionVnd: 2000000,
  status: 'ACTIVE',
  version: 3,
}
async function staff(page: Page, role: string, permissions: string[], handle: Handler) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('https://fonts.**/*', (r) => r.abort())
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request(),
      path = new URL(request.url()).pathname.replace('/api/v1', ''),
      data =
        path === '/auth/me'
          ? {
              portal: 'STAFF',
              accountId: 'staff1',
              fullName: 'Nhân sự thử nghiệm',
              role,
              permissions,
              scopeType: 'BRANCH',
            }
          : path === '/public/branches' || path === '/staff/cms/branches'
            ? { items: branches }
            : handle(request, path)
    if (data === undefined)
      return route.fulfill({
        status: 404,
        json: { message: 'Không có dữ liệu kiểm thử cho ' + path },
      })
    return route.fulfill({ json: { data } })
  })
  return errors
}
test('Admin tạo tài khoản đúng bảy trường và khóa tài khoản học viên', async ({ page }) => {
  let payload: unknown, lock: unknown
  const errors = await staff(
    page,
    'ADMIN',
    ['accounts.view', 'accounts.create', 'accounts.lock'],
    (r, path) => {
      if (path === '/staff/users' && r.method() === 'POST') {
        payload = r.postDataJSON()
        return { id: 'new' }
      }
      if (path === '/staff/users') return { items: [] }
      if (path === '/staff/roles')
        return { roles: ['ADMIN', 'SALE', 'ACADEMIC', 'TEACHER'], scopeTypes: ['OWN', 'BRANCH'] }
      if (path === '/staff/student-accounts')
        return { items: [{ accountId: 's1', status: 'ACTIVE', fullName: 'Trần An', version: 2 }] }
      if (path === '/staff/student-accounts/s1/status') {
        lock = r.postDataJSON()
        return { status: 'LOCKED' }
      }
    },
  )
  await page.goto('/accounts')
  await page.getByRole('button', { name: '+ Tạo tài khoản', exact: true }).click()
  const d = page.getByRole('dialog')
  await d.getByLabel('Họ và tên').fill('Nguyễn Thu')
  await d.getByLabel('Số điện thoại').fill('0901234567')
  await d.getByLabel('Email').fill('thu@example.test')
  await d.getByLabel('Mật khẩu').fill('Thu123456!')
  await d.getByLabel('Cơ sở').selectOption('branch-1')
  await d.getByLabel('Vai trò').selectOption('SALE')
  await d.getByLabel('Phạm vi').selectOption('OWN')
  await d.getByRole('button', { name: 'Tạo tài khoản', exact: true }).click()
  await expect
    .poll(() => payload)
    .toEqual({
      fullName: 'Nguyễn Thu',
      phone: '0901234567',
      email: 'thu@example.test',
      branchId: 'branch-1',
      role: 'SALE',
      scopeType: 'OWN',
      password: 'Thu123456!',
    })
  await page.getByRole('button', { name: 'Học viên', exact: true }).click()
  await page.getByRole('button', { name: 'Xem', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Chi tiết tài khoản học viên' })).toContainText(
    'Trần An',
  )
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Khóa', exact: true }).click()
  await d.getByLabel('Lý do').fill('Theo yêu cầu')
  await d.getByRole('button', { name: 'Xác nhận' }).click()
  await expect.poll(() => lock).toEqual({ status: 'LOCKED', reason: 'Theo yêu cầu', version: 2 })
  expect(errors).toEqual([])
})
test('Admin sửa khóa giữ nguyên ngưỡng và đổi thứ tự combo', async ({ page }) => {
  let updated: Record<string, unknown> | undefined, combo: Record<string, unknown> | undefined
  const errors = await staff(page, 'ADMIN', ['courses.view', 'courses.update'], (r, path) => {
    if (path === '/staff/courses')
      return { items: [baseCourse, { ...baseCourse, id: 'c2', name: 'Advanced' }] }
    if (path === '/staff/courses/c1') {
      updated = r.postDataJSON()
      return {}
    }
    if (path === '/staff/course-combos')
      return {
        items: [
          {
            id: 'k',
            name: 'Lộ trình',
            firstCourseId: 'c1',
            priceVnd: 6000000,
            status: 'ACTIVE',
            orderedCourses: [baseCourse],
          },
        ],
      }
    if (path === '/staff/course-combos/k') {
      if (r.method() === 'PUT') combo = r.postDataJSON()
      return {
        id: 'k',
        name: 'Lộ trình',
        courseIds: ['c1', 'c2'],
        priceVnd: 6000000,
        status: 'ACTIVE',
        version: 5,
      }
    }
  })
  await page.goto('/courses')
  await page.getByRole('row').filter({ hasText: 'Foundation' }).getByText('Sửa').click()
  const d = page.getByRole('dialog')
  await expect(d.getByLabel('Điểm đầu vào')).toHaveAttribute('readonly', '')
  await expect(d.getByLabel('Điểm đầu ra')).toHaveAttribute('readonly', '')
  await d.getByLabel('Tổng số buổi').fill('30')
  await d.getByRole('button', { name: 'Lưu thay đổi' }).click()
  await expect.poll(() => updated?.sessionsCount).toBe(30)
  expect(updated).not.toHaveProperty('passingScore')
  await page.getByRole('button', { name: 'Combo khóa học', exact: true }).click()
  const bundle = page
    .getByRole('row')
    .filter({ has: page.getByRole('cell', { name: 'Lộ trình', exact: true }) })
  await bundle.getByRole('button', { name: 'Sửa', exact: true }).click()
  await d.getByRole('button', { name: 'Đưa lên' }).last().click()
  await d.getByRole('button', { name: 'Lưu thay đổi' }).click()
  await expect.poll(() => combo?.courseIds).toEqual(['c2', 'c1'])
  expect(combo?.version).toBe(5)
  expect(errors).toEqual([])
})
test('Sale đăng ký combo bằng lớp của khóa đầu và xác nhận sau khi xem trước', async ({ page }) => {
  let registered: unknown,
    token = ''
  await staff(
    page,
    'SALE',
    ['sales.registrations.create', 'sales.registrations.view'],
    (r, path) => {
      if (path === '/staff/sales/leads')
        return { items: [{ leadId: 'lead', fullName: 'Lê An', email: 'an@example.test' }] }
      if (path === '/registration-options')
        return {
          products: [{ comboId: 'bundle', name: 'Foundation + Advanced' }],
          orderedCourses: [baseCourse],
          firstCourseId: 'c1',
        }
      if (path === '/staff/training/center-classes')
        return new URL(r.url()).searchParams.get('courseId') === 'c1'
          ? { items: [{ classId: 'a', code: 'EC-01', teacher: 'Cô Minh' }] }
          : { items: [] }
      if (path === '/staff/sales/registrations/preview')
        return { entryTestScore: 350, minEntryScore: 350, commitment: 'VALID', offerVersion: 9 }
      if (path === '/staff/sales/registrations') {
        if (r.method() === 'POST') {
          registered = r.postDataJSON()
          token = r.headers()['idempotency-key']
        }
        return { items: [] }
      }
    },
  )
  await page.goto('/sales/registrations/new')
  await page.getByRole('cell', { name: 'an@example.test', exact: true }).click()
  await expect(page.getByRole('radio', { name: 'Chọn học viên Lê An' })).toBeChecked()
  const next = page.getByRole('button', { name: 'Tiếp tục' })
  await next.click()
  await page.getByLabel('Hình thức đăng ký').selectOption('COMBO')
  await page.getByLabel('Các combo').selectOption('bundle')
  await next.click()
  await page.getByRole('cell', { name: 'Cô Minh', exact: true }).click()
  await expect(page.getByRole('radio', { name: 'Chọn lớp EC-01' })).toBeChecked()
  await next.click()
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click()
  await expect
    .poll(() => registered)
    .toMatchObject({ leadId: 'lead', comboId: 'bundle', classId: 'a', offerVersion: 9 })
  expect(token).toBeTruthy()
})
test('Giáo vụ duyệt bảo lưu và chỉ xếp lớp sau khi kiểm tra', async ({ page }) => {
  let confirmed: unknown, approved: unknown
  const errors = await staff(
    page,
    'ACADEMIC',
    ['students.view', 'class-placement.assign', 'student-status.manage'],
    (r, path) => {
      if (path === '/staff/academic/placement-queue')
        return {
          items: [
            {
              queueId: 'q1',
              fullName: 'Hồ An',
              type: 'HOLD',
              requestId: 'req',
              canApprove: true,
              version: 1,
            },
            { queueId: 'q2', fullName: 'Lê Mai', type: 'CONTINUE', canPlace: true },
          ],
        }
      if (path === '/staff/academic/student-requests/req/status') {
        approved = r.postDataJSON()
        return {}
      }
      if (path === '/staff/academic/classes')
        return { items: [{ classId: 'c', code: 'Lớp 01', branch: 'Kim Mã' }] }
      if (path === '/staff/courses') return { items: [baseCourse] }
      if (path === '/staff/academic/placement-preview') return { feeVnd: 0, version: 4 }
      if (path === '/staff/academic/placement-confirm') {
        confirmed = r.postDataJSON()
        return {}
      }
    },
  )
  await page.goto('/academic/students')
  await page.getByRole('button', { name: 'Duyệt bảo lưu' }).click()
  await page.getByRole('button', { name: 'Xác nhận' }).click()
  await expect.poll(() => approved).toMatchObject({ decision: 'APPROVE_HOLD' })
  await page.getByRole('button', { name: 'Xếp lớp', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('cell', { name: 'Kim Mã', exact: true }).click()
  await expect(dialog.getByRole('radio', { name: 'Chọn lớp Lớp 01' })).toBeChecked()
  await dialog.getByRole('button', { name: 'Kiểm tra' }).click()
  await expect(dialog.getByText('Học phí')).toBeVisible()
  expect(confirmed).toBeUndefined()
  await dialog.getByRole('button', { name: 'Đăng ký' }).click()
  await expect.poll(() => confirmed).toEqual({ queueId: 'q2', targetClassId: 'c', version: 4 })
  expect(errors).toEqual([])
})
test('Giảng viên lưu điểm danh theo buổi và bị chặn khi vào URL Admin', async ({ page }) => {
  let saved: unknown
  const errors = await staff(
    page,
    'TEACHER',
    ['attendance.view', 'attendance.update'],
    (r, path) => {
      if (path === '/staff/teacher/classes') return [{ classId: 'c', code: 'EC01' }]
      if (path === '/staff/teacher/teaching-plans')
        return [{ sessionId: 's', sessionNumber: 1, date: '2026-12-01' }]
      if (path === '/staff/teacher/attendance/s')
        return { entries: [{ studentId: 'p', fullName: 'An', version: 2 }] }
      if (path === '/staff/teacher/attendance') {
        saved = r.postDataJSON()
        return {}
      }
    },
  )
  await page.goto('/teacher/attendance')
  await page.getByLabel('Lớp', { exact: true }).selectOption('c')
  await page.getByLabel('Buổi học').selectOption('s')
  await page.getByRole('radio', { name: 'Đi muộn' }).check()
  await page.getByLabel('Ghi chú An').fill('10 phút')
  await page.getByRole('button', { name: 'Lưu cập nhật điểm danh' }).click()
  await expect
    .poll(() => saved)
    .toEqual({
      sessionId: 's',
      entries: [{ studentId: 'p', status: 'Late', note: '10 phút', version: 2 }],
    })
  await page.goto('/accounts')
  await expect(page.getByRole('alert')).toContainText('chưa được cấp quyền')
  expect(errors).toEqual([])
})

test('Trang phát triển chỉ đường sang bản demo khi máy chủ trả 502', async ({ page }) => {
  await page.route('https://fonts.**/*', (route) => route.abort())
  await page.route('**/api/v1/auth/**', (route) => route.fulfill({ status: 502, body: '' }))
  await page.goto('/login')
  const demo = page.getByRole('link', { name: 'Đăng nhập bản demo với tài khoản mẫu' })
  await expect(demo).toHaveAttribute(
    'href',
    'http://127.0.0.1:' + (process.env.STAFF_DEMO_PORT || '5195') + '/login',
  )
  await page.getByLabel('Email công vụ').fill('sale@ec.test')
  await page.getByLabel(/^Mật khẩu/).fill('Demo@12345')
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Chưa kết nối được máy chủ nhân sự')
})

test('Đăng nhập nhân sự đi thẳng đến vai trò được cấp', async ({ page }) => {
  await page.route('https://fonts.**/*', (r) => r.abort())
  let signed = false,
    submitted: unknown
  await page.route('**/api/v1/**', async (route) => {
    const r = route.request(),
      path = new URL(r.url()).pathname,
      session = {
        accountId: 'staff-1',
        portal: 'STAFF',
        role: 'SALE',
        permissions: ['sales.dashboard.view'],
        scopeType: 'OWN',
      }
    if (path.endsWith('/auth/login')) {
      signed = true
      submitted = r.postDataJSON()
      return route.fulfill({ json: { data: session } })
    }
    if (path.endsWith('/auth/me'))
      return route.fulfill(
        signed ? { json: { data: session } } : { status: 401, json: { message: 'Chưa đăng nhập' } },
      )
    return route.fulfill({ json: { data: { items: [] } } })
  })
  await page.goto('/login')
  await page.getByLabel('Email công vụ').fill('sale@example.test')
  await page.getByLabel(/^Mật khẩu/).fill('StaffPass1')
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await expect(page).toHaveURL(/sales\/dashboard$/)
  expect(submitted).toMatchObject({ identifier: 'sale@example.test', password: 'StaffPass1' })
})
test('Ảnh khóa học được tải trước khi tạo khóa', async ({ page }) => {
  let uploaded = false,
    created: unknown
  await staff(page, 'ADMIN', ['courses.view', 'courses.create'], (r, path) => {
    if (path === '/files') {
      uploaded = r.headers()['content-type'].includes('multipart/form-data')
      return { fileId: 'image1' }
    }
    if (path === '/staff/courses') {
      if (r.method() === 'POST') created = r.postDataJSON()
      return { items: [] }
    }
  })
  await page.goto('/courses')
  await page.getByRole('button', { name: '+ Thêm khóa học' }).click()
  const d = page.getByRole('dialog')
  await d.getByLabel('Tên khóa học').fill('Foundation')
  await d.getByLabel('Điểm đầu vào').fill('0')
  await d.getByLabel('Điểm đầu ra').fill('450')
  await d.getByLabel('Tổng số buổi').fill('24')
  await d.getByLabel('Ảnh đại diện').setInputFiles({
    name: 'cover.png',
    mimeType: 'image/png',
    buffer: Buffer.from('image-fixture'),
  })
  await d.getByRole('button', { name: 'Tạo khóa học' }).click()
  await expect
    .poll(() => created)
    .toMatchObject({
      name: 'Foundation',
      minEntryScore: 0,
      passingScore: 450,
      thumbnailFileId: 'image1',
    })
  expect(uploaded).toBe(true)
})
test('Bảng điểm giữ lớp đã chọn và lưu đúng kỳ thi khi chuyển tab', async ({ page }) => {
  let created: unknown
  await staff(page, 'TEACHER', ['grades.view', 'grades.create'], (request, path) => {
    if (path === '/staff/teacher/classes') {
      return [
        { classId: 'one', code: 'EC01' },
        { classId: 'two', code: 'EC02' },
      ]
    }
    if (path !== '/staff/teacher/grades') return
    if (request.method() === 'POST') {
      created = request.postDataJSON()
      return { gradeId: 'grade-final' }
    }
    const query = new URL(request.url()).searchParams
    const totalScore = query.get('category') === 'MID' ? 625 : 750
    return { rows: [{ enrollmentId: 'enrolled', fullName: 'Mai An', totalScore }] }
  })
  await page.goto('/teacher/gradebook')
  const picker = page.getByLabel('Lớp', { exact: true })
  await picker.selectOption('two')
  await expect(page.getByRole('table')).toHaveCount(1)
  await expect(page.getByRole('cell', { name: '625' })).toBeVisible()
  await page.getByRole('button', { name: 'Final Test' }).click()
  await expect(picker).toHaveValue('two')
  await expect(page.getByRole('cell', { name: '750' })).toBeVisible()
  await expect(page.getByRole('cell', { name: '625' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Sửa' }).click()
  const dialog = page.getByRole('dialog', { name: 'Điểm Final Test' })
  for (const input of await dialog.getByRole('spinbutton').all()) await input.fill('1')
  await dialog.getByRole('button', { name: 'Lưu thay đổi' }).click()
  await expect.poll(() => created).toMatchObject({ classId: 'two', category: 'FINAL' })
  await page.getByRole('button', { name: 'Middle Test' }).click()
  await expect(page.getByRole('cell', { name: '625' })).toBeVisible()
})

test('Giảng viên giao BTVN có chữ gắn link và chấm theo học viên', async ({ page }) => {
  let assignment: unknown, grade: unknown
  await staff(
    page,
    'TEACHER',
    ['assignments.view', 'assignments.create', 'assignments.grade'],
    (r, path) => {
      if (path === '/staff/teacher/classes') return [{ classId: 'c', code: 'EC01' }]
      if (path === '/staff/teacher/assignments') {
        if (r.method() === 'POST') {
          assignment = r.postDataJSON()
          return { assignmentId: 'a' }
        }
        return {
          assignments: [{ assignmentId: 'a', assignmentNumber: 1 }],
          roster: [
            {
              enrollmentId: 'e',
              fullName: 'An',
              submissionUrl: 'https://example.test/bai',
              version: 3,
            },
          ],
        }
      }
      if (path.endsWith('/grades/e')) {
        grade = r.postDataJSON()
        return {}
      }
    },
  )
  await page.goto('/teacher/assignments')
  await page.getByLabel('Lớp', { exact: true }).selectOption('c')
  await page.getByRole('button', { name: 'Thêm bài tập', exact: true }).click()
  const d = page.getByRole('dialog')
  await d.getByLabel('Số thứ tự').fill('1')
  await expect(d.getByLabel('Nội dung bài tập')).toHaveCSS('min-height', '250px')
  await d.getByLabel('Nội dung bài tập').fill('Đọc tài liệu ')
  await d.getByRole('button', { name: 'Chèn liên kết' }).click()
  await d.getByLabel('Cụm từ').fill('Đề bài')
  await d.getByLabel('Liên kết', { exact: true }).fill('https://example.test/de')
  await d.getByRole('button', { name: 'Chèn', exact: true }).click()
  await d.getByRole('button', { name: 'Giao bài' }).click()
  await expect
    .poll(() => assignment)
    .toMatchObject({
      classId: 'c',
      assignmentNumber: 1,
      richContent: expect.stringContaining('<a href="https://example.test/de">Đề bài</a>'),
    })
  await page.getByLabel('Trạng thái BTVN').selectOption('PASS')
  await page.getByLabel('Nhận xét').fill('Đủ bài')
  await page.getByRole('button', { name: 'Lưu', exact: true }).click()
  await expect.poll(() => grade).toEqual({ gradeStatus: 'PASS', comment: 'Đủ bài', version: 3 })
})

for (const role of ['ADMIN', 'SALES', 'TEACHER', 'ACADEMIC'] as const) {
  test('Menu và các màn chính của ' + role, async ({ page }) => {
    const menu = staffPages.filter(
        (p) => p.role === role && !p.path.includes(':') && p.path !== '/accounts/roles',
      ),
      errors = await staff(
        page,
        role,
        menu.map((p) => p.permission),
        (_request, path) => {
          if (path.endsWith('/dashboard/overview')) return { counts: { staffAccounts: 4 } }
          if (path.endsWith('/cms/center-info'))
            return {
              name: 'English Center',
              slogan: '',
              intro: '',
              hotline: '',
              email: '',
              address: '',
              workingHours: [],
              social: {},
              copyrightText: '',
            }
          if (path.endsWith('/reports/summary')) return {}
          if (path === '/auth/me/profile') return { fullName: 'Nhân sự thử nghiệm' }
          return { items: [], roles: [], sessions: [], assignments: [], rows: [], products: [] }
        },
      )
    await page.goto('/')
    const nav = page.getByRole('navigation', { name: 'Điều hướng nghiệp vụ theo vai trò' })
    await expect(nav.getByRole('link')).toHaveCount(menu.length)
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toHaveCount(role === 'ADMIN' ? 1 : 0)
    await expect(page.getByText('English Center – Cổng Quản trị & Vận hành', { exact: true })).toHaveCount(role === 'ADMIN' ? 1 : 0)
    if (role === 'SALES') await expect(nav.getByRole('link', { name: 'Khách hàng', exact: true })).toBeVisible()
    await expect(page.locator('aside').getByText('Tài khoản của tôi')).toHaveCount(0)
    await page.getByRole('button', { name: /^Tài khoản / }).click()
    await expect(page.getByRole('link', { name: 'Thông tin tài khoản' })).toHaveAttribute(
      'href',
      '/profile',
    )
    await page.getByRole('link', { name: 'Đổi mật khẩu' }).click()
    await expect(page.getByLabel('Mật khẩu hiện tại')).toBeVisible()
    for (const item of menu) {
      await nav.getByRole('link', { name: item.title, exact: true }).click()
      await expect(page).toHaveURL(new RegExp(item.path + '$'))
      await expect(page.locator('main h1, main h2').first()).toBeVisible()
      if (role !== 'ADMIN') await expect(page.locator('main h1')).toHaveCSS('width', '1px')
      await expect(page.getByText('Unexpected Application Error!')).toHaveCount(0)
    }
    expect(errors).toEqual([])
    if (role === 'TEACHER') {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.getByRole('button', { name: 'Mở menu' }).click()
      await nav.getByRole('link', { name: 'Điểm danh', exact: true }).click()
      await expect(page.getByRole('heading', { name: 'Điểm danh' })).toBeVisible()
    }
  })
}
