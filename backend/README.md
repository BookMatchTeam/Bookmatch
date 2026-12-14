# BookMatch Backend

API REST modular do BookMatch, construída com NestJS 12, ESM, Vitest,
NodeAdapter, Prisma ORM 7 e MariaDB.

## Pré-requisitos

- Node.js 22.22.3+ na linha 22, ou Node.js 24.15+
- npm
- Docker com Docker Compose para o banco e o armazenamento de arquivos locais

## Preparação

```bash
cp .env.example .env   # gere chaves distintas para VERIFICATION_CODE_SECRET e SESSION_JWT_SECRET: openssl rand -hex 32
npm install
npm run db:up          # MariaDB e Garage (armazenamento de arquivos)
npm run prisma:generate
npx prisma migrate deploy
```

### Configuração do Gmail

O desenvolvimento e a produção enviam e-mails por uma conta Gmail pessoal.
Para configurar:

1. Ative a verificação em duas etapas na conta Google.
2. Crie uma senha de app em <https://myaccount.google.com/apppasswords>.
3. Preencha `SMTP_USER`, `SMTP_PASSWORD` e `EMAIL_FROM_ADDRESS` no `.env` com
   essa conta e senha. `EMAIL_FROM_ADDRESS` precisa ser igual a `SMTP_USER`.

A senha de app pode ser colada com os espaços exibidos pelo Google. Trocar a
senha da conta revoga as senhas de app, e uma conta Gmail pessoal tem cota
diária de envios. Em produção, use uma conta exclusiva desse ambiente.

### Configuração do login com Google

Crie uma credencial OAuth para aplicativo web no Google Cloud e cadastre o
endereço de callback como URI de redirecionamento autorizada. Preencha
`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` e
`FRONTEND_URL` no `.env` conforme `.env.example`. Enquanto a tela de
consentimento estiver em modo de teste, cadastre os usuários de teste no
Google Cloud. O callback de desenvolvimento é
`http://localhost:3000/api/auth/google/callback`.

Para alterar o schema, crie uma migration nova:

```bash
npm run prisma:migrate -- --name <nome>
```

### Estados e cidades do IBGE

As tabelas `states` e `cities` têm os 27 estados e todos os municípios do
IBGE, com os códigos do IBGE como chave (ADR-008). Elas são populadas por uma
migration comum, aplicada pelo `prisma migrate deploy` em todos os ambientes:
a API nunca consulta o IBGE.

Quando o IBGE criar ou renomear municípios, gere uma migration nova com os
dados atuais e aplique-a:

```bash
npm run locations:generate-migration
npm run prisma:migrate
```

O script (`scripts/ibge/generate-locations-migration.ts`) só grava a
migration se os dados passarem nas validações. Ele atualiza os nomes e insere
os municípios novos, mas nunca apaga nenhum. As regras estão em
`docs/specs/localidades-ibge/spec.md`.

### Armazenamento de arquivos

As imagens enviadas pelas pessoas ficam no Garage, um servidor de arquivos
compatível com S3 que roda no Docker Compose (ADR-006). O `npm run db:up` já o
sobe na porta 3900 e, na primeira subida, cria a chave de acesso e o bucket
com os valores `STORAGE_*` do `.env`.

A API acessa o Garage pelo `ObjectStorageService` (`src/storage`). As chaves
dos arquivos são montadas só por `storageKeys` (`src/storage/storage-keys.ts`),
que organiza o bucket em pastas por dono:

```text
bookmatch/
|-- users/<userId>/profile-photo/<photoId>.webp
`-- books/<bookId>/photos/<photoId>.webp
```

As regras estão em `docs/specs/armazenamento-arquivos/spec.md`.

Antes de gravar, as fotos passam pelo módulo `src/image` (`convertToWebp`,
com o `sharp`): viram WebP, sem metadados e no tamanho que cada domínio
define (ADR-011).

## Execução

```bash
npm run start:dev
```

- Rotas da aplicação: `http://localhost:3000/api/...`
- Saúde: `GET http://localhost:3000/health` (fora do prefixo `/api`)
- Swagger UI: `http://localhost:3000/api/docs`

## Verificações

```bash
npm run lint
npm run typecheck
npm run build
npm test
npm run test:e2e
```

Os testes de integração usam um MariaDB e um Garage próprios, separados dos
de desenvolvimento:

```bash
npm run db:test:up
npm run storage:test:up
npm run test:integration
npm run db:test:down
npm run storage:test:down
```

## Integração contínua

Este backend fica em `backend/` no monorepo `BookMatchTeam/Bookmatch`.

O workflow `.github/workflows/backend-ci.yml` (na raiz do repositório) executa
lint, verificação de tipos, build, testes unitários, e2e e de integração e um smoke test do pacote de produção
(`deploy/smoke-test.sh`) em todo pull request e push na `main` que mude algo em
`backend/`.

Quando o CI passa na `main`, o workflow `.github/workflows/backend-cd.yml` monta
as imagens Docker da API, publica no GitHub Container Registry (GHCR) e coloca a
nova versão em produção. Ele também pode ser disparado manualmente, para
republicar ou voltar para um commit anterior da `main`.

## Decisões de arquitetura

A arquitetura vigente está no [`ARCHITECTURE.md`](ARCHITECTURE.md). As
decisões que levaram a ela estão nos ADRs, em [`docs/adr`](docs/adr/README.md).

## Deploy

A API roda numa VPS com Docker Compose (`deploy/compose.prod.yaml`): API e
MariaDB. HTTPS e domínio ficam com o Caddy de borda do monorepo
([`infra/edge`](../infra/edge/README.md)). A VPS não tem o código-fonte: recebe
só as imagens prontas do GHCR e os arquivos de implantação. O passo a passo
está em [`docs/deploy.md`](docs/deploy.md).
