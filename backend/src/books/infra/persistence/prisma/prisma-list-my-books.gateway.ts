import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service.js';
import type { Book } from '../../../application/entities/book.entity.js';
import type { ListMyBooksGateway } from '../../../application/usecases/list-my-books/list-my-books.gateway.js';
import { BOOK_INCLUDE, toBook } from './prisma-books.mapper.js';

@Injectable()
export class PrismaListMyBooksGateway implements ListMyBooksGateway {
  constructor(private readonly prisma: PrismaService) {}

  async listBooksByOwner(ownerId: string): Promise<Book[]> {
    const rows = await this.prisma.book.findMany({
      where: { ownerId, deletedAt: null },
      include: BOOK_INCLUDE,
      // O id (UUID v7) desempata livros criados no mesmo milissegundo.
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });

    return rows.map(toBook);
  }
}
