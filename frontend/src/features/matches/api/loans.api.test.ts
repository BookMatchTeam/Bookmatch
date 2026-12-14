import { describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }))
vi.mock('@/services/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/api')>()),
  apiClient: api,
}))

const { markLoanRequestsAsSeen } = await import('./loans.api')

describe('markLoanRequestsAsSeen (RN-18)', () => {
  it('envia só os pedidos que a tela mostrou', async () => {
    api.post.mockResolvedValue(undefined)

    await markLoanRequestsAsSeen({ bookId: 'book', requestIds: ['a', 'b'] })

    expect(api.post).toHaveBeenCalledWith(
      'api/me/books/book/loan-requests/seen',
      { requestIds: ['a', 'b'] },
    )
  })
})
