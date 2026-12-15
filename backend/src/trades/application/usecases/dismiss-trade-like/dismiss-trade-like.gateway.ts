import type { TradeLike } from '../../entities/trade-like.entity.js';
export interface DismissTradeLikeGateway {
  /** Curtida recebida em um livro do dono, em qualquer status. */
  findReceivedLike(likeId: string, ownerId: string): Promise<TradeLike | null>;
  /** Grava a dispensa se a curtida ainda está pendente; `false` se não está. */
  saveDismissal(like: TradeLike): Promise<boolean>;
}
