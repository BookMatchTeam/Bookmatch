import { describe, expect, it } from 'vitest';
import { RealtimeHub, type RealtimeSocket } from './realtime-hub.js';

class FakeSocket implements RealtimeSocket {
  received: unknown[] = [];
  constructor(private readonly broken = false) {}
  send(data: string): void {
    if (this.broken) throw new Error('fechada');
    this.received.push(JSON.parse(data));
  }
}

describe('RealtimeHub', () => {
  it('entrega o evento a todas as conexões do usuário e só a elas', () => {
    const hub = new RealtimeHub();
    const phone = new FakeSocket();
    const laptop = new FakeSocket();
    const other = new FakeSocket();
    hub.add('clara', phone);
    hub.add('clara', laptop);
    hub.add('bia', other);

    hub.publish('clara', { type: 'ping' });

    expect(phone.received).toEqual([{ type: 'ping' }]);
    expect(laptop.received).toEqual([{ type: 'ping' }]);
    expect(other.received).toEqual([]);
  });

  it('para de entregar depois que a conexão é removida', () => {
    const hub = new RealtimeHub();
    const socket = new FakeSocket();
    const remove = hub.add('clara', socket);

    remove();
    hub.publish('clara', { type: 'ping' });

    expect(socket.received).toEqual([]);
    expect(hub.connectionCount('clara')).toBe(0);
  });

  it('não lança quando uma conexão falha e continua entregando às outras', () => {
    const hub = new RealtimeHub();
    const healthy = new FakeSocket();
    hub.add('clara', new FakeSocket(true));
    hub.add('clara', healthy);

    expect(() => hub.publish('clara', { type: 'ping' })).not.toThrow();
    expect(healthy.received).toEqual([{ type: 'ping' }]);
  });

  it('ignora usuário sem conexão', () => {
    expect(() => new RealtimeHub().publish('ninguem', {})).not.toThrow();
  });
});
