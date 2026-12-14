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
- Na aprovação, o adaptador grava `books.status = LENT`, o pedido aprovado com
  o prazo atual do anúncio, os outros pedidos `CLOSED` e as tabelas de conversa
  do ADR-013 em uma única transação. Essas tabelas e colunas constituem o
  contrato entre os domínios.
- A atualização de `books` exige `status = AVAILABLE` e `deleted_at` vazio.
  Só uma aprovação simultânea pode alterar a linha; perder essa disputa gera
  `BOOK_NOT_AVAILABLE` com categoria `conflict`.
- A criação de pedidos bloqueia a linha do livro dentro da transação e confere
  novamente a disponibilidade. Isso serializa criação e aprovação do mesmo
  livro. A unicidade de `(book_id, requester_id)` também protege contra pedidos
  duplicados simultâneos. Pedidos antigos mantêm `LOAN_ALREADY_REQUESTED`,
  inclusive nos estados finais.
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
que as usam. Os testes de integração verificam exclusão no feed, leitura,
aprovação concorrente e rollback integral. Não há dependências novas.
