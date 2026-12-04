import { object, text, keyOf, type Row } from '@/services/api/workflow'
import { getCollection } from '@/services/api/httpClient'
import type { CenterClassOfferingDto } from '@english-center/contracts'
import { STAFF_API_ENDPOINTS } from '@/services/api/endpoints'
import type {
  ActualTrainingClassRecord,
  PublicOpeningScheduleRecord,
} from '@/features/training/types/training.types'

export const trainingApi = {
  async listActualClasses(): Promise<ActualTrainingClassRecord[]> {
    const rows = await getCollection<ActualTrainingClassRecord & Row>(
      STAFF_API_ENDPOINTS.training.classes,
    )
    return rows.map((r) => ({
      ...r,
      id: keyOf(r, 'classId'),
      classCode: text(r, 'classCode', 'code'),
      branchId: text(r, 'branchId') || text(object(r.branch), 'id'),
      branchName: text(r, 'branchName', 'branch'),
      teacherName: text(r, 'teacherName', 'teacher'),
      scheduleDays: text(r, 'scheduleDays', 'schedule'),
      timeSlot: text(r, 'timeSlot', 'schedule'),
      enrolledCount: r.enrolledCount ?? Number(r.occupancy),
      maxCapacity: r.maxCapacity ?? Number(r.capacity),
    }))
  },

  async listPublicSchedules(): Promise<PublicOpeningScheduleRecord[]> {
    const rows = await getCollection<PublicOpeningScheduleRecord & Row>(
      STAFF_API_ENDPOINTS.training.publicSchedules,
    )
    return rows.map((r) => ({
      ...r,
      id: keyOf(r, 'classId'),
      classCode: text(r, 'classCode', 'code'),
      branchName: text(r, 'branchName', 'branch'),
      courseName: text(r, 'courseName', 'course'),
      studyDays: text(r, 'studyDays', 'schedule'),
      timeSlot: text(r, 'timeSlot', 'schedule'),
    }))
  },

  async listAllCenterClasses(): Promise<CenterClassOfferingDto[]> {
    return getCollection<CenterClassOfferingDto>(STAFF_API_ENDPOINTS.training.centerClasses)
  },
}
