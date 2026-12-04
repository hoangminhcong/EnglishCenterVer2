import { useRef, useState } from 'react'
import { upload } from '@/services/api/workflow'
import { fileUrl } from '@/services/api/files'
import type { MediaKind, MediaRef } from '@/shared/types/media.types'
export interface MediaUploadBoxProps {
  label: string
  kind: MediaKind
  value: MediaRef | null
  onChange: (next: MediaRef | null) => void
  disabled?: boolean
  persistImage?: boolean
  purpose?: string
}
export function MediaUploadBox({
  label,
  kind,
  value,
  onChange,
  disabled,
  purpose,
}: MediaUploadBoxProps) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    input = useRef<HTMLInputElement>(null)
  return (
    <div className="wf wf-panel">
      <label className="wf-field">
        {label}
        <input
          ref={input}
          type="file"
          disabled={disabled || busy}
          accept={
            kind === 'image'
              ? 'image/*'
              : kind === 'audio'
                ? 'audio/*'
                : '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,audio/*,video/*,image/*'
          }
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (!file) return
            setBusy(true)
            setError('')
            try {
              const id = await upload(
                file,
                purpose ??
                  (kind === 'image'
                    ? 'CONTENT_IMAGE'
                    : kind === 'audio'
                      ? 'CONTENT_AUDIO'
                      : 'LEARNING_MATERIAL'),
              )
              onChange({
                id,
                fileName: file.name,
                kind,
                mimeType: file.type,
                sizeBytes: file.size,
                url: fileUrl(id),
                status: 'ready',
              })
            } catch (ex) {
              setError(ex instanceof Error ? ex.message : 'Chưa tải được tệp.')
            } finally {
              setBusy(false)
              if (input.current) input.current.value = ''
            }
          }}
        />
      </label>
      {busy && <p role="status">Đang tải tệp…</p>}
      {error && <p role="alert">{error}</p>}
      {value && (
        <div className="wf-buttons">
          <a href={value.url} target="_blank" rel="noreferrer">
            {value.fileName}
          </a>
          {kind === 'audio' && <audio controls src={value.url} />}
          <button type="button" disabled={disabled || busy} onClick={() => onChange(null)}>
            Gỡ tệp
          </button>
        </div>
      )}
    </div>
  )
}
