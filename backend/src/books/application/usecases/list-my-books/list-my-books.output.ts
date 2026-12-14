import type { BookPhotoRole } from '../../entities/book-photo.entity.js';
import type { BookStatus } from '../../entities/book.entity.js';
import type { BookConditionValue } from '../../entities/vo/book-condition.vo.js';
import type { ShareType } from '../../entities/vo/sharing.vo.js';

export interface MyBookOutput {
  readonly id: string;
  readonly title: string;
  readonly author: string;
  readonly condition: BookConditionValue;
  readonly shareTypes: readonly ShareType[];
  readonly loanDays: number | null;
  readonly status: BookStatus;
  readonly photos: readonly {
    readonly id: string;
    readonly role: BookPhotoRole;
    readonly width: number;
    readonly height: number;
  }[];
  readonly createdAt: Date;
}

export type ListMyBooksOutput = readonly MyBookOutput[];
