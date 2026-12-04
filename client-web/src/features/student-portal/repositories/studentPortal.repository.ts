import type { StudentTuitionOverviewDto } from '@english-center/contracts'
import { API_ENDPOINTS } from '@/services/api/endpoints'
import { ApiClientError, httpClient } from '@/services/api/httpClient'
import { calculateReferenceDemoTotal } from '../model/studentPortal.schema'
import type {
  AssignmentSubmission,
  CourseRequest,
  CreateSupportRequestInput,
  StudentPortalDataset,
  SubmitDemoScoreInput,
  SubmitHomeworkInput,
  SupportRequestRecord,
} from '../model/studentPortal.types'

export interface StudentPortalRepository {
  getPortalDataset(
    studentId: string,
    fallbackUser?: { fullName?: string; email?: string; phone?: string },
  ): Promise<StudentPortalDataset>

  getTuitionOverview(studentId: string): Promise<StudentTuitionOverviewDto>

  submitHomework(studentId: string, input: SubmitHomeworkInput): Promise<AssignmentSubmission>

  submitDemoScore(studentId: string, input: SubmitDemoScoreInput): Promise<AssignmentSubmission>

  createSupportRequest(
    studentId: string,
    input: CreateSupportRequestInput,
  ): Promise<SupportRequestRecord>
}

export const studentPortalRepository: StudentPortalRepository = {
  async getPortalDataset(_studentId, _fallbackUser) {
    return httpClient.get<StudentPortalDataset>(API_ENDPOINTS.studentPortal.profileMe)
  },

  async getTuitionOverview(_studentId) {
    return httpClient.get<StudentTuitionOverviewDto>(API_ENDPOINTS.studentPortal.tuitionMe)
  },

  async submitHomework(_studentId, input) {
    const trimmedLink = input.driveLink.trim()
    const trimmedNote = input.studentAnswerNote?.trim() || undefined

    return httpClient.post<AssignmentSubmission>(
      API_ENDPOINTS.studentPortal.submitAssignment(input.assignmentId),
      {
        submissionType: 'homework',
        submissionUrl: trimmedLink || undefined,
        version: input.version,
        driveLink: trimmedLink || undefined,
        studentAnswerNote: trimmedNote,
        partScores: {
          lc: input.lcCorrect,
          rc: input.rcCorrect,
        },
      },
    )
  },

  async submitDemoScore(_studentId, input) {
    return httpClient.post<AssignmentSubmission>(
      API_ENDPOINTS.studentPortal.submitAssignment(input.assignmentId),
      {
        submissionType: 'demo',
        demoScores: calculateReferenceDemoTotal(input.lcScore, input.rcScore),
      },
    )
  },

  async createSupportRequest(_studentId, input) {
    return httpClient.post<SupportRequestRecord>(
      API_ENDPOINTS.studentPortal.createSupportRequest,
      input,
    )
  },
}

export async function sendCourseRequest(
  request: CourseRequest,
  title: string,
  branchLabel?: string,
) {
  try {
    await httpClient.post(API_ENDPOINTS.studentPortal.createSupportRequest, request)
  } catch (error) {
    // Older servers validate the reason/content contract before accepting a request.
    const legacyBody =
      error instanceof ApiClientError &&
      [400, 422].includes(error.status) &&
      ['reason', 'content'].every((field) =>
        error.validationIssues?.some((issue) => issue.field === field),
      )
    if (!legacyBody) throw error
    if (request.type === 'CONTINUE')
      throw new Error('Máy chủ hiện tại chưa hỗ trợ yêu cầu học tiếp.')
    const types = { REPEAT: 'retake', HOLD: 'hold', RETURN: 'resume' } as const
    const content = [
      title,
      branchLabel,
      request.shift && 'Ca ' + request.shift,
      request.dayPattern,
      request.resumeMode && (request.resumeMode === 'REPEAT' ? 'Học lại' : 'Học tiếp'),
    ]
      .filter(Boolean)
      .join(' · ')
    await httpClient.post(API_ENDPOINTS.studentPortal.createSupportRequest, {
      type: types[request.type],
      reason: title,
      content,
    })
  }
}
