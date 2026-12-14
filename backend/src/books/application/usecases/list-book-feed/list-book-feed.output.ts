import type { BookPhotoRole } from '../../entities/book-photo.entity.js';
import type { BookConditionValue } from '../../entities/vo/book-condition.vo.js';
import type { ShareType } from '../../entities/vo/sharing.vo.js';

/** Livro do feed: sem `status` e com o dono (RN-09, RN-10). */
export interface FeedBookOutput {
  readonly id: string;
  readonly title: string;
  readonly author: string;
  readonly condition: BookConditionValue;
  readonly shareTypes: readonly ShareType[];
  readonly loanDays: number | null;
  readonly photos: readonly {
    readonly id: string;
    readonly role: BookPhotoRole;
    readonly width: number;
    readonly height: number;
  }[];
  readonly owner: { readonly id: string; readonly name: string };
  readonly createdAt: Date;
}

export interface ListBookFeedOutput {
  readonly items: readonly FeedBookOutput[];
  /** `null` quando não há mais livros depois desta página (RN-08). */
  readonly nextCursor: string | null;
}
