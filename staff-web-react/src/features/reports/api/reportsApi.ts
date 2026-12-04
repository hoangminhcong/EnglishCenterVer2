import { STAFF_API_ENDPOINTS } from '@/services/api/endpoints'
import { staffHttpClient } from '@/services/api/httpClient'

export interface ReportsSummaryDto {
  enrollmentTrend6M: { label: string; value: number }[]
  revenueByMonth6M: { label: string; value: number; formattedValue: string }[]
  attendanceByBranch: { label: string; value: number; formattedValue: string }[]
  testOnlineAttemptsByCollection: { label: string; value: number; color: string }[]
  topTestsTable: {
    id: string
    code: string
    title: string
    attempts: number
    totalQuestions: number
    versionNumber: number
    status: string
  }[]
}

export const reportsApi = {
  async getSummary(
    branchFilter: string,
    period: '3m' | '6m',
    reportType: string,
  ): Promise<ReportsSummaryDto> {
    const report = await staffHttpClient.get<ReportsSummaryDto>(
      STAFF_API_ENDPOINTS.reports.summary,
      {
        branchId: branchFilter === 'ALL' ? undefined : branchFilter,
        reportType: reportType.toUpperCase(),
        period,
      },
    )
    return {
      enrollmentTrend6M: report.enrollmentTrend6M ?? [],
      revenueByMonth6M: report.revenueByMonth6M ?? [],
      attendanceByBranch: report.attendanceByBranch ?? [],
      testOnlineAttemptsByCollection: report.testOnlineAttemptsByCollection ?? [],
      topTestsTable: report.topTestsTable ?? [],
    }
  },
}
