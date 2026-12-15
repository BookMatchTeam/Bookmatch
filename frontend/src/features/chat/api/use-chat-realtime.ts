import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'

import { env } from '@/config/env'
import { sessionQueryKey } from '@/features/auth'

import {
  connectChatRealtime,
  createBrowserSocket,
  realtimeUrl,
  withMessage,
} from './chat-realtime'
import {
  conversationQueryKey,
  conversationsQueryKey,
} from './conversations.queries'
import type { Conversation } from './conversations.types'

/**
 * Mantém aberto o WebSocket de tempo real enquanto há sessão (ADR-014).
 *
 * - `message.created` entra na conversa em cache na hora e atualiza a lista;
 * - `conversation.created` atualiza a lista de conversas;
 * - ao conectar ou reconectar, as conversas em tela são buscadas de novo,
 *   para recuperar o que chegou com a conexão caída;
 * - sessão expirada: confere a sessão, que leva ao login se for o caso.
 */
export function useChatRealtime(enabled: boolean) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!enabled || typeof WebSocket === 'undefined') return

    return connectChatRealtime({
      url: realtimeUrl(env.apiUrl),
      createSocket: createBrowserSocket,
      onOpen: () =>
        void queryClient.invalidateQueries({ queryKey: conversationsQueryKey }),
      onEvent: (event) => {
        if (event.type === 'message.created')
          queryClient.setQueryData<Conversation | null>(
            conversationQueryKey(event.conversationId),
            (conversation) => withMessage(conversation, event.message),
          )
        void queryClient.invalidateQueries({
          queryKey: conversationsQueryKey,
          exact: true,
        })
      },
      onSessionExpired: () =>
        void queryClient.invalidateQueries({ queryKey: sessionQueryKey }),
      isVisible: () => document.visibilityState === 'visible',
      onResume: (listener) => {
        document.addEventListener('visibilitychange', listener)
        window.addEventListener('online', listener)
        return () => {
          document.removeEventListener('visibilitychange', listener)
          window.removeEventListener('online', listener)
        }
      },
    })
  }, [enabled, queryClient])
}
