# ADR-010: Domínio `books` para os livros da estante

- **Status:** Proposto
- **Data:** 2026-12-14

## Contexto

A spec `docs/specs/cadastro-livro` grava os primeiros livros do BookMatch:
título, autor, conservação, formas de compartilhamento, prazo de empréstimo e
de duas a três fotos guardadas no Garage (ADR-006). Até aqui o backend tinha
os domínios `auth` e `locations` e os módulos técnicos `storage`, `email`,
`prisma` e `health`.

Livros têm vocabulário próprio (conservação, empréstimo, troca, doação,
capa), regras próprias (RN-01 a RN-12 da spec) e um ciclo de vida que não
depende da conta: um livro é publicado, depois pausado ou removido, e vai
ganhar curtidas, matches e empréstimos. As rotas de livros exigem a sessão que
o `auth` emite, e as fotos precisam de tratamento de imagem, que o backend
ainda não fazia.

## Decisão

- Criar o domínio **`src/books`**, com os casos de uso `create-book`,
  `list-my-books` e `get-book-photo`, seguindo o `ARCHITECTURE.md`.
- **Sessão:** o `AuthModule` exporta o `SessionGuard`, com o
  `SessionTokenService` e o `SessionCookies` de que ele depende. As rotas de
  `books` usam `@UseGuards(SessionGuard)` e leem o dono em
  `request.sessionClaims.sub`. É o único ponto em que `books` importa código
  de `auth`, e só na camada `infra`: a `application` de `books` recebe o id do
  usuário como texto e não conhece sessão.
- **Armazenamento:** as fotos são gravadas pelo `ObjectStorageService` do
  módulo técnico `storage`, por um adaptador em `infra`
  (`GarageBookPhotoStorage`). A chave é sempre montada pelo `storageKeys` e não
  é guardada no banco.
- **Tratamento das fotos:** fica atrás do contrato `PhotoProcessor`, na
  `application`. A implementação usa o **`sharp`** (nova dependência), em
  `infra/image`. Os casos de uso são testados com um processador falso, sem
  processar imagens.
- **Upload:** o `multipart/form-data` é lido pelo `FileFieldsInterceptor` do
  `@nestjs/platform-node`, que já traz o Multer, com os arquivos em memória.
  Um interceptor próprio traduz as recusas do Multer para os erros do
  contrato (`413 PHOTO_TOO_LARGE`, `422 VALIDATION_ERROR`). Para o `413`, foi
  criada a categoria de erro `too_large` (veja as atualizações do ADR-003).

## Alternativas consideradas

- **Livros dentro de `auth`:** descartada. Livro não é conta nem sessão, e os
  dois mudam por motivos diferentes.
- **Conferir a sessão em `books` com um guard próprio:** descartada. Repetiria
  a leitura do cookie, a validação do JWT e a limpeza do cookie inválido, que
  já são regras do `auth` (spec `login`).
- **Tratar as imagens com outra biblioteca (`jimp`) ou no frontend só:**
  descartada. O `jimp` é bem mais lento e não lê WebP sem extensões. Tratar só
  no frontend deixaria a API gravar o que o cliente mandasse, com metadados de
  localização. O `sharp` já estava previsto na spec de armazenamento.
- **Ler o multipart com o Multer direto (`multer` como dependência):**
  descartada. O `@nestjs/platform-node` já o traz e o integra ao ciclo da
  requisição.

## Consequências

- `books` depende de `auth` (só do `SessionGuard`) e de `storage`. O `auth`
  não depende de `books`.
- O `sharp` traz um binário nativo como dependência opcional. A imagem de
  produção passou a instalar as dependências opcionais (`npm ci --omit=dev`).
- Os testes e2e de `books` tratam imagens de verdade com o `sharp`, e trocam o
  banco e o Garage por versões em memória.
- O `ApiErrorResponses`, que documenta os erros no Swagger, saiu de `auth`
  para `src/shared/infra/http`, porque passou a ser usado pelos dois domínios.

## Atualizações

- **2026-12-14 — feed de livros da cidade.** A spec
  `docs/specs/descoberta-por-cidade` criou o caso de uso `list-book-feed` e a
  rota `GET /api/books/feed`. O adaptador Prisma de `books` lê `users.city_id`
  e `users.name` direto da tabela `users`, sem importar código de `auth`, como
  o `auth` faz com `cities` (ADR-009). A tabela `users` passa a ser o contrato
  entre os dois domínios: uma mudança nessas colunas exige revisar também o
  `PrismaListBookFeedGateway`. A decisão deste ADR não muda.

- **2026-12-14 — pedidos de empréstimo.** O `BookStatus` ganha `LENT`. A
  aprovação em `loans` grava esse estado junto com pedido e conversa, numa
  transação (ADR-012). O `PrismaListBookFeedGateway` passa a ler
  `loan_requests` e excluir livros já pedidos pelo usuário, em qualquer
  status. `loan_requests` e `books.status` são contratos entre os domínios.
