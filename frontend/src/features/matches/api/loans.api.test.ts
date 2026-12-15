import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }))
const chat = vi.hoisted(() => ({
  createExampleLoanConversation: vi.fn(() => 'exemplo-emprestimo-conversa'),
}))
vi.mock('@/services/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/api')>()),
  apiClient: api,
}))
vi.mock('@/features/chat', () => chat)

/** Cada teste parte dos exemplos iniciais, que vivem na memória do módulo. */
async function load() {
  vi.resetModules()
  return import('./loans.api')
}

const realBook = {
  id: 'real-book',
  title: 'Torto arado',
  loanDays: 30,
  coverUrl: '/api/books/real-book/photos/capa',
}

beforeEach(() => {
  api.get.mockReset()
  api.post.mockReset()
  chat.createExampleLoanConversation.mockClear()
})

describe('markLoanRequestsAsSeen (RN-18)', () => {
  it('envia só os pedidos que a tela mostrou', async () => {
    const { markLoanRequestsAsSeen } = await load()
    api.post.mockResolvedValue(undefined)

    await markLoanRequestsAsSeen({ bookId: 'book', requestIds: ['a', 'b'] })

    expect(api.post).toHaveBeenCalledWith(
      'api/me/books/book/loan-requests/seen',
      { requestIds: ['a', 'b'] },
    )
  })
})

describe('Pedidos com exemplos (RN-37)', () => {
  it('mostra os exemplos antes dos pedidos reais e conta os novos só na aba', async () => {
    const { listReceivedLoans } = await load()
    api.get.mockResolvedValue({
      newCount: 1,
      items: [
        { book: realBook, pendingCount: 1, newCount: 1, latestRequesters: [] },
      ],
    })

    const received = await listReceivedLoans()

    expect(received.items.map((item) => [item.book.id, item.example])).toEqual(
      [
        ['exemplo-a-hora-da-estrela', true],
        ['real-book', false],
      ],
    )
    expect(received.newCount).toBe(1)
    expect(received.tabNewCount).toBe(3)
    expect(received.realError).toBeNull()
  })

  it('mantém os exemplos com o aviso quando os pedidos reais falham', async () => {
    const { listReceivedLoans } = await load()
    api.get.mockRejectedValue(new Error('rede'))

    const received = await listReceivedLoans()

    expect(received.items.map((item) => item.book.id)).toEqual([
      'exemplo-a-hora-da-estrela',
    ])
    expect(received.newCount).toBe(0)
    expect(received.realError).toBe('Não foi possível carregar seus pedidos')
  })

  it('abre, marca como vistos e aprova um exemplo sem chamar a API', async () => {
    const {
      approveLoanRequest,
      listBookLoanRequests,
      listReceivedLoans,
      markLoanRequestsAsSeen,
    } = await load()
    api.get.mockResolvedValue({ newCount: 0, items: [] })

    const requests = await listBookLoanRequests('exemplo-a-hora-da-estrela')
    await markLoanRequestsAsSeen({
      bookId: 'exemplo-a-hora-da-estrela',
      requestIds: requests.items.map((request) => request.id),
    })
    expect((await listReceivedLoans()).tabNewCount).toBe(0)

    const approved = await approveLoanRequest(requests.items[0].id)

    expect(approved).toEqual({ conversationId: 'exemplo-emprestimo-conversa' })
    expect(chat.createExampleLoanConversation).toHaveBeenCalledWith({
      partner: { id: requests.items[0].requester.id, name: 'Marina Costa' },
      book: { title: 'A hora da estrela', photo: '/mock/books/estrela-1.jpg' },
      loanDays: 21,
    })
    expect((await listReceivedLoans()).items).toEqual([])
    expect(api.post).not.toHaveBeenCalled()
    expect(api.get).toHaveBeenCalledTimes(2)
  })
})

describe('Enviados com exemplos (RN-38)', () => {
  it('mostra os exemplos antes dos pedidos reais', async () => {
    const { listSentLoans } = await load()
    api.get.mockResolvedValue({
      items: [
        {
          id: 'real',
          status: 'PENDING',
          createdAt: '2026-12-15T10:00:00.000Z',
          book: realBook,
          owner: { id: 'bia', name: 'Bia Martins' },
          conversationId: null,
        },
      ],
    })

    const sent = await listSentLoans()

    expect(sent.items.map((item) => [item.status, item.example])).toEqual([
      ['PENDING', true],
      ['APPROVED', true],
      ['CLOSED', true],
      ['PENDING', false],
    ])
    expect(sent.items[1].conversationId).toBe(
      'conversa-ensaio-sobre-a-cegueira',
    )
    expect(sent.realError).toBeNull()
  })

  it('mantém os exemplos com o aviso quando os enviados reais falham', async () => {
    const { listSentLoans } = await load()
    api.get.mockRejectedValue(new Error('rede'))

    const sent = await listSentLoans()

    expect(sent.items).toHaveLength(3)
    expect(sent.realError).toBe('Não foi possível carregar seus pedidos enviados')
  })
})
