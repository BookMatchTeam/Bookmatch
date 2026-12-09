# Relatório: Login (backend)

- **Spec:** [spec.md](./spec.md)
- **Escopo:** backend
- **Status:** concluída
- **Branch:** feat/autenticacao-usuario

## Resumo

A API agora permite login, consulta com renovação de sessão e logout por cookie HttpOnly. O guard de sessão valida JWT HS256 e entrega o id do usuário; a consulta verifica se a conta continua ativa.

## Desvios da spec

Nenhum.

## Decisões fora da spec

- **`Secure` obrigatório em produção:** a subida falha se
  `SESSION_COOKIE_SECURE` não for `true` quando `NODE_ENV=production` (a
  imagem Docker define `NODE_ENV=production`). A spec dizia que o `Secure` é
  obrigatório em produção, sem dizer como garantir.
- **Hash fixo do RN-04 gerado na subida:** `createDummyPasswordHash()`
  (`infra/crypto/argon2-password-hasher.ts`) gera o hash de uma senha
  aleatória com as mesmas opções dos hashes reais. Assim, uma mudança nos
  parâmetros padrão do Argon2 não volta a revelar quais e-mails têm conta.
- **Onde o cookie é apagado (RN-17):** o `SessionGuard` apaga o cookie quando
  recusa um token, e o `SessionController` o apaga quando a consulta da
  sessão recusa o usuário (RN-14). O `GlobalExceptionFilter` não conhece a
  sessão, para que `src/shared` não dependa do domínio `auth`.
- **Regra de entrada na entidade:** `User.canSignIn()` e `User.signIn()`
  concentram a regra "só conta `ACTIVE` tem sessão", usada pelo login (RN-05)
  e pela consulta da sessão (RN-14).

## Critérios de aceite

| CA | Situação | Teste |
|---|---|---|
| CA-01 | coberto | `sign-in.use-case.spec.ts` › devolve os dados públicos; `session-cookies.spec.ts` › grava o token com os atributos; `test/auth/session.e2e-spec.ts` › entra com e-mail normalizado |
| CA-02 | coberto | `sign-in.use-case.spec.ts` › normaliza o e-mail; `session.e2e-spec.ts` › entra com e-mail normalizado |
| CA-03–04 | coberto | `sign-in.use-case.spec.ts` › recusa a senha errada; `session.e2e-spec.ts` › não revela conta nem status |
| CA-05 | coberto | `sign-in.use-case.spec.ts` › confere o hash fixo; `argon2-password-hasher.spec.ts` › gera o hash fixo com os mesmos parâmetros |
| CA-06 | coberto | `session.e2e-spec.ts` › exige CSRF e valida os tipos |
| CA-07 | coberto | `sign-in.use-case.spec.ts` › não aplica as regras de formato |
| CA-08–09 | coberto | `sign-in.use-case.spec.ts` › recusa a conta pendente; não revela o status; `user.entity.spec.ts` › signIn; `session.e2e-spec.ts` › não revela conta nem status |
| CA-10 | coberto | `session.e2e-spec.ts` › não bloqueia após dez erros |
| CA-11 | coberto | `session-token.service.spec.ts` › emite HS256 só com sub, iat e exp |
| CA-12 | coberto no corpo; log não testado | `session.e2e-spec.ts` › entra com e-mail normalizado |
| CA-13–14 | coberto | `session-cookies.spec.ts` › inclui Secure; grava o token com os atributos |
| CA-15 | coberto | `session.e2e-spec.ts` › substitui a sessão ao entrar novamente |
| CA-16 | coberto | `get-session.use-case.spec.ts` › devolve os dados públicos; `session.e2e-spec.ts` › consulta e renova |
| CA-17 | coberto | `session-token.service.spec.ts` › renova só depois de 3 dias e 12 horas; `session.e2e-spec.ts` › consulta e renova |
| CA-18 | coberto | `session-token.service.spec.ts` › recusa token vencido; `session.e2e-spec.ts` › recusa token expirado |
| CA-19 | coberto | `session.guard.spec.ts` › recusa a requisição sem cookie; `session.e2e-spec.ts` › limpa cookie inválido |
| CA-20 | coberto | `session-token.service.spec.ts` › recusa token assinado com outra chave; recusa token com o payload alterado; `session.guard.spec.ts` › recusa um token inválido e apaga o cookie |
| CA-21 | coberto | `session-token.service.spec.ts` › recusa token com algoritmo none; `session.e2e-spec.ts` › recusa algoritmo none |
| CA-22 | coberto | `get-session.use-case.spec.ts` › recusa a sessão de um usuário que não existe; `session.e2e-spec.ts` › recusa usuário inexistente |
| CA-23–25 | coberto | `session-cookies.spec.ts` › apaga com valor vazio; `session.e2e-spec.ts` › logout e token após logout |
| CA-26 | coberto | `session.e2e-spec.ts` › entra; consulta e renova |
| CA-27–28 | coberto | `session.e2e-spec.ts` › exige CSRF e valida os tipos |
| CA-29 | coberto | `src/config/environment.spec.ts` › SESSION; rejeita variáveis ausentes |

O `PrismaSessionGateway` tem teste de integração em
`prisma-session.gateway.int-spec.ts` (busca por e-mail e por id), que ainda
não foi executado (veja Pendências).

## Para quem integra

Enviar `credentials: 'include'` nas três rotas; nos `POST`, enviar `X-BookMatch-Client: web`. `INVALID_CREDENTIALS` mantém a pessoa no login. `EMAIL_NOT_VERIFIED` leva para `/confirmar-email` com o e-mail. `UNAUTHENTICATED` limpa a sessão no frontend. O cookie é opaco para JavaScript e a renovação ocorre somente no `GET /api/auth/session`.

## Pendências

A integração do frontend está fora desta spec.

`npm run test:integration` não foi executado: o MariaDB de teste não está
ativo e o comando `docker` não está disponível nesta distribuição WSL
(`Prisma P1001: Can't reach database server at localhost:3307`). Por isso, o
novo `prisma-session.gateway.int-spec.ts` foi só compilado (`tsc --noEmit`),
não rodado. Ele roda no CI do pull request.
