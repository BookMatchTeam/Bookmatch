import type { Clock } from '../../../../shared/application/clock.js';
import type { IdGenerator } from '../../../../shared/application/id-generator.js';
import { LoanRequest } from '../../entities/loan-request.entity.js';
import { LoanException } from '../../exceptions/loan.exception.js';
import type { RequestLoanGateway } from './request-loan.gateway.js';
import type { RequestLoanInput } from './request-loan.input.js';
import type { RequestLoanOutput } from './request-loan.output.js';

export class RequestLoanUseCase {
  constructor(
    private readonly gateway: RequestLoanGateway,
    private readonly ids: IdGenerator,
    private readonly clock: Clock,
  ) {}

  async execute(input: RequestLoanInput): Promise<RequestLoanOutput> {
    const id = this.ids.generate();
    const now = this.clock.now();
    const request = await this.gateway.requestWithLockedBook(
      input.bookId,
      input.userId,
      ({ book, alreadyRequested }) => {
        if (!book) throw new LoanException('BOOK_NOT_AVAILABLE');
        // Vem antes das regras do livro: um pedido encerrado deixa o livro
        // LENT, e a resposta continua sendo 409 (CA-06).
        if (alreadyRequested) throw new LoanException('LOAN_ALREADY_REQUESTED');
        return LoanRequest.request({
          id,
          requesterId: input.userId,
          book,
          now,
        });
      },
    );
    const props = request.snapshot;
    return {
      id: props.id,
      bookId: props.bookId,
      status: 'PENDING',
      createdAt: props.createdAt.toISOString(),
    };
  }
}
