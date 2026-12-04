import { STAFF_API_BASE_URL } from './apiConfig'
export function fileUrl(id: string) {
  return new URL(STAFF_API_BASE_URL + '/files/' + encodeURIComponent(id), window.location.origin)
    .href
}
function uploadedId(value: unknown) {
  if (typeof value !== 'string') return undefined
  const prefix = fileUrl('')
  return value.startsWith(prefix) ? decodeURIComponent(value.slice(prefix.length)) : undefined
}
type MediaFields = {
  audioUrl?: string
  imageUrl?: string
  audioFileId?: string
  imageFileId?: string
}
export function bindMedia<T extends MediaFields>(record: T) {
  const { audioUrl, imageUrl, ...rest } = record
  return {
    ...rest,
    audioFileId: audioUrl === undefined ? record.audioFileId : (uploadedId(audioUrl) ?? null),
    imageFileId: imageUrl === undefined ? record.imageFileId : (uploadedId(imageUrl) ?? null),
  }
}
export function showMedia<T extends MediaFields>(record: T) {
  return {
    ...record,
    audioUrl: record.audioFileId ? fileUrl(record.audioFileId) : (record.audioUrl ?? ''),
    imageUrl: record.imageFileId ? fileUrl(record.imageFileId) : (record.imageUrl ?? ''),
  }
}
