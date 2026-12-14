import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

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
  })
}

export function useConversation(id: string) {
  return useQuery({
    queryKey: conversationQueryKey(id),
    queryFn: ({ signal }) => getConversation(id, signal),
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
    onSuccess: (message, { conversationId }: SendMessageInput) => {
      // A mensagem aparece na hora, sem esperar a conversa ser buscada de novo.
      queryClient.setQueryData<Conversation | null>(
        conversationQueryKey(conversationId),
        (conversation) =>
          conversation
            ? { ...conversation, messages: [...conversation.messages, message] }
            : conversation,
      )

      return queryClient.invalidateQueries({
        queryKey: conversationsQueryKey,
        exact: true,
      })
    },
  })
}
