import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/services/api'

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }))
vi.mock('@/services/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/api')>()),
  apiClient: api,
}))

const { getConversation, listConversations, sendMessage } = await import(
  './conversations.api'
)

const realId = '0193d1a0-5b6c-7d8e-9f0a-1b2c3d4e5f60'
const exampleId = 'conversa-dom-casmurro'

function apiError(status: number, code: string) {
  return new ApiError({
    kind: status === 404 ? 'not-found' : 'server',
    message: 'Falhou.',
    status,
    code,
  })
}

const apiConversation = {
  id: realId,
  type: 'LOAN',
  myRole: 'BORROWER',
  partner: { id: 'bia', name: 'Bia Martins', photoUrl: null },
  loan: {
    status: 'APPROVED',
    loanDays: 30,
    book: { id: 'book', title: 'Torto arado', coverUrl: '/api/books/b/photos/p' },
  },
  unreadCount: 1,
  messages: [
    {
      id: 'm1',
      kind: 'LOAN_APPROVED',
      text: null,
      sentAt: '2026-12-14T16:00:00.000Z',
      fromMe: false,
    },
  ],
}

describe('conversas reais e de exemplo', () => {
  beforeEach(() => {
    api.get.mockReset()
    api.post.mockReset()
  })

  it('mostra o card de empréstimo aprovado de uma conversa real (RN-29, RN-34)', async () => {
    api.get.mockResolvedValue(apiConversation)

    const conversation = await getConversation(realId)

    expect(api.get).toHaveBeenCalledWith(
      `api/conversations/${realId}`,
      expect.anything(),
    )
    expect(conversation?.deal).toMatchObject({
      type: 'loan',
      status: 'Aprovado',
      detail: '30 dias a partir da entrega',
    })
    expect(conversation?.messages[0]).toEqual({
      id: 'm1',
      kind: 'loan-approved',
      sentAt: '2026-12-14T16:00:00.000Z',
      myRole: 'BORROWER',
      loanDays: 30,
      partnerName: 'Bia Martins',
      bookTitle: 'Torto arado',
    })
  })

  it.each([
    [404, 'CONVERSATION_NOT_FOUND'],
    [422, 'VALIDATION_ERROR'],
  ])(
    'trata %s como conversa não encontrada, sem nova tentativa (RN-28)',
    async (status, code) => {
      api.get.mockRejectedValue(apiError(status, code))

      await expect(getConversation(realId)).resolves.toBeNull()
    },
  )

  it('mantém o erro de falhas que podem ser tentadas de novo', async () => {
    api.get.mockRejectedValue(apiError(500, 'INTERNAL_ERROR'))

    await expect(getConversation(realId)).rejects.toBeInstanceOf(ApiError)
  })

  it('não chama a API ao enviar mensagem numa conversa de exemplo (CA-44)', async () => {
    const message = await sendMessage({
      conversationId: exampleId,
      text: 'Oi',
    })

    expect(message).toMatchObject({ kind: 'text', text: 'Oi', fromMe: true })
    expect(api.post).not.toHaveBeenCalled()
  })

  it('junta as conversas reais às de exemplo pela última mensagem (RN-33)', async () => {
    api.get.mockResolvedValue({
      items: [
        {
          id: realId,
          type: 'LOAN',
          partner: { id: 'bia', name: 'Bia Martins', photoUrl: null },
          book: { id: 'book', title: 'Torto arado', coverUrl: '' },
          unreadCount: 1,
          lastMessage: {
            kind: 'LOAN_APPROVED',
            text: null,
            sentAt: '2999-01-01T00:00:00.000Z',
            fromMe: false,
          },
        },
      ],
    })

    const { items, realError } = await listConversations()

    expect(realError).toBeNull()
    expect(items[0]).toMatchObject({
      id: realId,
      lastMessage: { text: 'Empréstimo aprovado' },
    })
    expect(items.length).toBeGreaterThan(1)
  })

  it('mostra as de exemplo e o aviso quando a lista real falha (RN-36)', async () => {
    api.get.mockRejectedValue(apiError(500, 'INTERNAL_ERROR'))

    const { items, realError } = await listConversations()

    expect(realError).toBe('Não foi possível carregar suas conversas')
    expect(items.length).toBeGreaterThan(0)
    expect(items.every((item) => item.id !== realId)).toBe(true)
  })
})
