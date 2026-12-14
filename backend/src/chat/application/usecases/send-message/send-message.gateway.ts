/** Mensagem de texto como foi gravada. */
export interface StoredTextMessage {
  id: string;
  text: string;
  sentAt: Date;
  senderId: string;
}

export interface SendMessageGateway {
  /**
   * Grava a mensagem e marca a conversa como lida para quem enviou. Devolve
   * `null`, sem gravar, quando `userId` não participa da conversa (RN-28).
   */
  sendMessage(input: {
    id: string;
    userId: string;
    conversationId: string;
    text: string;
    now: Date;
  }): Promise<{
    message: StoredTextMessage;
    participantIds: readonly string[];
  } | null>;
}

/** Aviso em tempo real da mensagem nova aos participantes (ADR-014). */
export interface MessageSentNotifier {
  /** Não lança: uma falha no aviso não desfaz o envio. */
  messageSent(input: {
    conversationId: string;
    message: StoredTextMessage;
    participantIds: readonly string[];
  }): void;
}
