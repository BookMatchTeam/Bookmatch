import { Check, TriangleAlert } from 'lucide-react'
import { useEffect } from 'react'

export interface LoanRequestNotice {
  id: string
  title: string
  description: string
  failed: boolean
}

export function LoanRequestToast({
  notice,
  onDismiss,
}: {
  notice: LoanRequestNotice
  onDismiss: () => void
}) {
  useEffect(() => {
    const timeout = setTimeout(onDismiss, 5000)
    return () => clearTimeout(timeout)
  }, [onDismiss])
  const Icon = notice.failed ? TriangleAlert : Check
  return (
    <div
      className="fixed inset-x-4 bottom-24 z-50 mx-auto flex max-w-md items-start gap-3 rounded-2xl bg-primary px-4 py-3.5 text-primary-foreground shadow-xl duration-200 animate-in fade-in-0 slide-in-from-bottom-4 md:bottom-6"
      role={notice.failed ? 'alert' : 'status'}
    >
      <span className="flex size-8 flex-none items-center justify-center rounded-full bg-brand-sky text-primary">
        <Icon className="size-4.5" strokeWidth={2.6} aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-col gap-1">
        <span className="text-sm font-semibold">{notice.title}</span>
        <span className="text-xs leading-relaxed text-primary-foreground/80">
          {notice.description}
        </span>
      </span>
    </div>
  )
}
