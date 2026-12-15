# Modelos de tabelas

Tabelas do cadastro de usuário com verificação de e-mail por código de 6
dígitos, dos estados e cidades do IBGE, dos livros da estante, dos pedidos e das
conversas de empréstimo. O schema
fica em `backend/prisma/schema.prisma`.

## Relações

```mermaid
erDiagram
  users ||--|{ terms_acceptances : "aceita"
  users ||--o{ verification_codes : "recebe"
  states ||--|{ cities : "tem"
  cities ||--o{ users : "é a cidade de"
  users ||--o{ user_genres : "escolhe"
  genres ||--o{ user_genres : "associa"
  users ||--o{ books : "oferece"
  books ||--|{ book_share_types : "aceita"
  books ||--|{ book_photos : "tem"
  users ||--o{ loan_requests : "pede"
  books ||--o{ loan_requests : "recebe"
  loan_requests ||--o| conversations : "abre na aprovação"
  conversations ||--|{ conversation_participants : "tem dois"
  users ||--o{ conversation_participants : "participa"
  conversations ||--|{ messages : "contém"
  users o|--o{ messages : "envia texto"

  users {
    string id PK
    string name
    string email UK
    string password_hash "opcional"
    string google_subject UK "opcional"
    string profile_photo_id "opcional"
    string bio "opcional, até 300 caracteres"
    datetime profile_prompt_seen_at "opcional"
    int city_id FK
    enum status
    datetime created_at
    datetime updated_at
  }

  genres {
    string id PK "slug fixo"
    string name UK
  }

  user_genres {
    string user_id PK, FK
    string genre_id PK, FK
  }

  terms_acceptances {
    string id PK
    string user_id FK
    string terms_version
    datetime accepted_at
  }

  states {
    int id PK "código do IBGE"
    string uf UK
    string name
  }

  cities {
    int id PK "código do IBGE"
    string name
    int state_id FK
  }

  verification_codes {
    string id PK
    string user_id FK
    enum purpose
    string code_hash
    int attempts
    datetime expires_at
    datetime consumed_at
    datetime invalidated_at
    datetime created_at
  }

  books {
    string id PK
    string owner_id FK
    string title
    string author
    enum condition
    int loan_days "opcional"
    enum status
    datetime created_at
    datetime updated_at
    datetime deleted_at "opcional"
  }

  book_share_types {
    string book_id PK, FK
    enum share_type PK
  }

  book_photos {
    string id PK
    string book_id FK
    enum role
    int width
    int height
    int size_bytes
    datetime created_at
  }
```

- Um usuário tem **pelo menos um** aceite de termos: o cadastro cria o usuário
  e o aceite na mesma transação.
- Um usuário tem **zero ou mais** códigos de verificação: cada envio ou
  reenvio gera um código novo.
- Uma conta tem senha, vínculo Google ou ambos. Pelo menos um é obrigatório.
- Todo usuário tem uma cidade (`city_id`). O estado do usuário é o da cidade.
- Um usuário tem **zero ou uma** foto de perfil (`profile_photo_id`). Só a
  atual é guardada: a anterior é apagada do Garage na troca.
- O usuário escolhe de zero a cinco gêneros, substituídos junto com `bio` em
  uma transação. `user_genres` tem chave composta e índice em `genre_id`.
  Excluir a conta apaga suas associações; excluir gênero em uso é recusado.
- Excluir a conta (spec `excluir-conta`) apaga a linha de `users`, e o banco
  apaga em cascata aceites, códigos, gêneros escolhidos e livros, com as
  formas e fotos de cada um, os pedidos de empréstimo feitos ou recebidos e
  as curtidas de troca feitas ou recebidas, com os matches, as conversas e as
  mensagens. Os arquivos no Garage são apagados pela API
  (ADR-015).
- `bio` vazia vira `NULL`; `profile_prompt_seen_at` começa em `NULL` inclusive
  para contas antigas e guarda a primeira exibição do convite, sem sobrescrita.
  Essas colunas e as tabelas de gêneros são gravadas apenas por `profiles`.
- Um estado tem **um ou mais** municípios.
- Um usuário tem **zero ou mais** livros. Um livro tem **de 1 a 3** formas de
  compartilhamento e **de 2 a 3** fotos, no máximo uma por papel. Os mínimos
  são garantidos pelo caso de uso, porque o banco não os expressa.

## Convenções

- Modelos e campos em inglês, como o restante do código.
- Tabelas e colunas em snake_case, via `@@map` e `@map`.
- IDs UUID v7 em `Char(36)`, gerados pela aplicação (`IdGenerator`), sem
  `@default` no banco. Exceção: `states` e `cities` usam os códigos do IBGE
  (ADR-008), e `genres` usa slugs fixos criados pela migration (ADR-011).
- Datas de criação e de eventos vêm da aplicação (`Clock`), sem
  `@default(now())`.

## Schema

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "mysql"
}

// Convencoes (detalhes em docs/modelos-tabelas.md):
// - IDs UUID v7 gerados pela aplicacao (IdGenerator), sem @default no banco.
//   Excecao: estados e cidades usam os codigos do IBGE (ADR-008).
// - Datas de criacao e de eventos vem da aplicacao (Clock), sem @default(now()).
// - Tabelas e colunas em snake_case via @@map e @map.

enum UserStatus {
  PENDING_VERIFICATION
  ACTIVE
}

enum VerificationPurpose {
  EMAIL_VERIFICATION
  PASSWORD_RESET
}

model User {
  id                  String     @id @db.Char(36)
  name                String     @db.VarChar(100)
  email               String     @unique @db.VarChar(254)
  passwordHash        String?    @map("password_hash") @db.VarChar(255)
  googleSubject       String?    @unique @map("google_subject") @db.VarChar(255)
  profilePhotoId      String?    @map("profile_photo_id") @db.Char(36)
  bio                 String?    @db.VarChar(300)
  profilePromptSeenAt DateTime?  @map("profile_prompt_seen_at") @db.DateTime(3)
  cityId              Int        @map("city_id") @db.UnsignedInt
  status              UserStatus
  createdAt           DateTime   @map("created_at") @db.DateTime(3)
  updatedAt           DateTime   @updatedAt @map("updated_at") @db.DateTime(3)

  city              City                      @relation(fields: [cityId], references: [id])
  termsAcceptances  TermsAcceptance[]
  verificationCodes VerificationCode[]
  books             Book[]
  genres            UserGenre[]
  loanRequests      LoanRequest[]
  conversations     ConversationParticipant[]
  messages          Message[]

  @@map("users")
}

model TermsAcceptance {
  id           String   @id @db.Char(36)
  userId       String   @map("user_id") @db.Char(36)
  termsVersion String   @map("terms_version") @db.VarChar(20)
  acceptedAt   DateTime @map("accepted_at") @db.DateTime(3)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, termsVersion])
  @@map("terms_acceptances")
}

model VerificationCode {
  id            String              @id @db.Char(36)
  userId        String              @map("user_id") @db.Char(36)
  purpose       VerificationPurpose
  codeHash      String              @map("code_hash") @db.Char(64)
  attempts      Int                 @default(0)
  expiresAt     DateTime            @map("expires_at") @db.DateTime(3)
  consumedAt    DateTime?           @map("consumed_at") @db.DateTime(3)
  invalidatedAt DateTime?           @map("invalidated_at") @db.DateTime(3)
  createdAt     DateTime            @map("created_at") @db.DateTime(3)

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, purpose, createdAt])
  @@map("verification_codes")
}

enum BookCondition {
  LIKE_NEW
  GOOD
  WORN
  ANNOTATED
}

enum BookStatus {
  AVAILABLE
  PAUSED
  LENT
}

enum ShareType {
  LOAN
  TRADE
  DONATION
}

enum BookPhotoRole {
  COVER
  PAGES
  DETAIL
}

model Book {
  id        String        @id @db.Char(36)
  ownerId   String        @map("owner_id") @db.Char(36)
  title     String        @db.VarChar(200)
  author    String        @db.VarChar(150)
  condition BookCondition
  loanDays  Int?          @map("loan_days") @db.UnsignedTinyInt
  status    BookStatus
  createdAt DateTime      @map("created_at") @db.DateTime(3)
  updatedAt DateTime      @updatedAt @map("updated_at") @db.DateTime(3)
  deletedAt DateTime?     @map("deleted_at") @db.DateTime(3)

  owner        User            @relation(fields: [ownerId], references: [id], onDelete: Cascade)
  shareTypes   BookShareType[]
  photos       BookPhoto[]
  loanRequests LoanRequest[]

  @@index([ownerId, createdAt])
  @@map("books")
}

model BookShareType {
  bookId    String    @map("book_id") @db.Char(36)
  shareType ShareType @map("share_type")

  book Book @relation(fields: [bookId], references: [id], onDelete: Cascade)

  @@id([bookId, shareType])
  @@map("book_share_types")
}

model BookPhoto {
  id        String        @id @db.Char(36)
  bookId    String        @map("book_id") @db.Char(36)
  role      BookPhotoRole
  width     Int           @db.UnsignedSmallInt
  height    Int           @db.UnsignedSmallInt
  sizeBytes Int           @map("size_bytes") @db.UnsignedInt
  createdAt DateTime      @map("created_at") @db.DateTime(3)

  book Book @relation(fields: [bookId], references: [id], onDelete: Cascade)

  @@unique([bookId, role])
  @@map("book_photos")
}

// Estados e municipios do IBGE, populados pela migration gerada por
// scripts/ibge/generate-locations-migration.ts (ADR-008).
model State {
  id     Int    @id @db.UnsignedTinyInt
  uf     String @unique @db.Char(2)
  name   String @db.VarChar(50)
  cities City[]

  @@map("states")
}

model City {
  id      Int    @id @db.UnsignedInt
  name    String @db.VarChar(100)
  stateId Int    @map("state_id") @db.UnsignedTinyInt

  state State  @relation(fields: [stateId], references: [id])
  users User[]

  @@index([stateId, name])
  @@map("cities")
}

// Catálogo fixo: slugs definidos pela migration, exceção ao UUID v7 (ADR-011).
model Genre {
  id    String      @id @db.VarChar(40)
  name  String      @unique @db.VarChar(60)
  users UserGenre[]

  @@map("genres")
}

model UserGenre {
  userId  String @map("user_id") @db.Char(36)
  genreId String @map("genre_id") @db.VarChar(40)
  user    User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  genre   Genre  @relation(fields: [genreId], references: [id], onDelete: Restrict)

  @@id([userId, genreId])
  @@index([genreId])
  @@map("user_genres")
}

enum LoanRequestStatus {
  PENDING
  APPROVED
  CLOSED
}

enum MessageKind {
  TEXT
  LOAN_APPROVED
}

model LoanRequest {
  id          String            @id @db.Char(36)
  bookId      String            @map("book_id") @db.Char(36)
  requesterId String            @map("requester_id") @db.Char(36)
  status      LoanRequestStatus
  loanDays    Int?              @map("loan_days") @db.UnsignedTinyInt
  seenAt      DateTime?         @map("seen_at") @db.DateTime(3)
  approvedAt  DateTime?         @map("approved_at") @db.DateTime(3)
  closedAt    DateTime?         @map("closed_at") @db.DateTime(3)
  createdAt   DateTime          @map("created_at") @db.DateTime(3)

  book         Book          @relation(fields: [bookId], references: [id], onDelete: Cascade)
  requester    User          @relation(fields: [requesterId], references: [id], onDelete: Cascade)
  conversation Conversation?

  @@unique([bookId, requesterId])
  @@index([bookId, status, createdAt])
  @@index([requesterId, createdAt])
  @@map("loan_requests")
}

model Conversation {
  id            String   @id @db.Char(36)
  loanRequestId String   @unique @map("loan_request_id") @db.Char(36)
  lastMessageAt DateTime @map("last_message_at") @db.DateTime(3)
  createdAt     DateTime @map("created_at") @db.DateTime(3)

  loanRequest  LoanRequest               @relation(fields: [loanRequestId], references: [id], onDelete: Cascade)
  participants ConversationParticipant[]
  messages     Message[]

  @@map("conversations")
}

model ConversationParticipant {
  conversationId String    @map("conversation_id") @db.Char(36)
  userId         String    @map("user_id") @db.Char(36)
  lastReadAt     DateTime? @map("last_read_at") @db.DateTime(3)

  conversation Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  user         User         @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@id([conversationId, userId])
  @@index([userId])
  @@map("conversation_participants")
}

model Message {
  id             String      @id @db.Char(36)
  conversationId String      @map("conversation_id") @db.Char(36)
  senderId       String?     @map("sender_id") @db.Char(36)
  kind           MessageKind
  body           String?     @db.VarChar(1000)
  createdAt      DateTime    @map("created_at") @db.DateTime(3)

  conversation Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  sender       User?        @relation(fields: [senderId], references: [id])

  @@index([conversationId, createdAt])
  @@map("messages")
}
```

## Tabelas

### `users`

| Coluna | Tipo | Observação |
|---|---|---|
| `id` | `CHAR(36)` | UUID v7 |
| `name` | `VARCHAR(100)` | |
| `email` | `VARCHAR(254)` | Único. Salvo em minúsculas e sem espaços |
| `password_hash` | `VARCHAR(255) NULL` | Hash opcional; contas criadas pelo Google não têm senha |
| `google_subject` | `VARCHAR(255) NULL` | Identificador único da conta Google; não muda com o e-mail |
| `profile_photo_id` | `CHAR(36) NULL` | UUID v7 da foto de perfil atual, gravada pelo domínio `profiles`. O arquivo fica no Garage em `users/<id>/profile-photo/<profile_photo_id>.webp`. `NULL` sem foto (spec `foto-perfil`) |
| `bio` | `VARCHAR(300) NULL` | Sobre mim, sem espaços nas pontas; vazio vira `NULL` |
| `profile_prompt_seen_at` | `DATETIME(3) NULL` | Primeira exibição do convite opcional; `NULL` enquanto pendente |
| `city_id` | `INT UNSIGNED` | FK para `cities`. Cidade onde a pessoa mora |
| `status` | enum | Ver [estados do usuário](#estados-do-usuário) |
| `created_at` | `DATETIME(3)` | |
| `updated_at` | `DATETIME(3)` | Atualizado pelo Prisma |

### `genres`

Catálogo fixo de 12 gêneros criado pela migration `add_profile_about_and_genres`.

| Coluna | Tipo | Observação |
|---|---|---|
| `id` | `VARCHAR(40)` | Slug fixo; chave primária (ADR-011) |
| `name` | `VARCHAR(60)` | Nome único, exibido em ordem alfabética |

### `user_genres`

| Coluna | Tipo | Observação |
|---|---|---|
| `user_id` | `CHAR(36)` | FK para `users`, com exclusão em cascata |
| `genre_id` | `VARCHAR(40)` | FK para `genres`, com exclusão restrita |

A chave primária é `(user_id, genre_id)`; há índice em `genre_id`.
O limite de cinco escolhas pertence à aplicação. Não guarda datas.

### `states`

Os 27 estados do IBGE. Populada pela migration gerada por
`npm run locations:generate-migration` (ADR-008).

| Coluna | Tipo | Observação |
|---|---|---|
| `id` | `TINYINT UNSIGNED` | Código do IBGE, com 2 dígitos |
| `uf` | `CHAR(2)` | Sigla em maiúsculas, única |
| `name` | `VARCHAR(50)` | Nome como o IBGE devolve |

### `cities`

Os municípios do IBGE, populados pela mesma migration de `states`.

| Coluna | Tipo | Observação |
|---|---|---|
| `id` | `INT UNSIGNED` | Código do IBGE, com 7 dígitos |
| `name` | `VARCHAR(100)` | Nome como o IBGE devolve, com acentos e apóstrofos |
| `state_id` | `TINYINT UNSIGNED` | FK para `states` |

- A ordenação `utf8mb4_unicode_ci` faz a busca por nome ignorar maiúsculas e
  acentos.
- O índice `(state_id, name)` atende a busca de cidades de um estado.
- As tabelas não têm datas: o histórico de mudanças fica nas migrations, que
  nunca apagam estados nem municípios.

### `terms_acceptances`

Registra qual versão dos termos de uso e da política de privacidade cada
usuário aceitou e quando. O checkbox obrigatório garante o aceite; esta
tabela é a prova dele.

| Coluna | Tipo | Observação |
|---|---|---|
| `id` | `CHAR(36)` | UUID v7 |
| `user_id` | `CHAR(36)` | FK para `users`. Apagado junto com o usuário |
| `terms_version` | `VARCHAR(20)` | Versão aceita |
| `accepted_at` | `DATETIME(3)` | |

- Cada usuário aceita cada versão uma única vez (`user_id` + `terms_version`
  únicos).
- Quando os termos mudarem, o novo aceite gera uma nova linha e o histórico é
  preservado.
- Os aceites são apagados junto com o usuário quando a conta é excluída
  (spec `excluir-conta`).

### `verification_codes`

Códigos de 6 dígitos de uso único. O campo `purpose` permite reaproveitar a
tabela na recuperação de senha.

| Coluna | Tipo | Observação |
|---|---|---|
| `id` | `CHAR(36)` | UUID v7 |
| `user_id` | `CHAR(36)` | FK para `users`. Apagado junto com o usuário |
| `purpose` | enum | `EMAIL_VERIFICATION` ou `PASSWORD_RESET` |
| `code_hash` | `CHAR(64)` | HMAC-SHA-256 do código com chave secreta do servidor |
| `attempts` | `INT` | Tentativas erradas |
| `expires_at` | `DATETIME(3)` | Fim da validade |
| `consumed_at` | `DATETIME(3)` | Preenchido quando o código é usado com sucesso |
| `invalidated_at` | `DATETIME(3)` | Preenchido quando um reenvio gera outro código |
| `created_at` | `DATETIME(3)` | Usado para contar os reenvios por período |

- O código nunca é salvo em texto puro. Com 6 dígitos há só 1 milhão de
  combinações; o HMAC impede testar todas sem a chave do servidor.
- O índice `(user_id, purpose, created_at)` permite contar os envios recentes
  sem tabela de contadores.

### `books`

Livros oferecidos na estante de uma pessoa (spec `docs/specs/cadastro-livro`).

| Coluna | Tipo | Observação |
|---|---|---|
| `id` | `CHAR(36)` | UUID v7 |
| `owner_id` | `CHAR(36)` | FK para `users`: o usuário da sessão na criação. Apagado junto com o usuário |
| `title` | `VARCHAR(200)` | Sem espaços nas pontas |
| `author` | `VARCHAR(150)` | Sem espaços nas pontas |
| `condition` | enum | `LIKE_NEW`, `GOOD`, `WORN` ou `ANNOTATED` |
| `loan_days` | `TINYINT UNSIGNED NULL` | 15, 21 ou 30 com `LOAN`; nulo sem `LOAN` |
| `status` | enum | `AVAILABLE` na criação, `PAUSED` ou `LENT` |
| `created_at` | `DATETIME(3)` | |
| `updated_at` | `DATETIME(3)` | Atualizado pelo Prisma |
| `deleted_at` | `DATETIME(3) NULL` | Remoção lógica: nulo enquanto o livro existe |

- O índice `(owner_id, created_at)` atende a lista "meus livros", do mais
  novo para o mais antigo.
- Excluir a conta apaga fisicamente todos os livros do usuário, inclusive os
  removidos logicamente, e com eles as formas e as fotos (spec
  `excluir-conta`). A API apaga a pasta `books/<book_id>/` de cada um.
- A remoção normal é lógica (`deleted_at`). Todas as leituras ignoram livros
  removidos.
- `BookStatus` aceita `AVAILABLE`, `PAUSED` e `LENT`. A aprovação pelo
  domínio `loans` grava `LENT` na mesma transação de pedido e conversa.
  O feed exclui livros já pedidos pelo usuário, em qualquer status do pedido.

### `book_share_types`

Formas de compartilhamento aceitas por um livro: uma linha por forma.

| Coluna | Tipo | Observação |
|---|---|---|
| `book_id` | `CHAR(36)` | FK para `books`. Apagada junto com o livro |
| `share_type` | enum | `LOAN`, `TRADE` ou `DONATION` |

- A chave primária `(book_id, share_type)` impede repetir uma forma.

### `book_photos`

Fotos de um livro. O arquivo fica no Garage, na chave
`books/<book_id>/photos/<id>.webp`, montada pelo `storageKeys` e nunca
guardada no banco.

| Coluna | Tipo | Observação |
|---|---|---|
| `id` | `CHAR(36)` | UUID v7. É o `photoId` da chave no Garage |
| `book_id` | `CHAR(36)` | FK para `books`. Apagada junto com o livro |
| `role` | enum | `COVER`, `PAGES` ou `DETAIL`: o campo em que a foto chegou |
| `width`, `height` | `SMALLINT UNSIGNED` | Medidas do WebP gravado |
| `size_bytes` | `INT UNSIGNED` | Tamanho do WebP gravado |
| `created_at` | `DATETIME(3)` | |

- `(book_id, role)` é único: no máximo uma foto por papel.
- Não há `content_type`: toda foto é WebP.
- `book_share_types` e `book_photos` são apagadas em cascata quando a linha
  do livro é apagada. Isso só acontece num apagamento físico, porque a
  remoção normal é lógica. Os arquivos no Garage não são apagados pelo banco:
  quem apagar o livro precisa apagar a pasta `books/<book_id>/`.

### `loan_requests`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `Char(36)` | UUID v7 |
| `book_id` | FK `books` | Livro pedido |
| `requester_id` | FK `users` | Quem pediu |
| `status` | `LoanRequestStatus` | [RN-07](specs/emprestimo-livro/spec.md), [RN-21](specs/emprestimo-livro/spec.md) |
| `loan_days` | `UnsignedTinyInt`, opcional | Prazo copiado do livro na aprovação ([RN-21](specs/emprestimo-livro/spec.md)). Vazio nos outros status |
| `seen_at` | `DateTime(3)`, opcional | Quando o dono viu o pedido ([RN-18](specs/emprestimo-livro/spec.md)) |
| `approved_at` | `DateTime(3)`, opcional | [RN-21](specs/emprestimo-livro/spec.md) |
| `closed_at` | `DateTime(3)`, opcional | [RN-21](specs/emprestimo-livro/spec.md) |
| `created_at` | `DateTime(3)` | Ordem das listas e "Pediu há" ([RN-16](specs/emprestimo-livro/spec.md), [RN-26](specs/emprestimo-livro/spec.md)) |

- Único em `(book_id, requester_id)`: garante a [RN-06](specs/emprestimo-livro/spec.md) também em pedidos
  simultâneos. O adaptador traduz a violação para `LOAN_ALREADY_REQUESTED`.
- Índices em `(book_id, status, created_at)`, para Pedidos e quem pediu, e
  em `(requester_id, created_at)`, para Enviados e a exclusão no feed ([RN-09](specs/emprestimo-livro/spec.md)).

Transições do pedido:

```text
PENDING --aprovado pelo dono--> APPROVED
PENDING --outro pedido do livro aprovado--> CLOSED
```

`APPROVED` e `CLOSED` são finais nesta spec.

Transições do livro: `AVAILABLE --pedido aprovado--> LENT`. `LENT` é final
nesta spec (a devolução terá spec própria).

### `conversations`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `Char(36)` | UUID v7 |
| `loan_request_id` | FK `loan_requests`, único | Um pedido aprovado tem uma conversa ([RN-28](specs/emprestimo-livro/spec.md)) |
| `last_message_at` | `DateTime(3)` | Ordem da lista de conversas. Atualizada a cada mensagem |
| `created_at` | `DateTime(3)` | Momento da aprovação |

O tipo da conversa (`LOAN`), o livro e o prazo vêm do pedido. Por isso, não
são repetidos aqui. Índice em `last_message_at` não é preciso: a lista parte
dos participantes.

### `conversation_participants`

| Coluna | Tipo | Regra |
|---|---|---|
| `conversation_id` | FK `conversations` | Chave composta com `user_id` |
| `user_id` | FK `users` | Dono do livro ou quem pediu |
| `last_read_at` | `DateTime(3)`, opcional | [RN-31](specs/emprestimo-livro/spec.md), [RN-32](specs/emprestimo-livro/spec.md) |

Índice em `user_id`, para listar as conversas de uma pessoa. Toda conversa tem
exatamente dois participantes. O caso de uso de aprovação garante isso.

### `messages`

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `Char(36)` | UUID v7 |
| `conversation_id` | FK `conversations` | — |
| `sender_id` | FK `users`, opcional | Vazio só em `LOAN_APPROVED` ([RN-29](specs/emprestimo-livro/spec.md)) |
| `kind` | `MessageKind` | [RN-29](specs/emprestimo-livro/spec.md) |
| `body` | `VarChar(1000)`, opcional | Texto já sem espaços nas pontas ([RN-30](specs/emprestimo-livro/spec.md)). Vazio em `LOAN_APPROVED` |
| `created_at` | `DateTime(3)` | Ordem das mensagens e não lidas ([RN-31](specs/emprestimo-livro/spec.md)) |

Índice em `(conversation_id, created_at)`. A tabela usa `utf8mb4`, como as
demais, e o limite de 1000 é contado em caracteres Unicode (code points), como
a bio do perfil (perfil-sobre).


A migration `emprestimo_livro` cria essas tabelas e acrescenta `LENT`. A
migration `cascade_loans_and_chat_on_deletion` põe exclusão em cascata nas
relações: excluir a conta apaga os pedidos feitos pela pessoa e os recebidos
nos livros dela, com as conversas, participantes e mensagens
([excluir-conta RN-04](specs/excluir-conta/spec.md)). O domínio `loans` cria a conversa e o
`chat` grava as mensagens seguintes e a leitura de cada participante.

## Estados

### Estados do usuário

```text
          cadastro
             │
             ▼
  ┌──────────────────────┐   código correto   ┌────────┐
  │ PENDING_VERIFICATION │ ─────────────────▶ │ ACTIVE │
  └──────────────────────┘                    └────────┘
   não consegue fazer login                    faz login
```

### Estados do código de verificação

O estado do código não é uma coluna: ele é calculado a partir das datas e das
tentativas. A expiração depende do relógio, então uma coluna de status
precisaria de um processo para marcar os códigos vencidos.

```text
                    ┌─▶ CONSUMIDO    consumed_at preenchido
                    │
  ATIVO ────────────┼─▶ INVALIDADO   invalidated_at preenchido
  (recém-criado)    │
                    ├─▶ EXPIRADO     agora > expires_at
                    │
                    └─▶ BLOQUEADO    attempts no limite
```

Um código só é aceito quando está **ativo**: não consumido, não invalidado,
dentro da validade, abaixo do limite de tentativas e com o hash
correspondente ao valor informado.
