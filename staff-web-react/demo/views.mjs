import { day, schedules } from './seed.mjs'
export function check(ok, message, status = 422) {
  if (!ok) throw Object.assign(new Error(message), { status })
}
export function find(items, id, key = 'id') {
  const item = items.find((v) => v[key] === id)
  check(item, 'Không tìm thấy bản ghi trong dữ liệu thử.', 404)
  return item
}
export const newId = (prefix) => prefix + '-' + crypto.randomUUID()
export function change(row, fields, version) {
  if (version != null) check(row.version === version, 'Dữ liệu vừa thay đổi. Vui lòng mở lại.', 409)
  Object.assign(row, fields, { version: (row.version ?? 0) + 1 })
  return row
}
export const fold = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
export function list(items, q, keys = ['name', 'fullName', 'email', 'code'], filters = []) {
  const filtered = items.filter(
    (row) =>
      (!q.q || keys.some((k) => fold(row[k]).includes(fold(q.q)))) &&
      filters.every((k) => !q[k] || String(row[k]) === q[k]),
  )
  const size = Math.max(1, Number(q.pageSize) || filtered.length || 1),
    offset = Math.max(0, (Number(q.page) || 1) - 1) * size
  return {
    items: filtered.slice(offset, offset + size),
    filteredTotal: filtered.length,
    total: items.length,
  }
}
export function inMonth(date, q) {
  return (
    (!q.month || Number(date.slice(5, 7)) === Number(q.month)) &&
    (!q.year || Number(date.slice(0, 4)) === Number(q.year))
  )
}
export function comboView(db, c) {
  const orderedCourses = c.courseIds.map((id) => find(db.courses, id))
  return { ...c, comboId: c.id, orderedCourses, firstCourseId: c.courseIds[0] }
}
export function classView(db, c) {
  const course = find(db.courses, c.courseId),
    branch = find(db.branches, c.branchId),
    teacher = db.staff.find((u) => u.id === c.teacherId)
  const occupancy = db.enrollments.filter(
    (e) => e.classId === c.id && e.status === 'ENROLLED',
  ).length
  const shift = schedules.find((s) => s.scheduleId === c.scheduleId)?.label ?? c.scheduleId
  return {
    ...c,
    classId: c.id,
    classCode: c.code,
    courseName: course.name,
    course: course.name,
    branch: branch.name,
    branchName: branch.name,
    teacher: teacher?.fullName ?? '',
    teacherName: teacher?.fullName ?? '',
    roomLabel: c.room,
    occupancy,
    enrolledCount: occupancy,
    maxCapacity: c.capacity,
    studyMode: 'Offline',
    schedule: shift,
    timeSlot: shift,
    startsOn: c.startDate,
    totalSessions: course.sessionsCount,
    completedSessions: c.teachingStatus === 'COMPLETED' ? course.sessionsCount : 2,
    canApprove: c.approvalStatus !== 'APPROVED',
    isPublished: c.approvalStatus === 'APPROVED',
  }
}
export function enrollmentView(db, e) {
  const l = find(db.leads, e.leadId),
    c = classView(db, find(db.classes, e.classId))
  return {
    ...e,
    ...c,
    id: e.id,
    status: e.status,
    version: e.version,
    enrollmentId: e.id,
    registrationId: e.id,
    studentId: l.id,
    studentCode: l.studentCode,
    fullName: l.fullName,
    email: l.email,
    phone: l.phone,
    productName: e.comboId ? find(db.combos, e.comboId).name : c.courseName,
    canReassign: e.academicStatus === 'STUDYING' && e.status === 'ENROLLED',
  }
}
export function queueView(db, item) {
  const row = enrollmentView(db, find(db.enrollments, item.enrollmentId))
  return {
    ...row,
    ...item,
    queueId: item.id,
    desiredCourse: find(db.courses, item.targetCourseId).name,
    previousBranch: row.branch,
    desiredBranch: find(db.branches, item.desiredBranchId).name,
    scheduleId: '',
    status: item.type === 'HOLD' ? 'Chờ duyệt bảo lưu' : 'Chờ xếp lớp',
    canApprove: item.type === 'HOLD',
    canPlace: item.type !== 'HOLD',
  }
}
export function planView(db, session) {
  const c = classView(db, find(db.classes, session.classId)),
    lesson = find(db.syllabi, session.syllabusId)
  return {
    ...session,
    sessionId: session.id,
    sessionNumber: lesson.sessionNumber,
    classCode: c.code,
    room: c.room,
    time: c.schedule.split(' · ')[1],
    topic: lesson.title,
    content: lesson.content,
  }
}
export function gradeView(grade) {
  const parts = grade.partBreakdown,
    lc = parts.p1 + parts.p2 + parts.p3 + parts.p4,
    rc = parts.p5 + parts.p6 + parts.p7s + parts.p7d
  const scale = (n) => Math.min(495, Math.max(5, Math.round(n * 0.99) * 5))
  return {
    ...grade,
    listeningRaw: lc,
    readingRaw: rc,
    listeningScore: scale(lc),
    readingScore: scale(rc),
    totalScore: scale(lc) + scale(rc),
  }
}
export function adminContent(db) {
  const now = day(),
    year = Number(now.slice(0, 4)),
    course = db.courses[0],
    name = db.leads[0].fullName
  const question = {
    id: 'q-demo',
    displayOrder: 1,
    questionNumber: 1,
    groupId: 'group',
    partNumber: 5,
    questionText: 'Our team ___ the report every Friday.',
    audioUrl: '',
    imageUrl: '',
    options: [
      { id: 'a', label: 'A', text: 'submits' },
      { id: 'b', label: 'B', text: 'submit' },
    ],
  }
  const answerKeys = {
    'q-demo': {
      questionId: 'q-demo',
      correctOptionId: 'a',
      explanation: 'Chủ ngữ team đi với submits.',
    },
  }
  const exercise = {
    id: 'exercise',
    code: 'NP01',
    slug: 'hien-tai-don',
    title: 'Ôn thì hiện tại đơn',
    category: 'grammar',
    topicId: 'topic',
    topicSlug: 'ngu-phap',
    topicTitle: 'Ngữ pháp công sở',
    level: 'Cơ bản',
    subtitle: 'Câu hỏi mẫu',
    description: 'Luyện chọn động từ.',
    durationMinutes: 5,
    instructions: 'Chọn đáp án đúng.',
    status: 'published',
    questions: [question],
    answerKeys,
    updatedAt: now,
  }
  const test = {
    id: 'mini',
    code: 'MINI01',
    title: 'Mini Test · Part 5',
    slug: 'mini-part-5',
    collectionGroup: 'Luyện tập mẫu',
    skillCategory: 'listening_reading',
    difficulty: 'Easy',
    testType: 'Mini Test',
    durationMinutes: 5,
    standardTotalQuestions: 1,
    allowPartSelection: false,
    availableDurationOptions: [5],
    thumbnail: '',
    description: 'Một câu luyện ngữ pháp.',
    generalInstructions: ['Chọn đáp án đúng.'],
    status: 'draft',
    attemptsCount: 0,
    activeVersionNumber: 1,
    scoreScaleVersionCode: 'DEMO',
    versionHistory: [],
    answerKeys,
    parts: [
      {
        partNumber: 5,
        partName: 'Incomplete Sentences',
        section: 'reading',
        groupedMode: false,
        allowStandaloneSelection: true,
        instructions: 'Chọn từ thích hợp.',
        groups: [
          {
            id: 'group',
            partNumber: 5,
            groupTitle: 'Câu 1',
            passageText: '',
            imageUrl: '',
            audioUrl: '',
            displayOrder: 1,
            questions: [question],
          },
        ],
      },
    ],
    updatedAt: now,
  }
  return {
    'cms/center-info': {
      name: 'English Center Demo',
      hotline: '02400000000',
      email: 'lienhe@ec.test',
      address: 'Cơ sở mẫu Kim Mã, Hà Nội',
      intro: 'Trung tâm luyện thi TOEIC.',
      workingHours: [{ id: 'h1', label: 'Thứ Hai – Thứ Bảy', time: '08:00–21:00', note: '' }],
      social: {},
      updatedAt: now,
    },
    'cms/news': [
      {
        id: 'news1',
        slug: 'lich-khai-giang',
        title: 'Lịch khai giảng tháng này',
        category: 'Đào tạo',
        excerpt: 'Hai lớp TOEIC đang nhận đăng ký.',
        thumbnail: '',
        blocks: [
          { id: 'intro', type: 'paragraph', text: 'Liên hệ tư vấn viên để chọn lớp phù hợp.' },
        ],
        status: 'published',
        publishedDate: now,
        author: 'Ban đào tạo',
        updatedAt: now,
      },
    ],
    'cms/jobs': [
      {
        id: 'job1',
        slug: 'giang-vien-toeic',
        title: 'Giảng viên TOEIC buổi tối',
        position: 'Giảng viên',
        type: 'Part-time',
        quantity: 1,
        branchId: 'km',
        branchLabel: 'Kim Mã',
        salary: 'Thỏa thuận',
        deadline: day(30),
        applicationEmail: 'giaovu@ec.test',
        excerpt: 'Phụ trách lớp buổi tối.',
        description: ['Giảng dạy TOEIC'],
        requirements: ['Có kinh nghiệm giảng dạy'],
        benefits: ['Lịch linh hoạt'],
        status: 'draft',
        updatedAt: now,
      },
    ],
    'cms/achievements': [
      {
        id: 'award1',
        slug: 'thanh-tich-demo',
        studentFullName: name,
        anonymizeName: false,
        courseId: course.id,
        courseName: course.name,
        examYear: year,
        listeningScore: 300,
        readingScore: 275,
        totalScore: 575,
        certificateImageUrl: '',
        shareQuote: 'Em đã tự tin hơn khi làm bài đọc.',
        publicConsentGranted: true,
        consentNote: 'Hồ sơ mẫu',
        status: 'published',
        publishedDate: now,
        updatedAt: now,
      },
    ],
    'learning/materials': [
      {
        id: 'material1',
        code: 'TL01',
        slug: 'de-cuong',
        title: 'Đề cương TOEIC Nền tảng',
        description: 'Lịch luyện tập theo từng buổi.',
        publicCategory: 'internal-only',
        format: 'PDF',
        accessScope: 'by_course',
        courseId: course.id,
        targetRefLabel: course.name,
        media: null,
        status: 'draft',
        updatedAt: now,
      },
    ],
    'learning/study-zone/categories': ['grammar', 'vocabulary', 'listening'].map((slug, i) => ({
      slug,
      name: ['Ngữ pháp', 'Từ vựng', 'Luyện nghe'][i],
      description: 'Luyện tập theo chủ đề',
      clientRoute: '/study-zone/' + slug,
      displayOrder: i + 1,
      isActive: true,
    })),
    'learning/study-zone/topics': [
      {
        id: 'topic',
        slug: 'ngu-phap',
        category: 'grammar',
        title: 'Ngữ pháp công sở',
        shortDescription: 'Câu giao tiếp trong văn phòng.',
        level: 'Cơ bản',
        orderNumber: 1,
        isPublished: true,
      },
    ],
    'learning/study-zone/exercises': [exercise],
    'learning/tests': [test],
    'config/toeic/scales': [
      {
        id: 'scale',
        versionCode: 'DEMO',
        name: 'TOEIC L&R mẫu',
        listeningMin: 5,
        listeningMax: 495,
        readingMin: 5,
        readingMax: 495,
        totalMin: 10,
        totalMax: 990,
        speakingMin: 0,
        speakingMax: 200,
        writingMin: 0,
        writingMax: 200,
        effectiveFrom: now,
        effectiveTo: null,
        verifiedSource: 'Thang điểm minh họa',
        changeReason: 'Dùng thử giao diện',
        status: 'active',
        updatedAt: now,
      },
    ],
    'config/toeic/conversions': [
      {
        id: 'conv',
        versionCode: 'DEMO',
        title: 'Quy đổi minh họa',
        scaleVersionId: 'scale',
        verifiedSourceUrlOrCitation: 'Dữ liệu mô phỏng',
        effectiveFrom: now,
        status: 'active',
        rows: Array.from({ length: 101 }, (_, n) => ({
          rawCorrectCount: n,
          correctCountLabel: n + '/100',
          listeningScaledScore: Math.max(5, Math.round(n * 0.99) * 5),
          readingScaledScore: Math.max(5, Math.round(n * 0.99) * 5),
        })),
      },
    ],
  }
}
