import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service.js';
import type {
  ChangeProfilePhotoGateway,
  ProfilePhotoReplacement,
} from '../../../application/usecases/change-profile-photo/change-profile-photo.gateway.js';
import type { GetProfilePhotoGateway } from '../../../application/usecases/get-profile-photo/get-profile-photo.gateway.js';

/** Coluna `users.profile_photo_id`, a foto de perfil atual (RN-01, RN-08). */
@Injectable()
export class PrismaProfilePhotoGateway
  implements ChangeProfilePhotoGateway, GetProfilePhotoGateway
{
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Lê a foto anterior com a linha travada e troca na mesma transação: duas
   * trocas ao mesmo tempo não devolvem a mesma foto anterior (RN-09).
   */
  replaceProfilePhoto(
    userId: string,
    photoId: string,
  ): Promise<ProfilePhotoReplacement | null> {
    return this.prisma.$transaction(async (transaction) => {
      const rows = await transaction.$queryRaw<
        { profile_photo_id: string | null }[]
      >`SELECT profile_photo_id FROM users WHERE id = ${userId} FOR UPDATE`;

      if (rows.length === 0) {
        return null;
      }

      await transaction.user.update({
        where: { id: userId },
        data: { profilePhotoId: photoId },
      });

      return { previousPhotoId: rows[0].profile_photo_id };
    });
  }

  async findCurrentPhotoId(userId: string): Promise<string | null> {
    const row = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { profilePhotoId: true },
    });

    return row?.profilePhotoId ?? null;
  }
}
