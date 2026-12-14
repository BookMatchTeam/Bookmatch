import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service.js';
import type { Book } from '../../../application/entities/book.entity.js';
import type { CreateBookGateway } from '../../../application/usecases/create-book/create-book.gateway.js';

@Injectable()
export class PrismaCreateBookGateway implements CreateBookGateway {
  constructor(private readonly prisma: PrismaService) {}

  /** A escrita aninhada do Prisma grava as três tabelas numa transação (RN-11). */
  async createBook(book: Book): Promise<void> {
    await this.prisma.book.create({
      data: {
        id: book.id,
        ownerId: book.ownerId,
        title: book.title.value,
        author: book.author.value,
        condition: book.condition.value,
        loanDays: book.sharing.loanDays,
        status: book.status,
        createdAt: book.createdAt,
        shareTypes: {
          create: book.sharing.types.map((shareType) => ({ shareType })),
        },
        photos: {
          create: book.photos.map((photo) => ({
            id: photo.id,
            role: photo.role,
            width: photo.width,
            height: photo.height,
            sizeBytes: photo.sizeBytes,
            createdAt: photo.createdAt,
          })),
        },
      },
    });
  }
}
