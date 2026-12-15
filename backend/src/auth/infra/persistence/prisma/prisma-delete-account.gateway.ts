import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service.js';
import type {
  DeleteAccountGateway,
  DeletedAccount,
} from '../../../application/usecases/delete-account/delete-account.gateway.js';

/**
 * Exclusão da conta (ADR-015). As chaves estrangeiras com `CASCADE` apagam
 * aceites, códigos, gêneros, livros com as formas e fotos, e os pedidos de
 * empréstimo feitos ou recebidos com as conversas e mensagens (excluir-conta
 * RN-04): aqui só se apaga a linha de `users`.
 */
@Injectable()
export class PrismaDeleteAccountGateway implements DeleteAccountGateway {
  constructor(private readonly prisma: PrismaService) {}

  deleteAccount(userId: string): Promise<DeletedAccount | null> {
    return this.prisma.$transaction(async (tx) => {
      // A trava impede que um livro novo entre entre a leitura e a exclusão,
      // o que deixaria a pasta dele esquecida no Garage.
      const rows = await tx.$queryRaw<
        { id: string }[]
      >`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
      if (rows.length === 0) return null;

      // Inclui os livros removidos logicamente: o banco também os apaga.
      const books = await tx.book.findMany({
        where: { ownerId: userId },
        select: { id: true },
        orderBy: { id: 'asc' },
      });
      await tx.user.delete({ where: { id: userId } });

      return { bookIds: books.map(({ id }) => id) };
    });
  }
}
