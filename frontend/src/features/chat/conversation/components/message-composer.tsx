import { Plus, Send } from 'lucide-react'

import { useZodForm } from '@/components/form'

import {
  messageMaxLength,
  sendMessageSchema,
  type SendMessageFormData,
} from '../conversation.schema'

interface MessageComposerProps {
  isSending: boolean
  onSend: (text: string) => Promise<unknown>
}

export function MessageComposer({ isSending, onSend }: MessageComposerProps) {
  const form = useZodForm(sendMessageSchema, {
    defaultValues: { text: '' },
    mode: 'onSubmit',
  })
  const hasText = form.watch('text').trim() !== ''

  async function submit({ text }: SendMessageFormData) {
    await onSend(text)
    form.reset()
  }

  return (
    <form
      className="flex flex-none items-center gap-2 border-t bg-background px-3 pt-2.5 pb-[max(--spacing(3),env(safe-area-inset-bottom))]"
      onSubmit={form.handleSubmit(submit)}
    >
      {/* Ainda sem envio de fotos, como na referência. */}
      <button
        className="flex size-11 flex-none items-center justify-center rounded-full bg-muted text-soft-foreground transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        type="button"
        aria-label="Anexar foto"
      >
        <Plus className="size-5.5" />
      </button>

      <input
        className="h-11 min-w-0 flex-1 rounded-full border bg-background px-4 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        aria-label="Mensagem"
        autoComplete="off"
        enterKeyHint="send"
        maxLength={messageMaxLength}
        placeholder="Mensagem"
        {...form.register('text')}
      />

      <button
        className="flex size-11 flex-none items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-50"
        type="submit"
        aria-label="Enviar"
        disabled={!hasText || isSending}
      >
        <Send className="size-4.5" />
      </button>
    </form>
  )
}
