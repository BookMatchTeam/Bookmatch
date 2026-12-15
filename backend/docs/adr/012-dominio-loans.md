# ADR-012: Domínio `loans` para pedidos e aprovação de empréstimos

- **Status:** Proposto
- **Data:** 2026-12-14

## Contexto

A spec `docs/specs/emprestimo-livro` transforma a curtida de um livro de
empréstimo em um pedido. O pedido tem regras e estados próprios, e sua
aprovação precisa emprestar o livro, encerrar os demais pedidos e abrir uma
conversa sem deixar uma operação parcial no banco.

## Decisão

- Criar `src/loans`, com a entidade `LoanRequest` e os casos de uso
  `request-loan`, `list-received-loan-requests`, `list-book-loan-requests`,
  `mark-loan-requests-as-seen`, `approve-loan-request` e
  `list-sent-loan-requests`.
- A aplicação define os gateways de cada corte vertical. O adaptador
  `PrismaLoansGateway` implementa esses contratos; não há importação de código
  de `books` nem de `chat`.
- O domínio grava `loan_requests`, lê os dados públicos de `users`, `cities`,
  `states`, `genres` e `user_genres`, e lê os anúncios e capas de `books`,
  `book_share_types` e `book_photos`.
- As regras ficam na entidade e nos casos de uso. Pedido e aprovação usam
  gateways que travam a linha do livro, entregam ao caso de uso o estado lido
  depois da trava (`requestWithLockedBook` e `approveWithLockedBook`) e gravam
  o que ele devolver, na mesma transação. O adaptador não repete regras: só
  garante a atomicidade e traduz violações de unicidade.
- A trava do livro é o primeiro comando da transação. Com o snapshot
  isolation do MariaDB 11.8, travar depois de uma leitura comum falha (erro
  1020) quando outra transação mudou o livro. Na aprovação, o livro do pedido
  é lido antes da transação (ele nunca muda) e só o livro é travado: travar
  também o pedido gerava deadlock com a aprovação que encerra os outros
  pedidos.
- Na aprovação, o adaptador grava `books.status = LENT`, o pedido aprovado com
  o prazo que a entidade calculou a partir do anúncio lido com a trava, os
  outros pedidos `CLOSED` e as tabelas de conversa do ADR-013 em uma única
  transação. Essas tabelas e colunas constituem o contrato entre os domínios.
  Depois da gravação, os dois participantes recebem `conversation.created`
  pelo WebSocket (ADR-014).
- A atualização de `books` continua condicionada a `status = AVAILABLE` e
  `deleted_at` vazio, como última guarda; perder uma disputa de aprovação gera
  `BOOK_NOT_AVAILABLE` ou `LOAN_REQUEST_NOT_PENDING`, ambos `conflict`.
- A trava serializa criação e aprovação do mesmo livro. A unicidade de
  `(book_id, requester_id)` também protege contra pedidos duplicados
  simultâneos. Pedidos antigos mantêm `LOAN_ALREADY_REQUESTED`, inclusive nos
  estados finais.
- O "visto" recebe os IDs dos pedidos que a tela de quem pediu mostrou e marca
  só os pendentes do livro entre eles. Um pedido que chega depois de a tela
  carregar continua novo.
- Os controllers usam o `SessionGuard` exportado por `AuthModule`, somente
  na infraestrutura, e a proteção CSRF global. As novas escritas também
  usam `RequireOriginGuard` para exigir a presença de `Origin`, como define
  a spec, preservando a política das rotas anteriores.

## Alternativas consideradas

- **Pedidos dentro de `books`:** misturaria a publicação do anúncio com um
  ciclo de decisão entre pessoas, que pode evoluir de forma independente.
- **Criar a conversa depois de confirmar a transação:** permitiria aprovar o
  empréstimo sem criar a conversa em caso de falha.
- **Importar os casos de uso internos de `chat`:** acoplaria cortes verticais
  e tornaria mais difícil manter a mesma transação.

## Consequências

Mudanças nas tabelas compartilhadas exigem revisar os adaptadores dos domínios
que as usam. Os testes unitários cobrem as regras de cada caso de uso com
gateways em memória, e os de integração verificam exclusão no feed, leitura,
aprovação concorrente e rollback integral.
