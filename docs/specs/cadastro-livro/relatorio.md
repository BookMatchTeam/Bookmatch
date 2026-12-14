# Relatório: Cadastro de livro na estante

- **Spec:** [spec.md](./spec.md)
- **Escopo:** backend e frontend
- **Status:** concluída (o frontend falta testar em celular, veja Pendências)
- **Branch:** feat/cadastro-livro

## Resumo

O backend ganhou o domínio `books`, com as tabelas `books`, `book_share_types`
e `book_photos` e as rotas `POST /api/books`, `GET /api/me/books` e
`GET /api/books/:bookId/photos/:photoId`. As fotos são tratadas com o `sharp` e
gravadas no Garage. No frontend, o fluxo de adicionar livro usa a câmera do
aparelho e publica na API, e a aba Ofereço lista os livros gravados.

## Desvios da spec

| Referência | O que mudou | Motivo |
|---|---|---|
| RN-12, CA-18 | Na limpeza, a API apaga também a foto cuja gravação falhou, e não só as que já tinham sido gravadas | Uma gravação que expira pode ter chegado ao Garage mesmo assim. Apagar uma chave que não existe não é erro |
| ADR-010 | Mantido o número 010 da spec, mas o índice de ADRs ia só até o 007 | Confirmar se 008 e 009 estão reservados. Se não estiverem, renomear para 008 |

## Decisões fora da spec

- O `413` precisava de uma categoria de erro nova: `too_large`, registrada nas
  atualizações do ADR-003 e no `ARCHITECTURE.md`.
- O `ApiErrorResponses` (Swagger) saiu de `auth` e foi para
  `src/shared/infra/http`, porque passou a ser usado pelos dois domínios.
- O `AuthModule` exporta o `SessionGuard` junto com o `SessionTokenService` e
  o `SessionCookies`, de que ele depende.
- Um `loanDays` que não é número (`abc`) responde `422` `VALIDATION_ERROR`.
  Um campo de texto desconhecido também.
- O Dockerfile de produção passou a instalar as dependências opcionais
  (`npm ci --omit=dev`). Sem elas, o binário nativo do `sharp` não entra na
  imagem e a API não sobe. Isso foi conferido com um build da imagem `runtime`.
- Frontend: o título e o autor começam vazios. Também saiu o aviso
  "Reconhecemos o livro pela capa", porque o reconhecimento está fora de
  escopo.
- Frontend: a publicação tem tempo limite de 60 s, contra 15 s nas outras
  chamadas, porque leva até 3 fotos.
- Frontend: se a estante não recarregar depois de publicar, a comemoração mostra
  a contagem anterior + 1 e a estante é invalidada. A publicação não falha
  por isso.
- Frontend: as fotos de exemplo `public/mock/books/macunaima-*.jpg`, usadas só
  pela câmera simulada, foram removidas.

## Critérios de aceite

| CA | Situação | Teste |
|---|---|---|
| CA-01 | coberto | `test/books/create-book.e2e-spec.ts` › "publica o livro com as fotos em WebP"; `prisma-books.gateway.int-spec.ts` › "grava o livro, as formas e as fotos" |
| CA-02 | coberto | `garage-book-photo-storage.int-spec.ts` › "grava em books/<bookId>/photos/<photoId>.webp" |
| CA-03 | coberto | `create-book.use-case.spec.ts` › "publica com capa, páginas e detalhe"; e2e › "publica com detalhe e sem empréstimo" |
| CA-04 | coberto | `create-book.use-case.spec.ts` › "grava título e autor sem os espaços das pontas" |
| CA-05 | coberto | `book-title.vo.spec.ts`, `book-author.vo.spec.ts`; e2e › "título só com espaços" |
| CA-06 | coberto | `book-condition.vo.spec.ts`; e2e › "conservação NEW" |
| CA-07 | coberto | `sharing.vo.spec.ts`; e2e › "LOAN repetido" |
| CA-08 | coberto | `sharing.vo.spec.ts`; e2e › "TRADE com prazo" |
| CA-09 | coberto | `create-book.use-case.spec.ts` › "publica sem empréstimo"; int › "grava loan_days nulo" |
| CA-10 | coberto | e2e › "recusa sem a foto das páginas" |
| CA-11 | coberto | e2e › "dois arquivos em cover", "arquivo no campo extra" |
| CA-12 | coberto | e2e › "recusa um arquivo com 10 MB + 1 byte" |
| CA-13 | coberto | e2e › "recusa um PDF enviado como JPEG"; `sharp-photo-processor.spec.ts` |
| CA-14 | coberto | `sharp-photo-processor.spec.ts` › "JPEG truncado", "mais de 40 megapixels"; e2e › "JPEG truncado" |
| CA-15 | coberto | `sharp-photo-processor.spec.ts` › "aceita PNG e WebP"; e2e › CA-01 (capa JPEG, páginas PNG) |
| CA-16 | coberto | `sharp-photo-processor.spec.ts` › "gira pelo EXIF, reduz para 1600 px..." |
| CA-17 | coberto | `sharp-photo-processor.spec.ts` › "não amplia uma foto menor que 1600 px" |
| CA-18 | coberto | `create-book.use-case.spec.ts` e e2e › "quando o armazenamento falha" |
| CA-19 | coberto | `create-book.use-case.spec.ts` e e2e › "quando o banco falha" |
| CA-20 | coberto | `garage-book-photo-storage.spec.ts` › "registra as chaves que ficaram quando apagar falha" |
| CA-21 | coberto | e2e › "registra book_created sem título nem autor" |
| CA-22 | coberto | e2e › "exige sessão" (criação) e "exige sessão em %s" (lista e foto) |
| CA-23 | coberto | e2e › "exige o header X-BookMatch-Client" |
| CA-24 | coberto | e2e › "quatro arquivos", "campo de texto com 2 KB" |
| CA-25 | coberto | `list-my-books.use-case.spec.ts`, int e `my-books-and-photos.e2e-spec.ts` |
| CA-26 | coberto | `list-my-books.use-case.spec.ts`, int e e2e › "não lista livros removidos" |
| CA-27 | coberto | e2e › "entrega o WebP com cache imutável a %s, dono ou não" |
| CA-28 | coberto | `get-book-photo.use-case.spec.ts`; e2e › "responde 404 para a foto %s" |
| CA-29 | coberto | e2e › "foto de um livro removido", "sem arquivo no armazenamento" |
| CA-30 a CA-41 | implementado, sem teste automatizado | O frontend não tem suíte de testes. Só passaram lint e build. Não houve teste em navegador nesta sessão |

## Para quem integra

- O endereço da foto (`photos[].url`) é relativo à raiz da API. O frontend usa
  `buildApiUrl(url)` (exportado por `@/services/api`) no `<img>`.
- A aba Ofereço não tem curtidas nem matches na API: o card mostra 0 até as
  specs de descoberta e de match.
- Nenhuma variável de ambiente nova. A migration `create_books` roda pelo
  serviço `migrate` no deploy.
- Para gerar uma migration localmente, `prisma migrate dev` precisa de um
  usuário que crie o banco sombra. O usuário `bookmatch` não pode. Use o root
  só nesse comando:
  `DATABASE_URL="mysql://root:bookmatch_root_dev@localhost:3306/bookmatch"`.

## Pendências

- Testar o fluxo no celular (câmera com `capture`, galeria, foto HEIC no
  computador) e em navegador, conferindo os CA-30 a CA-41.
- Item "Classificar o status `413`" do cliente HTTP (`contrato-api.md`)
  continua aberto. Hoje a revisão mostra a `message` da API.
- Remoção de livro: apagar a pasta `books/<bookId>/` no Garage, porque o
  cascade do banco não chega lá.
