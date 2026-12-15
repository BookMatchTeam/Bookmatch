import { Plus, Send } from 'lucide-react'

import { FormField, useZodForm } from '@/components/form'

import {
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
    try {
      await onSend(text)
      form.reset()
    } catch {
      // A página exibe o erro; o texto fica no campo para tentar novamente.
    }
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

      <FormField
        className="min-w-0 flex-1"
        fieldClassName="h-11 rounded-full border bg-background px-4 text-base"
        control={form.control}
        name="text"
        aria-label="Mensagem"
        autoComplete="off"
        enterKeyHint="send"
        placeholder="Mensagem"
        disabled={isSending}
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
