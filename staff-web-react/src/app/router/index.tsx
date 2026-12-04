import { Suspense, lazy, type ReactNode } from 'react'
import { createBrowserRouter, Navigate, useLocation } from 'react-router-dom'
import { useStaffAuth } from '@/features/auth/hooks/useStaffAuth'
import { StaffLoginPage } from '@/features/auth/pages/StaffLoginPage'
import { StaffProfilePage } from '@/features/auth/pages/StaffProfilePage'
import { StaffLayout } from '@/layouts/StaffLayout/StaffLayout'
import { staffPages, allowedPages } from '@/services/permissions/navigation.config'
const pages = {
  '/dashboard': lazy(() =>
    import('@/features/dashboard/pages/StaffDashboardPage').then((m) => ({
      default: m.StaffDashboardPage,
    })),
  ),
  '/accounts': lazy(() =>
    import('@/features/accounts/pages/AccountsPage').then((m) => ({ default: m.AccountsPage })),
  ),
  '/accounts/roles': lazy(() =>
    import('@/features/accounts/pages/RolesPage').then((m) => ({ default: m.RolesPage })),
  ),
  '/courses': lazy(() =>
    import('@/features/courses/pages/CoursesPage').then((m) => ({ default: m.CoursesPage })),
  ),
  '/training': lazy(() =>
    import('@/features/training/pages/TrainingSupervisionPage').then((m) => ({
      default: m.TrainingSupervisionPage,
    })),
  ),
  '/content/center-info': lazy(() =>
    import('@/features/content/pages/CenterInfoPage').then((m) => ({ default: m.CenterInfoPage })),
  ),
  '/content/branches': lazy(() =>
    import('@/features/content/pages/BranchesPage').then((m) => ({ default: m.BranchesPage })),
  ),
  '/content/news': lazy(() =>
    import('@/features/content/pages/NewsPage').then((m) => ({ default: m.NewsPage })),
  ),
  '/content/jobs': lazy(() =>
    import('@/features/content/pages/JobsPage').then((m) => ({ default: m.JobsPage })),
  ),
  '/content/achievements': lazy(() =>
    import('@/features/content/pages/AchievementsPage').then((m) => ({
      default: m.AchievementsPage,
    })),
  ),
  '/learning/materials': lazy(() =>
    import('@/features/learning/pages/MaterialsPage').then((m) => ({ default: m.MaterialsPage })),
  ),
  '/learning/study-zone': lazy(() =>
    import('@/features/learning/pages/StudyZoneListPage').then((m) => ({
      default: m.StudyZoneListPage,
    })),
  ),
  '/learning/study-zone/:exerciseId': lazy(() =>
    import('@/features/learning/pages/StudyZoneExerciseEditorPage').then((m) => ({
      default: m.StudyZoneExerciseEditorPage,
    })),
  ),
  '/learning/tests': lazy(() =>
    import('@/features/learning/pages/TestsListPage').then((m) => ({ default: m.TestsListPage })),
  ),
  '/learning/tests/:testId': lazy(() =>
    import('@/features/learning/pages/TestAuthoringPage').then((m) => ({
      default: m.TestAuthoringPage,
    })),
  ),
  '/config/toeic': lazy(() =>
    import('@/features/toeic-config/pages/ToeicConfigPage').then((m) => ({
      default: m.ToeicConfigPage,
    })),
  ),
  '/reports': lazy(() =>
    import('@/features/reports/pages/ReportsPage').then((m) => ({ default: m.ReportsPage })),
  ),
  '/sales/dashboard': lazy(() =>
    import('@/features/sales/pages/SalesDashboardPage').then((m) => ({
      default: m.SalesDashboardPage,
    })),
  ),
  '/sales/courses': lazy(() =>
    import('@/features/sales/pages/SalesCoursesPage').then((m) => ({
      default: m.SalesCoursesPage,
    })),
  ),
  '/sales/registrations/new': lazy(() =>
    import('@/features/sales/pages/SalesNewRegistrationPage').then((m) => ({
      default: m.SalesNewRegistrationPage,
    })),
  ),
  '/sales/registrations': lazy(() =>
    import('@/features/sales/pages/SalesRegistrationsListPage').then((m) => ({
      default: m.SalesRegistrationsListPage,
    })),
  ),
  '/teacher/dashboard': lazy(() =>
    import('@/features/teacher/pages/TeacherDashboardPage').then((m) => ({
      default: m.TeacherDashboardPage,
    })),
  ),
  '/teacher/teaching-plans': lazy(() =>
    import('@/features/teacher/pages/TeacherPlansPage').then((m) => ({
      default: m.TeacherPlansPage,
    })),
  ),
  '/teacher/attendance': lazy(() =>
    import('@/features/teacher/pages/TeacherAttendancePage').then((m) => ({
      default: m.TeacherAttendancePage,
    })),
  ),
  '/teacher/assignments': lazy(() =>
    import('@/features/teacher/pages/TeacherAssignmentsPage').then((m) => ({
      default: m.TeacherAssignmentsPage,
    })),
  ),
  '/teacher/gradebook': lazy(() =>
    import('@/features/teacher/pages/TeacherGradebookPage').then((m) => ({
      default: m.TeacherGradebookPage,
    })),
  ),
  '/teacher/schedule': lazy(() =>
    import('@/features/teacher/pages/TeacherSchedulePage').then((m) => ({
      default: m.TeacherSchedulePage,
    })),
  ),
  '/academic/students': lazy(() =>
    import('@/features/academic/pages/AcademicStudentsPage').then((m) => ({
      default: m.AcademicStudentsPage,
    })),
  ),
  '/academic/classes': lazy(() =>
    import('@/features/academic/pages/AcademicClassesPage').then((m) => ({
      default: m.AcademicClassesPage,
    })),
  ),
  '/academic/course-content': lazy(() =>
    import('@/features/academic/pages/AcademicCourseContentPage').then((m) => ({
      default: m.AcademicCourseContentPage,
    })),
  ),
}
function AuthGuard() {
  const { session, isInitializing } = useStaffAuth(),
    loc = useLocation()
  if (isInitializing) return <p role="status">Đang kiểm tra phiên…</p>
  return session ? (
    <StaffLayout />
  ) : (
    <Navigate replace to="/login" state={{ from: loc.pathname + loc.search }} />
  )
}
function PermissionGuard({ path, children }: { path: string; children: ReactNode }) {
  const { session } = useStaffAuth()
  return session && allowedPages(session).some((p) => p.path === path) ? (
    <Suspense fallback={<p role="status">Đang tải…</p>}>{children}</Suspense>
  ) : (
    <p role="alert">Bạn chưa được cấp quyền mở trang này.</p>
  )
}
function StaffHomeRedirect() {
  const { session } = useStaffAuth()
  return <Navigate to={(session && allowedPages(session)[0]?.path) || '/profile'} replace />
}
export const staffRouter = createBrowserRouter([
  { path: '/login', element: <StaffLoginPage /> },
  {
    element: <AuthGuard />,
    children: [
      { index: true, element: <StaffHomeRedirect /> },
      { path: '/profile', element: <StaffProfilePage /> },
      ...staffPages.map((p) => {
        const Page = pages[p.path]
        return {
          path: p.path,
          element: (
            <PermissionGuard path={p.path}>
              <Page />
            </PermissionGuard>
          ),
        }
      }),
      ...['admin', 'staff', 'teacher', 'sales', 'academic'].map((path) => ({
        path,
        element: <StaffHomeRedirect />,
      })),
      {
        path: '*',
        element: (
          <div>
            Không tìm thấy trang. <a href="/">Về trang chủ</a>
          </div>
        ),
      },
    ],
  },
])
