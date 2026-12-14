import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  getConversation,
  isExampleConversation,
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
    refetchInterval: isExampleConversation(id) ? false : 10_000,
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
        (conversation) =>
          conversation
            ? {
                ...conversation,
                messages: [
                  ...conversation.messages.filter(
                    (item) => item.id !== message.id,
                  ),
                  message,
                ].sort(
                  (a, b) =>
                    a.sentAt.localeCompare(b.sentAt) ||
                    a.id.localeCompare(b.id),
                ),
              }
            : conversation,
      )

      return queryClient.invalidateQueries({
        queryKey: conversationsQueryKey,
        exact: true,
      })
    },
  })
}
