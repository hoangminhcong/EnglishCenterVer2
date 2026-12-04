import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

export interface ModalProps {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  maxWidthClassName?: string
}

export function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  maxWidthClassName = 'max-w-lg',
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!open || !dialog) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog.showModal()
    return () => {
      dialog.close()
      document.body.style.overflow = previous
    }
  }, [open])

  if (!open) return null

  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={'portal-dialog ' + maxWidthClassName}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return
        const rect = e.currentTarget.getBoundingClientRect()
        if (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        )
          onClose()
      }}
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#DCEAF3] pb-3.5">
        <h2 className="text-lg font-bold text-[#243B53]">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng hộp thoại"
          className="rounded-lg p-1.5 text-[#64748B] transition hover:bg-[#EAF6FD] hover:text-[#243B53]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4">{children}</div>

      {footer && (
        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-[#DCEAF3] pt-4">
          {footer}
        </div>
      )}
    </dialog>
  )
}
