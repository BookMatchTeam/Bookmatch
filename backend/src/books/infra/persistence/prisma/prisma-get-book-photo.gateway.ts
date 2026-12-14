import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service.js';
import type { GetBookPhotoGateway } from '../../../application/usecases/get-book-photo/get-book-photo.gateway.js';

@Injectable()
export class PrismaGetBookPhotoGateway implements GetBookPhotoGateway {
  constructor(private readonly prisma: PrismaService) {}

  async photoExists(bookId: string, photoId: string): Promise<boolean> {
    const count = await this.prisma.bookPhoto.count({
      where: { id: photoId, bookId, book: { deletedAt: null } },
    });

    return count > 0;
  }
}
