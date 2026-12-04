import {
  ApiClientError,
  createApiClient,
  type ApiEnvelope,
  type QueryParams,
} from '@english-center/api-client'
import { STAFF_API_BASE_URL } from '@/services/api/apiConfig'

export { ApiClientError as StaffApiClientError, type ApiEnvelope, type QueryParams }

type UnauthorizedHandler = (error: ApiClientError) => void
let staffUnauthorizedHandler: UnauthorizedHandler | null = null

export function registerStaffUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  staffUnauthorizedHandler = handler
}

export const staffHttpClient = createApiClient({
  baseUrl: STAFF_API_BASE_URL,
  timeoutMs: 15_000,
  credentials: 'include',
  defaultHeaders: { 'X-Auth-Portal': 'STAFF' },
  auth: { onUnauthorized: (error) => staffUnauthorizedHandler?.(error) },
})

export async function getCollection<T>(path: string, params?: QueryParams): Promise<T[]> {
  const data = await staffHttpClient.get<T[] | { items: T[] }>(path, params)
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.items)) return data.items
  throw new ApiClientError('Dữ liệu danh sách chưa đúng cấu trúc.', 502)
}
