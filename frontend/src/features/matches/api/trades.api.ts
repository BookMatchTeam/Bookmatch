import { createExampleTradeConversation } from '@/features/chat'
import { toFeedBook } from '@/features/discovery'
import { apiClient, buildApiUrl, isApiError } from '@/services/api'

import {
  exampleShelf,
  findExampleLike,
  isExampleTradeLike,
  listExampleLikes,
  removeExampleLike,
} from './trades.mock-data'
import type {
  ApiLikedTradeBook,
  ApiReceivedTradeLike,
  ApiTradeBook,
  ApiTradeMatch,
  ApiTradePerson,
  ApiTradeShelf,
  LikeTradeBookInput,
  ReceivedTradeLike,
  ReceivedTrades,
  TradeMatch,
  TradeShelf,
} from './trades.types'

/** Atraso simulado dos exemplos, para as telas mostrarem o carregamento. */
const EXAMPLE_LATENCY_MS = 400

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

function bookFromApi(book: ApiTradeBook) {
  return {
    id: book.id,
    title: book.title,
    photo: book.coverUrl ? buildApiUrl(book.coverUrl).toString() : '',
  }
}
function personFromApi(person: ApiTradePerson) {
  return {
    id: person.id,
    name: person.name,
    photoUrl: person.photoUrl ? buildApiUrl(person.photoUrl).toString() : null,
  }
}
function likeFromApi(like: ApiReceivedTradeLike): ReceivedTradeLike {
  return {
    id: like.id,
    createdAt: like.createdAt,
    book: bookFromApi(like.book),
    liker: personFromApi(like.liker),
    likerTradeBookCount: like.likerTradeBookCount,
    example: false,
  }
}
function matchFromApi(match: ApiTradeMatch): TradeMatch {
  return {
    conversationId: match.conversationId,
    partner: personFromApi(match.partner),
    myBook: bookFromApi(match.myBook),
    partnerBook: bookFromApi(match.partnerBook),
  }
}

/**
 * Aba Trocas: os exemplos vêm antes das curtidas reais (RN-24). Se as reais
 * falharem, os exemplos continuam na tela com o aviso de falha.
 */
export async function listReceivedTrades(
  signal?: AbortSignal,
): Promise<ReceivedTrades> {
  try {
    const response = await apiClient.get<{ items: ApiReceivedTradeLike[] }>(
      'api/me/trade-likes/received',
      { signal },
    )
    return {
      items: [...listExampleLikes(), ...response.items.map(likeFromApi)],
      realCount: response.items.length,
      realError: null,
    }
  } catch (error) {
    if (signal?.aborted || (isApiError(error) && error.status === 401))
      throw error
    return {
      items: listExampleLikes(),
      realCount: 0,
      realError: 'Não foi possível carregar suas trocas',
    }
  }
}

export async function getTradeShelf(
  likeId: string,
  signal?: AbortSignal,
): Promise<TradeShelf> {
  if (isExampleTradeLike(likeId)) {
    await wait(EXAMPLE_LATENCY_MS)
    const like = findExampleLike(likeId)
    if (!like) throw new Error('Esta curtida não está mais disponível.')
    return { like, items: exampleShelf(likeId) }
  }
  const response = await apiClient.get<ApiTradeShelf>(
    `api/me/trade-likes/${likeId}/shelf`,
    { signal },
  )
  return {
    like: likeFromApi(response.like),
    items: response.items.map(toFeedBook),
  }
}

/**
 * Curte um livro de troca. Na estante de um exemplo, dá match na hora, sem
 * chamar a API (RN-24, RN-25).
 */
export async function likeTradeBook({
  book,
  replyToLikeId,
}: LikeTradeBookInput): Promise<TradeMatch | null> {
  if (replyToLikeId && isExampleTradeLike(replyToLikeId)) {
    const like = findExampleLike(replyToLikeId)
    removeExampleLike(replyToLikeId)
    if (!like) return null
    return {
      conversationId: null,
      partner: like.liker,
      myBook: like.book,
      partnerBook: { id: book.id, title: book.title, photo: book.photos[0] },
    }
  }
  const response = await apiClient.post<ApiLikedTradeBook>('api/trade-likes', {
    bookId: book.id,
    ...(replyToLikeId ? { replyToLikeId } : {}),
  })
  return response.match ? matchFromApi(response.match) : null
}

export async function dismissTradeLike(likeId: string): Promise<void> {
  if (isExampleTradeLike(likeId)) {
    removeExampleLike(likeId)
    return
  }
  await apiClient.post<void>(`api/trade-likes/${likeId}/dismiss`)
}

/**
 * Conversa do match: a real já existe; a de exemplo é criada agora, com a
 * mensagem automática de match (RN-16, RN-23).
 */
export function openTradeConversation(match: TradeMatch): string {
  return (
    match.conversationId ??
    createExampleTradeConversation({
      partner: { id: match.partner.id, name: match.partner.name },
      myBook: { title: match.myBook.title, photo: match.myBook.photo },
      partnerBook: {
        title: match.partnerBook.title,
        photo: match.partnerBook.photo,
      },
    })
  )
}
