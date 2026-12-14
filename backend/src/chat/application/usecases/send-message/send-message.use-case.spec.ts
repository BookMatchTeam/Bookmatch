import { describe, expect, it, vi } from 'vitest';
import { SendMessageUseCase } from './send-message.use-case.js';
import { FixedClock } from '../../../../shared/testing/fixed-clock.js';
import { FixedIdGenerator } from '../../../../shared/testing/fixed-id-generator.js';
const now = new Date('2026-12-14T15:00:00Z');
describe('SendMessageUseCase', () => {
  it('valida antes de persistir', async () => {
    const gateway = { sendMessage: vi.fn() };
    await expect(
      new SendMessageUseCase(
        gateway,
        new FixedIdGenerator('id'),
        new FixedClock(now),
      ).execute({ userId: 'user', conversationId: 'conversation', text: ' ' }),
    ).rejects.toMatchObject({ code: 'INVALID_MESSAGE_TEXT' });
    expect(gateway.sendMessage).not.toHaveBeenCalled();
  });
  it('não escreve em conversa de outro usuário', async () => {
    const gateway = { sendMessage: vi.fn().mockResolvedValue(null) };
    await expect(
      new SendMessageUseCase(
        gateway,
        new FixedIdGenerator('id'),
        new FixedClock(now),
      ).execute({
        userId: 'stranger',
        conversationId: 'conversation',
        text: '  Oi  ',
      }),
    ).rejects.toMatchObject({ code: 'CONVERSATION_NOT_FOUND' });
    expect(gateway.sendMessage).toHaveBeenCalledWith({
      id: 'id',
      userId: 'stranger',
      conversationId: 'conversation',
      text: 'Oi',
      now,
    });
  });
});
