import { http, object } from '@/services/api/workflow'
import type { StaffDashboardOverview, DashboardKpiItem } from '../types/dashboard.types'
export const dashboardApi = {
  async getOverview(period: '3m' | '6m' = '6m'): Promise<StaffDashboardOverview> {
    const data = await http.get<
      Partial<StaffDashboardOverview> & { counts?: Record<string, number> }
    >('/staff/dashboard/overview', { period })
    const counts = object(data.counts)
    const metrics = [
      ['staffAccounts', 'Nhân sự', '/accounts', 'accounts.view'],
      ['studentAccounts', 'Tài khoản học viên', '/accounts?tab=student', 'accounts.view'],
      ['enrollments', 'Ghi danh', '/training', 'training.view'],
      ['classes', 'Lớp học', '/training', 'training.view'],
      ['activeCourses', 'Khóa đang mở', '/courses', 'courses.view'],
      ['activeCombos', 'Combo đang mở', '/courses?tab=combo', 'courses.view'],
    ] as const
    const kpis: DashboardKpiItem[] = metrics.map(([id, label, targetPath, requiredPermission]) => ({
      id,
      label,
      targetPath,
      requiredPermission,
      value: counts[id] == null ? '—' : String(counts[id]),
      subLabel: '',
    }))
    return {
      kpis: data.kpis ?? kpis,
      monthlyEnrollments6M: data.monthlyEnrollments6M ?? [],
      monthlyRevenueMln6M: data.monthlyRevenueMln6M ?? [],
      studentsByCourse: data.studentsByCourse ?? [],
      classStatusBreakdown: data.classStatusBreakdown ?? [],
    }
  },
}
