import { http, object } from '@/services/api/workflow'
import type { ManagedCourseRecord } from '../types/courses.types'
async function listCourses(): Promise<ManagedCourseRecord[]> {
  const data = await http.get<unknown>('/staff/courses', { context: 'MANAGE', pageSize: 1000 })
  return (Array.isArray(data) ? data : (object(data).items ?? [])) as ManagedCourseRecord[]
}
export const coursesApi = { listCourses, listLookup: listCourses }
