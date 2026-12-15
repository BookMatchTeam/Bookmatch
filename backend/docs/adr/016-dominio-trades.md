# ADR-016: Domínio `trades` para curtidas e match de troca

- **Status:** Proposto
- **Data:** 2026-12-14

## Contexto

A spec `docs/specs/match-troca` transforma a curtida de um livro de troca em
um registro que o dono vê, e duas curtidas recíprocas em um match que abre uma
conversa. A curtida de troca tem estados e regras próprios, diferentes do
pedido de empréstimo: não há aprovação, o livro não muda de status e o match
depende das curtidas das duas pessoas.

## Decisão

- Criar `src/trades`, com a entidade `TradeLike` e os casos de uso
  `like-trade-book`, `list-received-trade-likes`, `get-trade-shelf` e
  `dismiss-trade-like`. O adaptador `PrismaTradesGateway` implementa os
  gateways; não há importação de código de `books`, `loans` nem `chat`.
- Criar `trade_likes` e `trade_matches`. O match liga a curtida que já existia
  à que o completou, e cada curtida entra em no máximo um match.
- Na curtida que completa o match, o adaptador grava as duas curtidas
  `MATCHED`, o match e as tabelas de conversa do ADR-013 em uma única
  transação, com a mensagem sem remetente `TRADE_MATCHED`. Depois da
  gravação, os dois participantes recebem `conversation.created` pelo
  WebSocket (ADR-014), pela porta `TradeMatchedNotifier`.
- As chaves estrangeiras de `trade_likes`, `trade_matches` e
  `conversations.trade_match_id` são `ON DELETE CASCADE`, para que a exclusão
  da conta (ADR-015) apague as curtidas, os matches e as conversas da troca.
- `conversations.loan_request_id` passa a ser opcional e entra
  `conversations.trade_match_id`, único e opcional. Cada conversa tem
  exatamente um dos dois. O adaptador de `chat` lê o pedido aprovado ou o
  match para montar a conversa, e a resposta ganha `type: TRADE` e o campo
  `trade`. Essas tabelas e colunas são o contrato entre os domínios.
- Curtidas entre as mesmas duas pessoas são serializadas por um
  `SELECT ... FOR UPDATE` nas linhas de `users` das duas, em ordem de ID e
  antes de qualquer leitura da transação. Assim, sob `REPEATABLE READ`, a
  segunda transação lê depois da primeira e dá match. A unicidade de
  `(book_id, liker_id)` protege contra curtidas duplicadas.
- O feed de `books` passa a ler `trade_likes` para excluir os livros já
  curtidos pelo usuário, como já faz com `loan_requests` (ADR-012).
- Os controllers usam o `SessionGuard` de `AuthModule`, a proteção CSRF global
  e o `RequireOriginGuard` nas escritas.

## Alternativas consideradas

- **Curtidas de troca dentro de `loans`:** misturaria dois fluxos com estados,
  regras e telas diferentes.
- **Guardar o match só nas curtidas (sem tabela própria):** a conversa
  precisaria apontar para uma das curtidas, e a unicidade de "um match por
  par de curtidas" ficaria implícita.
- **Lock no livro curtido:** não serializa curtidas recíprocas, que tocam
  livros diferentes.

## Consequências

A tabela `conversations` deixa de garantir no banco que existe um pedido
aprovado; a regra de "exatamente um dos dois" fica no código que cria
conversas. Os testes de integração cobrem match recíproco, curtidas
simultâneas, dispensa e acesso de terceiros. Não há dependências novas.
