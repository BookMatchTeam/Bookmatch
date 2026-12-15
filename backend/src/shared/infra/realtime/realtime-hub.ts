/** Conexão aberta de um usuário, como o `ws` a expõe. */
export interface RealtimeSocket {
  send(data: string): void;
}

/**
 * Conexões em tempo real abertas, por usuário (ADR-014). `chat` e `loans`
 * publicam por aqui os avisos de conversa e mensagem; quem aceita e autentica
 * as conexões é o servidor de tempo real do `chat`.
 *
 * Fica em memória: vale para uma instância da API, como em produção hoje.
 */
export class RealtimeHub {
  private readonly sockets = new Map<string, Set<RealtimeSocket>>();

  /** Registra a conexão e devolve a função que a remove. */
  add(userId: string, socket: RealtimeSocket): () => void {
    let set = this.sockets.get(userId);
    if (!set) {
      set = new Set();
      this.sockets.set(userId, set);
    }
    set.add(socket);
    return () => {
      const current = this.sockets.get(userId);
      current?.delete(socket);
      if (current?.size === 0) this.sockets.delete(userId);
    };
  }

  /** Envia o evento a todas as conexões do usuário. Nunca lança. */
  publish(userId: string, event: object): void {
    const sockets = this.sockets.get(userId);
    if (!sockets) return;
    const data = JSON.stringify(event);
    for (const socket of sockets) {
      try {
        socket.send(data);
      } catch {
        // Conexão caindo: o heartbeat do servidor a remove.
      }
    }
  }

  connectionCount(userId: string): number {
    return this.sockets.get(userId)?.size ?? 0;
  }
}
