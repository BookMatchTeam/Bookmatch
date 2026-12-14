import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { withMessage } from './chat-realtime'
import {
  getConversation,
  listConversations,
  markConversationAsRead,
  sendMessage,
} from './conversations.api'
import type { Conversation, SendMessageInput } from './conversations.types'

export const conversationsQueryKey = ['chat', 'conversations'] as const

export const conversationQueryKey = (id: string) =>
  [...conversationsQueryKey, id] as const

export function useConversations() {
  return useQuery({
    queryKey: conversationsQueryKey,
    queryFn: ({ signal }) => listConversations(signal),
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  })
}

export function useConversation(id: string) {
  return useQuery({
    queryKey: conversationQueryKey(id),
    queryFn: ({ signal }) => getConversation(id, signal),
    // Mensagens novas chegam pelo WebSocket (useChatRealtime), sem polling.
    refetchOnMount: 'always',
  })
}

export function useMarkConversationAsRead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: markConversationAsRead,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: conversationsQueryKey,
        exact: true,
      }),
  })
}

export function useSendMessage() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: sendMessage,
    onSuccess: async (message, { conversationId }: SendMessageInput) => {
      await queryClient.cancelQueries({
        queryKey: conversationQueryKey(conversationId),
      })
      // A mensagem aparece na hora, sem esperar a conversa ser buscada de novo.
      queryClient.setQueryData<Conversation | null>(
        conversationQueryKey(conversationId),
        (conversation) => withMessage(conversation, message),
      )

      return queryClient.invalidateQueries({
        queryKey: conversationsQueryKey,
        exact: true,
      })
    },
  })
}
