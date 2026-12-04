import { getCollection } from '@/services/api/httpClient'
import { STAFF_API_ENDPOINTS } from '@/services/api/endpoints'
import { StaffApiClientError, staffHttpClient } from '@/services/api/httpClient'
import type {
  ScoreConversionTableVersion,
  ToeicScoreScaleVersion,
} from '@/features/toeic-config/types/toeicConfig.types'

export const toeicConfigApi = {
  async listScales(): Promise<ToeicScoreScaleVersion[]> {
    return getCollection<ToeicScoreScaleVersion>(STAFF_API_ENDPOINTS.toeicConfig.scales)
  },

  async createDraftScale(
    input: Omit<ToeicScoreScaleVersion, 'id' | 'status' | 'updatedAt'>,
  ): Promise<ToeicScoreScaleVersion> {
    if (!input.versionCode.trim() || !input.name.trim()) {
      throw new StaffApiClientError('Vui lòng nhập Mã phiên bản và Tên phiên bản thang điểm.', 400)
    }
    if (!input.verifiedSource.trim()) {
      throw new StaffApiClientError(
        'Bắt buộc cung cấp nguồn tham chiếu đã xác minh khi tạo phiên bản thang điểm.',
        400,
      )
    }

    const normalizedCode = input.versionCode.trim().toUpperCase()
    return staffHttpClient.post<ToeicScoreScaleVersion>(STAFF_API_ENDPOINTS.toeicConfig.scales, {
      ...input,
      versionCode: normalizedCode,
    })
  },

  async activateScaleVersion(id: string): Promise<ToeicScoreScaleVersion[]> {
    return staffHttpClient.post<ToeicScoreScaleVersion[]>(
      STAFF_API_ENDPOINTS.toeicConfig.scaleActivate(id),
    )
  },

  async listConversionTables(): Promise<ScoreConversionTableVersion[]> {
    return getCollection<ScoreConversionTableVersion>(STAFF_API_ENDPOINTS.toeicConfig.conversions)
  },

  async registerVerifiedConversionTable(
    input: Omit<ScoreConversionTableVersion, 'id'>,
  ): Promise<ScoreConversionTableVersion> {
    const normalizedCode = input.versionCode.trim().toUpperCase()
    if (!normalizedCode || !input.title.trim()) {
      throw new StaffApiClientError('Vui lòng nhập Mã bảng quy đổi và Tiêu đề.', 400)
    }
    if (!input.verifiedSourceUrlOrCitation.trim()) {
      throw new StaffApiClientError(
        'Vui lòng nhập trích dẫn tài liệu hoặc nguồn xác minh hợp lệ.',
        400,
      )
    }
    if (!input.scaleVersionId.trim()) {
      throw new StaffApiClientError('Vui lòng chọn Khung thang điểm gốc.', 400)
    }
    if (input.rows.length === 0) {
      throw new StaffApiClientError('Bảng quy đổi phải có ít nhất 1 dòng quy đổi điểm.', 400)
    }

    for (const row of input.rows) {
      if (!row.correctCountLabel.trim()) {
        throw new StaffApiClientError('Nhãn số câu đúng không được để trống.', 400)
      }
      if (
        row.listeningScaledScore < 5 ||
        row.listeningScaledScore > 495 ||
        row.listeningScaledScore % 5 !== 0 ||
        row.readingScaledScore < 5 ||
        row.readingScaledScore > 495 ||
        row.readingScaledScore % 5 !== 0
      ) {
        throw new StaffApiClientError(
          'Điểm quy đổi Listening và Reading ở mọi dòng phải trong khoảng 5–495 và chia hết cho 5.',
          400,
        )
      }
    }

    const payload = {
      ...input,
      versionCode: normalizedCode,
      title: input.title.trim(),
    }

    return staffHttpClient.post<ScoreConversionTableVersion>(
      STAFF_API_ENDPOINTS.toeicConfig.conversions,
      payload,
    )
  },

  async activateConversionTable(id: string): Promise<ScoreConversionTableVersion[]> {
    return staffHttpClient.post<ScoreConversionTableVersion[]>(
      STAFF_API_ENDPOINTS.toeicConfig.conversionActivate(id),
    )
  },
}
