# Spec: Login (backend)

## Motivação

O cadastro e a confirmação do e-mail já funcionam, mas a conta ativada não
serve para nada: o backend não tem como identificar quem faz cada requisição.
A tela `/entrar` do frontend só redireciona para `/descobrir`, sem chamar a
API, e nenhuma rota exige autenticação. Toda funcionalidade seguinte (perfil,
estante, matches, mensagens) depende de saber quem é o usuário.

Esta spec cobre, só no backend, o login com e-mail e senha, a sessão em JWT
guardada em cookie `HttpOnly`, a consulta da sessão e o logout. Ela também
cria o guard que as próximas rotas vão usar para exigir sessão.

**Resultado esperado:** uma pessoa com conta ativa entra com e-mail e senha,
recebe um cookie de sessão válido por 7 dias, consulta quem está logado e
sai, tudo pela API.

## Fora de escopo

| Item | Motivo |
|---|---|
| Integração no frontend (tela de login, proteção das rotas, logout, tratamento global do `401`) | Terá spec do frontend, que parte do relatório desta |
| Revogação de sessão (invalidar um token antes de vencer, sair de todos os dispositivos) | O JWT não é guardado no banco. Por enquanto, o logout só apaga o cookie (RN-15) |
| Refresh token separado | A renovação é feita pelo próprio JWT na consulta da sessão (RN-13) |
| Limite de tentativas de login, por conta ou por IP | Não é necessário agora (RN-06) |
| Envio de código de verificação no login de conta pendente | A pessoa usa o reenvio que já existe (RN-05) |
| Login com Google | Não será feito agora |
| Recuperação de senha | Terá spec própria |
| Nome de usuário como identificador do login | A conta é identificada só pelo e-mail |
| "Lembrar de mim" ou validade escolhida pela pessoa | A validade é a mesma para todos (RN-08) |
| Exigir sessão nas rotas de cadastro e confirmação | Continuam públicas |

## Regras de negócio

**Credenciais**
- **RN-01**: O login usa e-mail e senha. O e-mail é normalizado como no
  cadastro (sem espaços nas pontas e em minúsculas) antes da busca.
- **RN-02**: A senha informada é comparada com o `password_hash` (Argon2id)
  do usuário. As regras de formato da senha do cadastro não são aplicadas no
  login: vale só a comparação com o hash.
- **RN-03**: E-mail sem cadastro e senha errada recebem a mesma resposta:
  `401` `INVALID_CREDENTIALS`, com a mesma mensagem. Um e-mail com formato
  inválido também cai nesse caso, já que nenhuma conta o tem.
- **RN-04**: Quando o e-mail não tem cadastro, a API ainda faz uma
  verificação Argon2 contra um hash fixo, para que o tempo de resposta não
  revele quais e-mails têm conta.
- **RN-05**: O status da conta só é verificado depois que a senha confere.
  Uma conta `PENDING_VERIFICATION` com a senha certa recebe `403`
  `EMAIL_NOT_VERIFIED`: nenhuma sessão é criada e nenhum código é gerado ou
  enviado. Com a senha errada, a resposta é a da RN-03.
- **RN-06**: Não há limite de tentativas de login nem bloqueio de conta.

**Sessão (JWT)**
- **RN-07**: A sessão é um JWT assinado com HS256 e a chave
  `SESSION_JWT_SECRET`. O payload tem só `sub` (id do usuário), `iat` e
  `exp`. O token não carrega nome, e-mail nem outro dado pessoal.
- **RN-08**: O JWT vale 7 dias (604.800 segundos) a partir da emissão:
  `exp = iat + 604800`.
- **RN-09**: O JWT é entregue somente no cookie `bookmatch_session`, com:
  - `HttpOnly`;
  - `SameSite=Lax`;
  - `Path=/`;
  - sem `Domain` (fica restrito ao host da API);
  - `Max-Age` igual aos segundos que faltam até o `exp`;
  - `Secure` quando `SESSION_COOKIE_SECURE=true`, o que é obrigatório em
    produção.
- **RN-10**: O token nunca aparece no corpo de uma resposta nem no log.
- **RN-11**: Um token só é válido se:
  - a assinatura confere com `SESSION_JWT_SECRET`;
  - o algoritmo do header é HS256 (qualquer outro, inclusive `none`, é
    recusado);
  - `exp` é posterior ao horário do `Clock`;
  - `sub` está preenchido.

  Fora disso, a requisição é tratada como sem sessão.
- **RN-12**: Um login feito com uma sessão já existente emite um novo token e
  substitui o cookie.

**Consulta e renovação**
- **RN-13**: Quando a consulta da sessão recebe um token válido emitido há
  mais de 3 dias e 12 horas (metade da validade), a API emite um novo token
  (RN-07, RN-08) e substitui o cookie. Só a consulta da sessão renova o
  token; as demais rotas protegidas não renovam.
- **RN-14**: A consulta da sessão busca o usuário pelo `sub`. Se ele não
  existir ou não estiver `ACTIVE`, a resposta é `401` `UNAUTHENTICATED`.

**Logout**
- **RN-15**: O logout responde `204` e apaga o cookie (`Max-Age=0`, com os
  mesmos `Path` e atributos da RN-09), tenha ou não uma sessão válida. O JWT
  não é revogado: um token copiado antes do logout continua válido até o
  `exp`.

**Rotas protegidas**
- **RN-16**: Rotas que exigem sessão usam um guard de sessão. Sem o cookie,
  ou com um token inválido (RN-11), o guard responde `401`
  `UNAUTHENTICATED`. O guard confere só o JWT, sem consultar o banco, e
  entrega o id do usuário (`sub`) para a rota. Nesta spec, a única rota
  protegida é a consulta da sessão.
- **RN-17**: Toda resposta `401` `UNAUTHENTICATED` de uma requisição que
  trouxe o cookie `bookmatch_session` também apaga o cookie, como na RN-15.

**Segurança da requisição**
- **RN-18**: As respostas do login e da consulta da sessão levam
  `Cache-Control: no-store`.
- **RN-19**: Login e logout são `POST` e passam pela checagem de CSRF que já
  existe (header `X-BookMatch-Client: web` e `Origin` permitido). A consulta
  da sessão é `GET`: a renovação (RN-13) troca o cookie, mas não altera nada
  no backend.

## Fluxos

### Fluxo principal: entrar

1. O cliente envia `POST /api/auth/sign-in` com e-mail e senha (RN-19).
2. A API normaliza o e-mail e busca o usuário (RN-01).
3. A API compara a senha com o hash (RN-02).
4. A API verifica que a conta está `ACTIVE` (RN-05).
5. A API emite o JWT (RN-07, RN-08).
6. A API responde `200` com os dados do usuário e grava o cookie (RN-09,
   RN-10, RN-12, RN-18).

### Fluxo A: e-mail sem cadastro

2a. Não existe usuário com o e-mail: a API faz a verificação contra o hash
fixo (RN-04) e responde `401` `INVALID_CREDENTIALS` (RN-03). Nenhum cookie é
gravado.

### Fluxo B: senha errada

3a. A senha não confere: a API responde `401` `INVALID_CREDENTIALS` (RN-03),
sem verificar o status (RN-05). Nenhum cookie é gravado.

### Fluxo C: conta pendente

4a. A conta está `PENDING_VERIFICATION`: a API responde `403`
`EMAIL_NOT_VERIFIED` (RN-05). Nenhum cookie é gravado e nenhum código é
enviado.

### Fluxo principal: consultar a sessão

1. O cliente envia `GET /api/auth/session` com o cookie.
2. O guard valida o token (RN-11, RN-16).
3. A API busca o usuário pelo `sub` (RN-14).
4. Se o token passou da metade da validade, a API emite um novo e substitui o
   cookie (RN-13).
5. A API responde `200` com os dados do usuário (RN-18).

### Fluxo D: sem sessão

2a. Não há cookie, ou o token é inválido ou expirou: `401` `UNAUTHENTICATED`
(RN-16). Se havia cookie, ele é apagado (RN-17).

### Fluxo E: usuário inexistente ou inativo

3a. O `sub` não corresponde a um usuário `ACTIVE`: `401` `UNAUTHENTICATED`
(RN-14) e o cookie é apagado (RN-17).

### Fluxo principal: sair

1. O cliente envia `POST /api/auth/sign-out` (RN-19).
2. A API responde `204` e apaga o cookie (RN-15).

## Contrato HTTP

Rotas no domínio `auth`, com os casos de uso `sign-in` e `get-session`. O
logout não tem regra de aplicação: só apaga o cookie, na camada HTTP. Os
erros seguem o formato único do ADR-003 (`statusCode`, `code`, `message`).
Os `POST` exigem `X-BookMatch-Client: web` e respondem `403`
`CSRF_CHECK_FAILED` sem ele ou com um `Origin` fora da lista (RN-19).

### `POST /api/auth/sign-in`

Pública. Exige `X-BookMatch-Client: web`.

```json
{ "email": "ana@exemplo.com", "password": "Senha@1234" }
```

Resposta `200`, com `Cache-Control: no-store` e o cookie de sessão:

```http
Set-Cookie: bookmatch_session=<jwt>; Max-Age=604800; Path=/; HttpOnly; Secure; SameSite=Lax
```

```json
{
  "id": "0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f10",
  "name": "Ana Souza",
  "email": "ana@exemplo.com",
  "city": "São Paulo",
  "state": "SP"
}
```

`Secure` só aparece quando `SESSION_COOKIE_SECURE=true` (RN-09).

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `email` ou `password` ausente ou que não é string (DTO) |
| 401 | `INVALID_CREDENTIALS` | RN-03 (e-mail sem cadastro, senha errada ou e-mail inválido) |
| 403 | `EMAIL_NOT_VERIFIED` | RN-05 |

### `GET /api/auth/session`

Protegida pelo guard de sessão (RN-16). Lê o cookie `bookmatch_session`.

Resposta `200`, com `Cache-Control: no-store` e o mesmo corpo do login. Quando
o token passou da metade da validade, a resposta também traz um
`Set-Cookie` com o token novo (RN-13).

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sem cookie, token inválido ou expirado (RN-11, RN-16), ou usuário inexistente ou inativo (RN-14). Apaga o cookie se ele veio na requisição (RN-17) |

### `POST /api/auth/sign-out`

Pública: funciona com ou sem sessão. Exige `X-BookMatch-Client: web`.

Sem corpo. Resposta `204`, sempre com o cookie apagado:

```http
Set-Cookie: bookmatch_session=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax
```

Só responde com erro na checagem de CSRF (RN-19).

### Documentação a atualizar

- `frontend/docs/contrato-api.md`:
  - acrescentar as três rotas acima e o nome do cookie;
  - trocar a seção "Pendências para a autenticação" pelo contrato real;
  - dizer que o `403` também é usado para `EMAIL_NOT_VERIFIED`, um login
    com credenciais certas, mas não permitido. Hoje o texto diz que o `403`
    representa só "uma sessão válida sem autorização";
  - registrar que o frontend deve levar a pessoa para `/confirmar-email`
    com o e-mail quando receber `EMAIL_NOT_VERIFIED`.
- `backend/docs/adr/005-sessao-jwt-em-cookie.md`: novo ADR com a decisão pelo
  JWT em cookie `HttpOnly`, as alternativas (sessão guardada no banco e
  token no corpo da resposta) e a consequência de não haver revogação
  (RN-15). Também atualizar o índice em `backend/docs/adr/README.md` e marcar
  o item do ADR-005 em `backend/docs/fundacao-arquitetura.md`.
- Swagger: declarar a autenticação por cookie `bookmatch_session` na rota da
  sessão.

## Configuração

Novas variáveis de ambiente, validadas no boot por `src/config`. Elas também
entram em `.env.example`, em `deploy/env.production.example` e no CI.

| Variável | Uso | Regra |
|---|---|---|
| `SESSION_JWT_SECRET` | Chave da assinatura HS256 (RN-07, RN-11) | Obrigatória, com pelo menos 32 caracteres e diferente de `VERIFICATION_CODE_SECRET`. Gerada com `openssl rand -hex 32` |
| `SESSION_COOKIE_SECURE` | Atributo `Secure` do cookie (RN-09) | Obrigatória, `true` ou `false`. `true` em produção, `false` no `.env.example` |

A validade de 7 dias e o limite de renovação não são configuráveis: ficam
fixos nas RN-08 e RN-13.

Novas dependências:

- `jose`: assina e verifica o JWT. Não tem dependências, é ESM e aceita o
  horário atual como parâmetro na verificação, o que permite usar o `Clock`
  nos testes.
- `cookie`: lê o header `Cookie` e monta o `Set-Cookie`. O adaptador HTTP do
  NestJS não interpreta cookies.

## Critérios de aceite

| ID | Dado | Quando | Então | Regra |
|---|---|---|---|---|
| CA-01 | Conta `ACTIVE` de `ana@exemplo.com` com a senha `Senha@1234` | Envia o login com esses dados | `200` com `id`, `name`, `email`, `city` e `state`; `Set-Cookie` `bookmatch_session` com `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age=604800` e sem `Domain` | RN-02, RN-09 |
| CA-02 | Conta `ACTIVE` de `ana@exemplo.com` | Envia o login com o e-mail `"  Ana@Exemplo.COM "` | `200` | RN-01 |
| CA-03 | Conta `ACTIVE` | Envia o login com a senha errada | `401` `INVALID_CREDENTIALS`, sem `Set-Cookie` | RN-03 |
| CA-04 | Nenhuma conta com o e-mail | Envia o login | `401` `INVALID_CREDENTIALS`, com a mesma mensagem do CA-03 e sem `Set-Cookie` | RN-03 |
| CA-05 | Nenhuma conta com o e-mail | Envia o login | O `PasswordHasher` faz uma verificação contra o hash fixo | RN-04 |
| CA-06 | — | Envia o login com o e-mail `ana@` | `401` `INVALID_CREDENTIALS` | RN-03 |
| CA-07 | Conta `ACTIVE` cuja senha não cumpre as regras atuais do cadastro | Envia o login com essa senha | `200` | RN-02 |
| CA-08 | Conta `PENDING_VERIFICATION` | Envia o login com a senha certa | `403` `EMAIL_NOT_VERIFIED`, sem `Set-Cookie`, nenhum código criado e nenhum e-mail enviado | RN-05 |
| CA-09 | Conta `PENDING_VERIFICATION` | Envia o login com a senha errada | `401` `INVALID_CREDENTIALS` | RN-05 |
| CA-10 | Conta `ACTIVE` com 10 logins errados seguidos | Envia o login com a senha certa | `200` | RN-06 |
| CA-11 | Login concluído | Decodifica o JWT do cookie | Header com `alg` `HS256`; payload só com `sub` (id do usuário), `iat` e `exp`; `exp - iat = 604800` | RN-07, RN-08 |
| CA-12 | Login concluído | Lê o corpo da resposta e o log | O token não aparece em nenhum dos dois | RN-10 |
| CA-13 | `SESSION_COOKIE_SECURE=true` | Faz login | O cookie tem `Secure` | RN-09 |
| CA-14 | `SESSION_COOKIE_SECURE=false` | Faz login | O cookie não tem `Secure` | RN-09 |
| CA-15 | Sessão válida emitida há 1 dia | Faz login de novo | `200` e `Set-Cookie` com um token novo, de `iat` igual ao horário do `Clock` | RN-12 |
| CA-16 | Sessão de usuário `ACTIVE` emitida há 1 dia | Consulta a sessão | `200` com os dados do usuário e sem `Set-Cookie` | RN-13, RN-14 |
| CA-17 | Sessão emitida há 3 dias e 12 horas e 1 s | Consulta a sessão | `200` e `Set-Cookie` com um token novo, de `iat` igual ao horário do `Clock` e `Max-Age=604800` | RN-13 |
| CA-18 | Sessão emitida há 7 dias e 1 s | Consulta a sessão | `401` `UNAUTHENTICATED` e o cookie apagado | RN-11, RN-17 |
| CA-19 | — | Consulta a sessão sem cookie | `401` `UNAUTHENTICATED`, sem `Set-Cookie` | RN-16 |
| CA-20 | Token assinado com outra chave, ou com o payload alterado | Consulta a sessão | `401` `UNAUTHENTICATED` e o cookie apagado | RN-11, RN-17 |
| CA-21 | Token com `alg` `none` | Consulta a sessão | `401` `UNAUTHENTICATED` | RN-11 |
| CA-22 | Token válido cujo `sub` não é de nenhum usuário | Consulta a sessão | `401` `UNAUTHENTICATED` e o cookie apagado | RN-14, RN-17 |
| CA-23 | Sessão válida | Faz logout | `204` e `Set-Cookie` com `bookmatch_session` vazio e `Max-Age=0` | RN-15 |
| CA-24 | — | Faz logout sem cookie | `204` e o cookie apagado | RN-15 |
| CA-25 | Token copiado antes do logout, ainda dentro da validade | Consulta a sessão com ele | `200` | RN-15 |
| CA-26 | — | Login e consulta da sessão concluídos | As duas respostas têm `Cache-Control: no-store` | RN-18 |
| CA-27 | — | Envia o login sem `X-BookMatch-Client` | `403` `CSRF_CHECK_FAILED` | RN-19 |
| CA-28 | — | Envia o login sem `password` | `422` `VALIDATION_ERROR` | Contrato HTTP |
| CA-29 | `SESSION_JWT_SECRET` ausente, com menos de 32 caracteres ou igual a `VERIFICATION_CODE_SECRET`, ou `SESSION_COOKIE_SECURE` diferente de `true`/`false` | A aplicação sobe | A subida falha e lista todos os problemas | Configuração |

## Modelo de dados

**Estado atual:** existem as tabelas `users`, `terms_acceptances` e
`verification_codes`, criadas pela migration `create_account`. Os detalhes
estão em `docs/modelos-tabelas.md`.

**O que esta spec cria ou altera:** nada. A sessão não é guardada no banco
(RN-07, RN-15), então não há tabela nova nem migration. O login só lê
colunas que já existem:

| Coluna | Uso |
|---|---|
| `users.email` | Busca do usuário pelo e-mail normalizado (RN-01) |
| `users.password_hash` | Comparação da senha (RN-02) |
| `users.status` | Recusa de conta pendente no login (RN-05) e na consulta da sessão (RN-14) |
| `users.id` | `sub` do JWT (RN-07) e busca na consulta da sessão (RN-14) |
| `users.name`, `users.city`, `users.state` | Corpo da resposta do login e da sessão |

**Estados do usuário:** não mudam. Só contas `ACTIVE` conseguem uma sessão
(RN-05, RN-14).

**Migration:** não se aplica.
