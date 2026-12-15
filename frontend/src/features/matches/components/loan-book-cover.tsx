import { useState } from 'react'

import { cn } from '@/lib/utils'
import { buildApiUrl } from '@/services/api'

/** Capas de exemplo ficam no próprio frontend; as reais vêm da API. */
function coverSrc(url: string) {
  return url.startsWith('/mock/') ? url : buildApiUrl(url).toString()
}

export function LoanBookCover({
  url,
  className,
}: {
  url: string
  className?: string
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  return (
    <span
      className={cn(
        'inline-flex h-20 w-14 flex-none overflow-hidden rounded-lg bg-brand-mint',
        className,
      )}
    >
      {url && failedUrl !== url ? (
        <img
          className="size-full object-cover"
          src={coverSrc(url)}
          alt=""
          onError={() => setFailedUrl(url)}
        />
      ) : null}
    </span>
  )
}
