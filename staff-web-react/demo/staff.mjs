import { day, roles, permissions } from './seed.mjs'
import {
  find,
  check,
  change,
  newId,
  list,
  classView,
  comboView,
  enrollmentView,
  inMonth,
} from './views.mjs'
export function manage({ db, user, path, method, body: b, q, accounts, files, content, revoke }) {
  const [area, section, id, op] = path.split('/')
  if (area !== 'staff') return
  const staffView = (r) => ({ ...r, accountId: r.id, branch: find(db.branches, r.branchId).name })
  const audit = (id, action, reason = '') =>
    db.audit.unshift({
      id: newId('log'),
      actorId: user.id,
      actorName: user.fullName,
      accountId: id,
      action,
      reason,
      occurredAt: new Date().toISOString(),
    })
  if (section === 'roles' && method === 'GET')
    return {
      roles: Object.entries(roles).map(([code, name]) => ({
        code,
        name,
        scopeTypes: ['OWN', 'BRANCH', 'ALL'],
        permissions: permissions(code),
      })),
      scopeTypes: ['OWN', 'TEAM', 'BRANCH', 'ALL'],
    }
  if (section === 'users') {
    if (id === 'audit-logs' && method === 'GET') return list(db.audit, q, [], ['accountId'])
    if (!id && method === 'GET')
      return list(db.staff.map(staffView), q, ['fullName', 'email', 'phone'], ['role', 'status'])
    if ((!id && method === 'POST') || (id && !op && method === 'PATCH')) {
      const current = id ? find(db.staff, id) : null
      check(
        b.fullName?.trim() &&
          b.phone &&
          b.email?.trim() &&
          Object.hasOwn(roles, b.role) &&
          ['OWN', 'TEAM', 'BRANCH', 'ALL'].includes(b.scopeType),
        'Thiếu thông tin nhân sự.',
      )
      find(db.branches, b.branchId)
      const email = b.email.trim().toLowerCase()
      check(!db.staff.some((r) => r.id !== id && r.email === email), 'Email đã được sử dụng.', 409)
      const fields = {
        fullName: b.fullName.trim(),
        email,
        phone: b.phone,
        branchId: b.branchId,
        role: b.role,
        scopeType: b.scopeType,
      }
      if (current) {
        change(current, fields, b.version)
        audit(id, 'Sửa nhân sự')
        return staffView(current)
      }
      check(b.password?.length >= 8, 'Mật khẩu cần ít nhất 8 ký tự.')
      const row = { ...fields, id: newId('staff'), status: 'ACTIVE', version: 1 }
      accounts.set(row.id, b.password)
      db.staff.push(row)
      audit(row.id, 'Tạo nhân sự')
      return staffView(row)
    }
    const row = find(db.staff, id)
    if (method === 'GET' && !op) return staffView(row)
    if (method === 'POST' && ['lock', 'unlock', 'password-reset'].includes(op)) {
      if (op === 'password-reset') {
        check(b.newPassword?.length >= 8 && b.reason?.trim(), 'Nhập mật khẩu mới và lý do.')
        accounts.set(id, b.newPassword)
        revoke(id)
      } else {
        check(op !== 'lock' || id !== user.id, 'Bạn đang dùng tài khoản này.', 409)
        change(row, { status: op === 'lock' ? 'LOCKED' : 'ACTIVE' })
        if (op === 'lock') revoke(id)
      }
      audit(id, op, b.reason)
      return staffView(row)
    }
  }
  if (section === 'student-accounts') {
    if (method === 'GET' && !id)
      return list(
        db.studentAccounts,
        q,
        ['fullName', 'studentCode', 'username', 'email'],
        ['status'],
      )
    if (method === 'PATCH' && op === 'status') {
      check(
        ['ACTIVE', 'LOCKED'].includes(b.status) && b.reason?.trim(),
        'Cần lý do và trạng thái hợp lệ.',
      )
      const row = change(find(db.studentAccounts, id, 'accountId'), { status: b.status }, b.version)
      audit(id, 'Đổi trạng thái học viên', b.reason)
      return row
    }
  }
  if (section === 'courses' || section === 'course-combos') {
    const combo = section === 'course-combos',
      items = combo ? db.combos : db.courses,
      view = (r) => (combo ? comboView(db, r) : r)
    if (method === 'GET') {
      if (id) return view(find(items, id))
      return list(
        items.filter((r) => q.context !== 'CLASS_CREATE' || r.status === 'ACTIVE').map(view),
        q,
        ['name'],
        ['status'],
      )
    }
    if (['POST', 'PUT'].includes(method)) {
      const old = id ? find(items, id) : null
      if (combo) {
        check(
          b.courseIds?.length >= 2 && new Set(b.courseIds).size === b.courseIds.length,
          'Chọn ít nhất hai khóa khác nhau.',
        )
        b.courseIds.forEach((i) => find(db.courses, i))
        check(
          b.name?.trim() && Number.isFinite(b.priceVnd) && b.priceVnd >= 0,
          'Tên hoặc giá chưa hợp lệ.',
        )
      } else {
        check(Number.isInteger(b.sessionsCount) && b.sessionsCount > 0, 'Số buổi không hợp lệ.')
        if (!old)
          check(
            b.name?.trim() &&
              [b.minEntryScore, b.passingScore].every(
                (n) => Number.isInteger(n) && n >= 0 && n <= 990,
              ),
            'Tên khóa hoặc ngưỡng điểm không hợp lệ.',
          )
        else
          for (const k of ['name', 'minEntryScore', 'passingScore'])
            check(!(k in b) || b[k] === old[k], 'Trường này cố định sau khi tạo.', 409)
      }
      if (old) return view(change(old, { ...b, id: old.id }, b.version))
      const item = {
        ...b,
        id: newId(combo ? 'combo' : 'course'),
        status: combo ? (b.status ?? 'ACTIVE') : 'DRAFT',
        version: 1,
      }
      items.push(item)
      return view(item)
    }
  }
  if (path === 'staff/cms/branches' && method === 'GET')
    return list(db.branches, q, ['name', 'address'], ['isActive'])
  if (path.startsWith('staff/cms/branches') && ['POST', 'PUT'].includes(method)) {
    check(b.name && b.address && b.googleMapsUrl, 'Thiếu thông tin cơ sở.')
    if (op) return change(find(db.branches, op), b)
    const branch = { ...b, id: newId('branch'), version: 1 }
    db.branches.push(branch)
    return branch
  }
  if (section === 'training' && method === 'GET')
    return classList(db, q).map((c) =>
      id === 'public-schedules'
        ? {
            ...c,
            status: c.recruitmentStatus === 'OPEN' ? 'open' : 'started',
            enrolledStudents: c.occupancy,
            maxStudents: c.capacity,
            studyDays: c.schedule,
          }
        : c,
    )
  const active = db.enrollments.filter((e) => e.status === 'ENROLLED'),
    counts = {
      staffAccounts: db.staff.length,
      studentAccounts: db.studentAccounts.length,
      enrollments: active.length,
      classes: db.classes.length,
      activeCourses: db.courses.filter((c) => c.status === 'ACTIVE').length,
      activeCombos: db.combos.filter((c) => c.status === 'ACTIVE').length,
    }
  if (path === 'staff/dashboard/overview') {
    const current = new Date(day() + 'T12:00:00Z')
    const months = Array.from({ length: 6 }, (_, i) => {
      const date = new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() - 5 + i, 1))
      const key = date.toISOString().slice(0, 7)
      const entries = active.filter((e) => e.registeredAt.startsWith(key))
      const tuition = entries.reduce((sum, e) => {
        const courseId = find(db.classes, e.classId).courseId
        return (
          sum +
          (e.tuitionVnd ??
            (e.comboId
              ? find(db.combos, e.comboId).priceVnd
              : find(db.courses, courseId).listedTuitionVnd) ??
            0)
        )
      }, 0)
      return { label: 'T' + (date.getUTCMonth() + 1), students: entries.length, tuition }
    })
    return {
      counts,
      monthlyEnrollments6M: months.map((m) => ({ label: m.label, value: m.students })),
      monthlyRevenueMln6M: months.map((m) => ({
        label: m.label,
        value: m.tuition / 1e6,
        formattedValue: m.tuition.toLocaleString('vi-VN') + ' ₫',
      })),
      studentsByCourse: db.courses
        .map((course, i) => ({
          label: course.name,
          value: new Set(
            active
              .filter((e) => find(db.classes, e.classId).courseId === course.id)
              .map((e) => e.leadId),
          ).size,
          color: ['#277fbc', '#70b9db', '#76aaa0', '#8f9fb9'][i % 4],
        }))
        .filter((c) => c.value),
      classStatusBreakdown: [
        ['TEACHING', 'Đang dạy', 'success'],
        ['UPCOMING', 'Sắp khai giảng', 'info'],
        ['COMPLETED', 'Hoàn thành', 'neutral'],
      ].map(([status, statusLabel, tone]) => ({
        statusLabel,
        tone,
        count: db.classes.filter((c) => c.teachingStatus === status).length,
      })),
    }
  }
  if (section === 'reports' && method === 'GET') {
    const selected = active
      .map((e) => enrollmentView(db, e))
      .filter(
        (e) =>
          (!q.branchId || e.branchId === q.branchId) &&
          (!q.from || e.registeredAt >= q.from) &&
          (!q.to || e.registeredAt <= q.to),
      )
    const lineItems = selected
      .map((e) => ({
        id: e.id,
        date: e.registeredAt,
        productName: e.productName,
        feeType: 'ENROLLMENT',
        amountVnd:
          e.tuitionVnd ??
          (e.comboId
            ? find(db.combos, e.comboId).priceVnd
            : find(db.courses, e.courseId).listedTuitionVnd),
      }))
      .filter((r) => !q.feeType || r.feeType === q.feeType)
    const amount = lineItems.reduce((n, r) => n + r.amountVnd, 0)
    return id === 'course-revenue'
      ? { lineItems, currency: 'VND', totals: { total: amount } }
      : {
          enrollmentTrend6M: [{ label: day().slice(0, 7), value: selected.length }],
          revenueByMonth6M: [
            {
              label: day().slice(0, 7),
              value: amount / 1e6,
              formattedValue: amount.toLocaleString('vi-VN') + ' ₫',
            },
          ],
          attendanceByBranch: [],
          topTestsTable: [],
          testOnlineAttemptsByCollection: [],
        }
  }
  if (method === 'GET' && section !== 'teacher' && section !== 'academic' && section !== 'sales') {
    const key = path.slice(6)
    if (Object.hasOwn(content, key)) return content[key]
    const slash = key.lastIndexOf('/'),
      items = content[key.slice(0, slash)]
    if (Array.isArray(items)) return find(items, key.slice(slash + 1))
  }
}
export function classList(db, q) {
  const records = db.classes
    .map((c) => classView(db, c))
    .filter(
      (c) =>
        (!q.scheduleId ||
          c.scheduleId === q.scheduleId ||
          c.scheduleId.startsWith(q.scheduleId + '-') ||
          c.timeSlot.includes(q.scheduleId)) &&
        inMonth(c.startDate, q) &&
        (q.availableOnly !== 'true' ||
          (c.recruitmentStatus === 'OPEN' &&
            c.approvalStatus === 'APPROVED' &&
            c.occupancy < c.capacity)),
    )
  return list(
    records,
    q,
    ['code', 'courseName'],
    ['courseId', 'branchId', 'recruitmentStatus', 'teachingStatus'],
  ).items
}
