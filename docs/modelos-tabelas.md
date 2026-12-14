# Modelos de tabelas

Tabelas do cadastro de usuário com verificação de e-mail por código de 6
dígitos, dos estados e cidades do IBGE e dos livros da estante. O schema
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

  city              City               @relation(fields: [cityId], references: [id])
  termsAcceptances  TermsAcceptance[]
  verificationCodes VerificationCode[]
  books             Book[]
  genres            UserGenre[]

  @@map("users")
}

model TermsAcceptance {
  id           String   @id @db.Char(36)
  userId       String   @map("user_id") @db.Char(36)
  termsVersion String   @map("terms_version") @db.VarChar(20)
  acceptedAt   DateTime @map("accepted_at") @db.DateTime(3)

  user User @relation(fields: [userId], references: [id])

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

  owner      User            @relation(fields: [ownerId], references: [id])
  shareTypes BookShareType[]
  photos     BookPhoto[]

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
| `user_id` | `CHAR(36)` | FK para `users` |
| `terms_version` | `VARCHAR(20)` | Versão aceita |
| `accepted_at` | `DATETIME(3)` | |

- Cada usuário aceita cada versão uma única vez (`user_id` + `terms_version`
  únicos).
- Quando os termos mudarem, o novo aceite gera uma nova linha e o histórico é
  preservado.
- A relação impede excluir um usuário que tenha aceites. O tratamento da
  exclusão de conta fica para a spec dessa funcionalidade.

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
| `owner_id` | `CHAR(36)` | FK para `users`: o usuário da sessão na criação |
| `title` | `VARCHAR(200)` | Sem espaços nas pontas |
| `author` | `VARCHAR(150)` | Sem espaços nas pontas |
| `condition` | enum | `LIKE_NEW`, `GOOD`, `WORN` ou `ANNOTATED` |
| `loan_days` | `TINYINT UNSIGNED NULL` | 15, 21 ou 30 com `LOAN`; nulo sem `LOAN` |
| `status` | enum | `AVAILABLE` na criação, ou `PAUSED` |
| `created_at` | `DATETIME(3)` | |
| `updated_at` | `DATETIME(3)` | Atualizado pelo Prisma |
| `deleted_at` | `DATETIME(3) NULL` | Remoção lógica: nulo enquanto o livro existe |

- O índice `(owner_id, created_at)` atende a lista "meus livros", do mais
  novo para o mais antigo.
- A relação com `users` impede apagar um usuário que tem livros.
- A remoção normal é lógica (`deleted_at`). Todas as leituras ignoram livros
  removidos.
- `BookStatus` nasce só com `AVAILABLE` e `PAUSED`. Os outros status entram
  com as specs de match e empréstimo.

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
