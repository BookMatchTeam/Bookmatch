# ADR-015: Exclusão da conta pelo `auth`, com cascata no banco

- **Status:** Proposto
- **Data:** 2026-12-14

## Contexto

A spec `docs/specs/excluir-conta` pede que a pessoa exclua a própria conta e
que tudo o que é dela seja apagado. Esses dados estão em três domínios: a
conta, os aceites e os códigos no `auth`; "Sobre mim", foto e gêneros no
`profiles` (ADR-011); os livros, com formas e fotos, no `books` (ADR-010).
Parte dos dados fica no Garage, nas pastas por dono do ADR-006.

Até aqui, `terms_acceptances` e `books` tinham chave estrangeira `RESTRICT`
para `users`: o banco recusava apagar um usuário com aceites ou livros. O
mesmo valia para as tabelas de `loans` e `chat` (ADR-012 e ADR-013), que
apontam para `users`, `books` e umas para as outras.

## Decisão

- **Dono:** a exclusão é um caso de uso do `auth` (`delete-account`), porque
  a conta e a tabela `users` são dele. A rota é `DELETE /api/me`.
- **Banco:** `terms_acceptances.user_id` e `books.owner_id` passam a ser
  `ON DELETE CASCADE`, como já eram `verification_codes` e `user_genres`.
  Também passam a `CASCADE` `loan_requests.book_id`,
  `loan_requests.requester_id`, `conversations.loan_request_id`,
  `conversation_participants.conversation_id`,
  `conversation_participants.user_id` e `messages.conversation_id`: os
  pedidos da pessoa e os dos livros dela somem com as conversas e mensagens,
  inclusive para a outra pessoa. Do mesmo jeito, `trade_likes.book_id`,
  `trade_likes.liker_id`, `trade_matches.first_like_id`,
  `trade_matches.second_like_id` e `conversations.trade_match_id` (ADR-016)
  são `CASCADE`. O
  `auth` apaga só a linha de `users`; o banco apaga o resto na mesma
  instrução. O `auth` não conhece as regras do `books` nem do `profiles`.
- **Arquivos:** antes de apagar, o adaptador Prisma lê os ids de todos os
  livros do usuário (inclusive os removidos logicamente), com a linha do
  usuário travada (`FOR UPDATE`) para que nenhum livro novo escape da lista.
  Depois, o adaptador `GarageAccountFilesStorage` apaga as pastas
  `users/<userId>/` e `books/<bookId>/`, montadas pelo `storageKeys`.
- **Ordem:** o banco vem antes do Garage. Se o banco falhar, nenhum arquivo é
  perdido. Se o Garage falhar, a conta continua excluída e as pastas que
  ficaram vão para o log (`account_files_cleanup_failed`), como na limpeza de
  fotos dos outros domínios.
- **Armazenamento:** o `ObjectStorageService` ganha `deleteFolder(prefix)`,
  que lista e apaga em lote todos os objetos de uma pasta. Ele recusa
  prefixos que não sejam uma pasta de dono, para nunca apagar o bucket.

## Alternativas consideradas

- **Cada domínio apagar o que é seu, por contratos chamados pelo `auth`:**
  descartada por ora. Exigiria uma transação entre domínios ou aceitar
  exclusões pela metade, e o `auth` passaria a depender de `books` e
  `profiles`, que já dependem dele pelo `SessionGuard`.
- **Exclusão lógica da conta (`deleted_at`):** descartada. A spec pede
  exclusão permanente, e todas as leituras teriam de filtrar contas excluídas.
- **Apagar os arquivos antes do banco:** descartada. Uma falha no banco
  deixaria a conta viva sem fotos.

## Consequências

- Qualquer tabela nova ligada a `users` precisa decidir a ação de exclusão.
  Se ela tiver arquivos no Garage, a exclusão da conta precisa conhecer a
  pasta deles.
- O `auth` passa a depender do módulo técnico `storage` e a ler a tabela
  `books` (só os ids), no adaptador Prisma.
- Uma falha no Garage pode deixar arquivos sem dono; eles ficam no log para
  limpeza manual.
