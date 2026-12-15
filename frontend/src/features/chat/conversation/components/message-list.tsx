import { Check, Heart } from 'lucide-react'
import { Fragment, useLayoutEffect, useRef } from 'react'

import { cn } from '@/lib/utils'

import type { ChatMessage } from '../../api/conversations.types'
import {
  formatDaySeparator,
  formatMessageTime,
  getDayKey,
} from '../../lib/conversation-format'

interface MessageListProps {
  messages: ChatMessage[]
  /** Título do livro do match, citado no aviso de match. */
  bookTitle: string
}

export function MessageList({ messages, bookTitle }: MessageListProps) {
  const endRef = useRef<HTMLDivElement>(null)

  // Abre na mensagem mais recente e acompanha as novas.
  useLayoutEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [messages.length])

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <ol
        className="flex min-h-full flex-col justify-end gap-2 px-4 py-3.5"
        aria-label="Mensagens"
      >
        {messages.map((message, index) => {
          const previous = messages[index - 1]
          const startsDay =
            !previous ||
            getDayKey(previous.sentAt) !== getDayKey(message.sentAt)

          return (
            <Fragment key={message.id}>
              {startsDay ? (
                <li className="mt-1.5 mb-0.5 text-center text-xs font-semibold text-muted-foreground">
                  {formatDaySeparator(message.sentAt)}
                </li>
              ) : null}
              {message.kind === 'match' ? (
                <li className="mx-auto my-1 flex items-center gap-1.5 rounded-full bg-brand-mint px-3 py-1.5 text-sm font-medium text-brand-pine">
                  <Heart className="size-3.5 flex-none" strokeWidth={2.2} />
                  Vocês deram match em {bookTitle}
                </li>
              ) : message.kind === 'loan-approved' ? (
                <LoanApprovedMessage message={message} />
              ) : message.kind === 'trade-matched' ? (
                <TradeMatchedMessage message={message} />
              ) : (
                <TextMessage message={message} />
              )}
            </Fragment>
          )
        })}
      </ol>
      <div ref={endRef} />
    </div>
  )
}

function TextMessage({
  message,
}: {
  message: Extract<ChatMessage, { kind: 'text' }>
}) {
  const { fromMe } = message

  return (
    <li
      className={cn(
        'flex max-w-4/5 flex-col gap-0.5',
        fromMe ? 'items-end self-end' : 'items-start self-start',
      )}
    >
      <span className="sr-only">{fromMe ? 'Você:' : 'Recebida:'}</span>
      <p
        className={cn(
          'rounded-2xl px-3.5 py-2.5 text-base leading-snug break-words whitespace-pre-wrap',
          fromMe
            ? 'rounded-br-sm bg-primary text-primary-foreground'
            : 'rounded-bl-sm bg-muted',
        )}
      >
        {message.text}
      </p>
      <span className="flex items-center gap-1 text-xs text-muted-foreground">
        <time dateTime={message.sentAt}>
          {formatMessageTime(message.sentAt)}
        </time>
        {fromMe ? (
          <Check
            className="size-3.5 text-brand-teal"
            strokeWidth={2.4}
            aria-label="enviada"
          />
        ) : null}
      </span>
    </li>
  )
}

function LoanApprovedMessage({
  message,
}: {
  message: Extract<ChatMessage, { kind: 'loan-approved' }>
}) {
  const name = message.partnerName.trim().split(/\s+/)[0]
  return (
    <li className="my-2 rounded-2xl border border-brand-teal/25 bg-brand-mint p-4 text-foreground">
      <h2 className="mb-2 flex items-center gap-2 text-base font-semibold text-brand-pine">
        <Check className="size-5" aria-hidden="true" />
        Empréstimo aprovado
      </h2>
      <p className="text-base leading-relaxed">
        {message.myRole === 'BORROWER'
          ? `${name} aprovou seu pedido de `
          : `Você aprovou o pedido de ${name} para `}
        <strong>{message.bookTitle}</strong>. O prazo é de {message.loanDays}{' '}
        dias a partir da entrega. Combinem por aqui onde e quando se encontrar.
      </p>
      <p className="mt-3 text-xs text-muted-foreground">
        Mensagem automática da BookMatch ·{' '}
        <time dateTime={message.sentAt}>
          {formatMessageTime(message.sentAt)}
        </time>
      </p>
    </li>
  )
}

/** Cartão da mensagem automática do match de troca (match-troca RN-14). */
function TradeMatchedMessage({
  message,
}: {
  message: Extract<ChatMessage, { kind: 'trade-matched' }>
}) {
  const name = message.partnerName.trim().split(/\s+/)[0]
  return (
    <li className="my-2 rounded-2xl border border-brand-teal/25 bg-brand-mint p-4 text-foreground">
      <h2 className="mb-2 flex items-center gap-2 text-base font-semibold text-brand-pine">
        <Heart className="size-5" aria-hidden="true" />
        Deu match!
      </h2>
      <p className="text-base leading-relaxed">
        Você e {name} querem trocar <strong>{message.myBookTitle}</strong> por{' '}
        <strong>{message.partnerBookTitle}</strong>. Combinem por aqui onde e
        quando fazer a troca.
      </p>
      <p className="mt-3 text-xs text-muted-foreground">
        Mensagem automática da BookMatch ·{' '}
        <time dateTime={message.sentAt}>
          {formatMessageTime(message.sentAt)}
        </time>
      </p>
    </li>
  )
}
