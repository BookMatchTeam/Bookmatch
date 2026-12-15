# ADR-014: Conversas e mensagens em tempo real por WebSocket

- **Status:** Proposto
- **Data:** 2026-12-14

## Contexto

A primeira versão do chat (ADR-013) buscava a conversa aberta a cada 10
segundos. O BookMatch roda como PWA: não há botão de recarregar, e uma
mensagem que demora a aparecer, ou que só aparece ao sair e voltar da tela,
parece defeito. A decisão de produto é que as mensagens apareçam na hora para
as duas pessoas.

## Decisão

- A API aceita WebSockets em `GET /api/realtime`, no mesmo servidor HTTP e na
  mesma porta, com o pacote `ws` em modo `noServer` (`ChatRealtimeServer`, em
  `chat/infra/realtime`).
- O upgrade só acontece com `Origin` da lista do CORS (`403` sem ela, contra
  cross-site WebSocket hijacking) e com o cookie de sessão válido (`401`). O
  navegador envia o cookie `SameSite=Lax` no upgrade porque o frontend e a API
  são do mesmo site.
- O canal só leva avisos do servidor para o cliente. Enviar mensagem continua
  sendo `POST /api/conversations/:id/messages`, com validação, CSRF e formato
  de erro de sempre. Mensagens recebidas do cliente são ignoradas.
- Eventos, em JSON:
  - `message.created`: `conversationId` e `message` no formato de `messages`
    da conversa, com `fromMe` do ponto de vista de quem recebe. Vai para todos
    os participantes, inclusive quem enviou (outras abas e aparelhos);
  - `conversation.created`: `conversationId`, para os dois participantes, na
    aprovação de um empréstimo e no match de troca (ADR-016).
- O `RealtimeHub` (`shared/infra/realtime`) guarda as conexões abertas por
  usuário. `chat`, `loans` e `trades` publicam por ele, por adaptadores das
  portas `MessageSentNotifier`, `LoanApprovedNotifier` e
  `TradeMatchedNotifier`, definidas nos casos de uso `send-message`,
  `approve-loan-request` e `like-trade-book`. O aviso sai depois da gravação e
  nunca desfaz a operação.
- O servidor manda `ping` a cada 30 segundos e encerra a conexão sem `pong`
  até o ping seguinte. Fecha com `4401` quando o `exp` da sessão chega.
- O frontend (`useChatRealtime`) mantém a conexão enquanto há sessão. Ao
  conectar ou reconectar, busca de novo as conversas em tela, para recuperar o
  que chegou com a conexão caída. Reconecta com espera crescente (1 s
  dobrando até 30 s) e na hora quando o app volta ao primeiro plano ou a rede
  volta. Com `4401`, confere a sessão em vez de insistir. A busca periódica da
  conversa deixa de existir.

## Alternativas consideradas

- **Manter a busca a cada 10 segundos:** é o comportamento que a decisão de
  produto rejeitou.
- **Server-Sent Events:** atenderia a direção única dos avisos sem
  dependência nova, mas a decisão de produto pediu WebSocket, que também deixa
  o canal pronto para avisos do cliente no futuro.
- **`@nestjs/websockets` com `@nestjs/platform-ws` ou Socket.IO:** trazem
  dois pacotes no backend (e um cliente no frontend, no caso do Socket.IO), e
  o adaptador do Nest aceita a conexão antes de autenticar. Com `ws` direto, a
  recusa acontece no próprio upgrade, com status HTTP.
- **Enviar as mensagens pelo WebSocket:** duplicaria validação, CSRF e
  formato de erro que o `POST` já tem.

## Consequências

- Dependência nova no backend: `ws`. O frontend usa o `WebSocket` nativo.
- O `RealtimeHub` fica em memória e vale para uma instância da API, como em
  produção hoje. Com mais de uma instância, os avisos precisarão de um canal
  entre elas (por exemplo, pub/sub no Redis).
- O Caddy de borda já repassa o upgrade de WebSocket no `reverse_proxy`. Um
  `caddy reload` ou um deploy da API derruba as conexões, e os clientes
  reconectam e buscam o que perderam.
- Encerrar a sessão (sair) não fecha na hora uma conexão aberta em outro
  aparelho: ela vale até o `exp` do token, como o próprio cookie.
