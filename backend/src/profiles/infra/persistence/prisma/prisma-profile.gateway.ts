import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../prisma/prisma.service.js';
import type { GetProfileGateway } from '../../../application/usecases/get-profile/get-profile.gateway.js';
import type { UpdateProfileGateway } from '../../../application/usecases/update-profile/update-profile.gateway.js';
import type { ListGenresGateway } from '../../../application/usecases/list-genres/list-genres.gateway.js';
import type { MarkProfilePromptSeenGateway } from '../../../application/usecases/mark-profile-prompt-seen/mark-profile-prompt-seen.gateway.js';
import { GenreNotFoundException } from '../../../application/exceptions/genre-not-found.exception.js';

const profileSelect = {
  bio: true,
  genres: {
    select: { genre: true },
    orderBy: { genre: { name: 'asc' as const } },
  },
};

function toProfile(row: {
  bio: string | null;
  genres: { genre: { id: string; name: string } }[];
}) {
  return { bio: row.bio, genres: row.genres.map(({ genre }) => genre) };
}

@Injectable()
export class PrismaProfileGateway
  implements
    GetProfileGateway,
    UpdateProfileGateway,
    ListGenresGateway,
    MarkProfilePromptSeenGateway
{
  constructor(private readonly prisma: PrismaService) {}

  listGenres() {
    return this.prisma.genre.findMany({ orderBy: { name: 'asc' } });
  }

  async findProfile(userId: string) {
    const row = await this.prisma.user.findUnique({
      where: { id: userId },
      select: profileSelect,
    });

    return row === null ? null : toProfile(row);
  }

  replaceProfile(
    userId: string,
    bio: string | null,
    genreIds: readonly string[],
  ) {
    return this.prisma.$transaction(async (tx) => {
      // Serializa substituições do mesmo perfil e impede a remoção da conta no meio da gravação.
      const rows = await tx.$queryRaw<
        { id: string }[]
      >`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
      if (rows.length === 0) return null;
      const count = await tx.genre.count({
        where: { id: { in: [...genreIds] } },
      });
      if (count !== genreIds.length) throw new GenreNotFoundException();
      await tx.userGenre.deleteMany({ where: { userId } });
      const row = await tx.user.update({
        where: { id: userId },
        data: {
          bio,
          genres: { create: genreIds.map((genreId) => ({ genreId })) },
        },
        select: profileSelect,
      });

      return toProfile(row);
    });
  }

  async markProfilePromptSeen(userId: string, seenAt: Date) {
    // A condição preserva a primeira data mesmo em avisos simultâneos.
    const result = await this.prisma.user.updateMany({
      where: { id: userId, profilePromptSeenAt: null },
      data: { profilePromptSeenAt: seenAt },
    });

    return (
      result.count > 0 ||
      (await this.prisma.user.count({ where: { id: userId } })) > 0
    );
  }
}
