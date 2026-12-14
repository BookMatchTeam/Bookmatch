# Spec: Login com Google

## Motivação

O login com e-mail e senha está em produção, mas o botão "Continuar com
Google" das telas `/entrar` e `/criar-conta` só leva para `/descobrir`, sem
autenticar. Entrar com uma conta Google evita criar mais uma senha e dispensa
a confirmação do e-mail por código, porque o Google já confirmou o endereço.

Esta spec cobre o backend e o frontend: o fluxo OAuth com o Google, a criação
de conta a partir dele com a etapa de completar o cadastro (nome, cidade, UF e
termos) e o vínculo com contas que já existem.

**Resultado esperado:** uma pessoa clica em "Continuar com Google", autoriza o
BookMatch e entra no app com a mesma sessão do login por senha. Na primeira
vez, completa o cadastro antes de entrar.

## Fora de escopo

| Item | Motivo |
|---|---|
| Criar ou redefinir senha numa conta criada pelo Google | Entra na spec de recuperação de senha. Até lá, a conta entra só pelo Google (RN-21) |
| Foto de perfil do Google | A foto de perfil terá spec própria, sobre o armazenamento de arquivos. A foto do Google é ignorada |
| Desvincular a conta Google | Não é necessário agora |
| Outros provedores (Apple, Facebook etc.) | Não serão feitos agora |
| Google One Tap e o botão do Google Identity Services | O fluxo é feito pelo backend (RN-01) |
| Publicar o app no Google (sair do modo "Em teste") | Exige as páginas de termos e de política de privacidade, que ainda não existem. Enquanto isso, só os usuários de teste cadastrados no Google Cloud conseguem entrar |
| Revogar o acesso do BookMatch na conta Google | O BookMatch não guarda tokens do Google (RN-07), então não há o que revogar |

## Regras de negócio

**Fluxo OAuth**
- **RN-01**: O login usa o fluxo Authorization Code do OAuth 2.0 com PKCE
  (`S256`), feito pelo backend. O frontend só navega para a rota de início;
  nenhum token do Google passa pelo navegador.
- **RN-02**: Os escopos pedidos são só `openid`, `email` e `profile`. O
  início pede `prompt=select_account`: o Google sempre mostra a escolha de
  conta, para que, depois de sair do BookMatch, a próxima entrada não use
  sozinha a última conta Google.
- **RN-03**: O início do fluxo gera um `state` e um `code_verifier`
  aleatórios, de 32 bytes cada, e os guarda no cookie temporário
  `bookmatch_google_oauth`, um JWT HS256 assinado com `SESSION_JWT_SECRET`.
  Atributos: `HttpOnly`, `SameSite=Lax`, `Path=/api/auth/google`,
  `Max-Age=600`, sem `Domain`, e `Secure` quando
  `SESSION_COOKIE_SECURE=true`. O cookie é apagado no retorno do Google, com
  sucesso ou erro.
- **RN-04**: O retorno do Google só é aceito se o cookie da RN-03 for válido,
  não tiver vencido e o `state` dele for igual ao `state` da URL. Fora disso,
  o fluxo termina com o motivo `falhou` (RN-18).
- **RN-05**: O `code` é trocado pelos tokens no endpoint de token do Google,
  com o `client_secret` e o `code_verifier`.
- **RN-06**: O ID token só é aceito se:
  - a assinatura confere com as chaves públicas do Google (JWKS);
  - `iss` é `https://accounts.google.com` ou `accounts.google.com`;
  - `aud` é igual a `GOOGLE_CLIENT_ID`;
  - `exp` é posterior ao horário do `Clock`;
  - `sub` e `email` estão preenchidos.
- **RN-07**: O BookMatch não guarda os tokens do Google (access, refresh e ID
  token). Do ID token, usa só `sub`, `email`, `email_verified` e `name`.
- **RN-08**: Se `email_verified` não for `true`, o fluxo termina com o motivo
  `email-nao-verificado` (RN-18), sem criar nem alterar conta.
- **RN-09**: O e-mail do Google é normalizado como no cadastro (sem espaços
  nas pontas e em minúsculas).

**Identificação da conta**
- **RN-10**: A conta é procurada nesta ordem:
  1. pelo `sub` do Google já vinculado a um usuário (RN-11);
  2. pelo e-mail normalizado (RN-12 a RN-14);
  3. sem conta, começa o cadastro pelo Google (RN-15).
- **RN-11**: Uma conta já vinculada àquele `sub` entra, mesmo que o e-mail da
  conta Google tenha mudado. O e-mail do BookMatch não é alterado.
- **RN-12**: Uma conta `ACTIVE` com o mesmo e-mail e sem `sub` vinculado é
  vinculada ao `sub` e entra. A senha dela continua valendo.
- **RN-13**: Uma conta `PENDING_VERIFICATION` com o mesmo e-mail é ativada
  (`ACTIVE`), vinculada ao `sub` e entra. A senha, o nome, a cidade, a UF e o
  aceite dos termos do cadastro pendente são mantidos.
  - **Risco aceito:** o cadastro pendente pode ter sido feito por outra pessoa
    com aquele e-mail. Nesse caso, a senha escolhida por ela passa a dar acesso
    à conta ativada. A decisão foi tomada sabendo disso.
- **RN-14**: Uma conta com o mesmo e-mail, mas já vinculada a **outro** `sub`,
  não é alterada. O fluxo termina com o motivo `conta-vinculada` (RN-18).

**Cadastro pelo Google**
- **RN-15**: Sem conta, nenhum usuário é criado no retorno do Google. A API
  grava o cookie `bookmatch_google_signup`, um JWT HS256 assinado com
  `SESSION_JWT_SECRET` com `sub`, `email`, `name` e o destino da RN-20, válido
  por 30 minutos. Atributos: `HttpOnly`, `SameSite=Lax`,
  `Path=/api/auth/google/sign-up`, sem `Domain`, e `Secure` quando
  `SESSION_COOKIE_SECURE=true`. A pessoa é levada para o destino da RN-20,
  onde a área logada abre o pop-up obrigatório de cadastro (RN-22).
- **RN-16**: A conclusão do cadastro recebe nome, cidade, UF e o aceite dos
  termos, com as mesmas regras do cadastro por senha (nome, cidade, UF e
  termos). O nome vem preenchido com o `name` do Google e pode ser alterado.
  O e-mail é o do Google e não pode ser alterado. A conta é criada `ACTIVE`,
  sem senha, vinculada ao `sub`, com o aceite da versão vigente dos termos, e
  a sessão é aberta. O cookie da RN-15 é apagado.
- **RN-17**: Se, ao concluir o cadastro, já existir uma conta com aquele
  e-mail ou aquele `sub` (criada entre o retorno do Google e a conclusão),
  nada é criado e a resposta é `409` `EMAIL_ALREADY_REGISTERED`. A pessoa deve
  entrar com o Google de novo, o que cai nas RN-11 a RN-14.

**Retorno ao frontend**
- **RN-18**: O retorno do Google sempre termina num redirecionamento `302`
  para o frontend (`FRONTEND_URL`):
  - sucesso com conta: para o destino da RN-20;
  - cadastro pelo Google: também para o destino da RN-20, com o cookie da
    RN-15 (RN-22);
  - erro: para `/entrar?google=<motivo>`, com o motivo `cancelado` (a pessoa
    negou a autorização no Google), `email-nao-verificado` (RN-08),
    `conta-vinculada` (RN-14) ou `falhou` (qualquer outra falha: `state`
    inválido, troca do `code`, ID token inválido ou Google fora do ar).
- **RN-19**: Uma conta que entra pelo Google recebe a mesma sessão do login
  por senha: o cookie `bookmatch_session` com as regras da spec de login
  (RN-07 a RN-12 de `docs/specs/login/spec.md`). Uma sessão anterior é
  substituída.
- **RN-20**: O início do fluxo aceita um destino opcional `from`, que só vale
  se for um caminho interno (começa com `/` e não com `//`). Fora disso, ou
  ausente, o destino é `/descobrir`. O destino viaja no cookie da RN-03 e, no
  cadastro, no da RN-15.

**Pop-up de cadastro**
- **RN-22**: O cadastro pelo Google é concluído num pop-up obrigatório sobre a
  área logada, e não numa tela de auth. Sem sessão, o `AuthenticatedLayout`
  consulta `GET /api/auth/google/sign-up`: com cadastro em andamento, mostra o
  cabeçalho com o nome e o e-mail do Google, um esqueleto no lugar da tela da
  rota (as telas não são montadas sem sessão) e o pop-up por cima. Com `401`
  `GOOGLE_SIGN_UP_EXPIRED`, leva para `/entrar`, como sem sessão.
- **RN-23**: O pop-up não fecha com Esc nem com clique fora. A pessoa só sai
  dele concluindo o cadastro ou com "Sair da conta", que chama
  `POST /api/auth/sign-out`. O logout apaga também o cookie da RN-15.
- **RN-24**: O nome do Google é enviado sem aparecer para edição. O campo de
  nome só aparece se o nome do Google não passar na regra do cadastro ou se a
  API responder `INVALID_NAME`.
- **RN-25**: O pop-up mostra a escolha da foto de perfil, opcional. O envio
  da foto, depois da conclusão do cadastro, segue a spec
  [`foto-perfil`](../foto-perfil/spec.md) (RN-19 a RN-22).
- **RN-26**: Ao concluir, o pop-up fecha, a tela da rota é montada e um aviso
  mostra "Tudo pronto, <primeiro nome>!" e a cidade e a UF escolhidas.

**Contas sem senha**
- **RN-21**: Uma conta sem senha não entra pelo login por senha: a resposta é
  `401` `INVALID_CREDENTIALS`, com a verificação contra o hash fixo (RN-04 da
  spec de login), para não revelar que a conta existe.

## Fluxos

### Fluxo principal: entrar com uma conta vinculada

1. Na tela `/entrar` ou `/criar-conta`, a pessoa clica em "Continuar com
   Google". O frontend navega para `GET /api/auth/google?from=<destino>`
   (RN-01, RN-20).
2. A API grava o cookie temporário e redireciona para o Google (RN-02, RN-03).
3. A pessoa autoriza no Google, que redireciona para
   `GET /api/auth/google/callback?code=...&state=...`.
4. A API confere o `state` (RN-04), troca o `code` (RN-05) e valida o ID
   token (RN-06 a RN-09).
5. A API encontra a conta pelo `sub` (RN-10, RN-11).
6. A API grava o cookie de sessão e redireciona para o destino (RN-18,
   RN-19).

### Fluxo A: conta com senha, mesmo e-mail

5a. Não há conta com o `sub`, mas há uma conta `ACTIVE` com o e-mail: a API a
vincula (RN-12) e segue no passo 6.

### Fluxo B: conta pendente, mesmo e-mail

5b. A conta com o e-mail está `PENDING_VERIFICATION`: a API a ativa e vincula
(RN-13) e segue no passo 6.

### Fluxo C: e-mail vinculado a outra conta Google

5c. A conta com o e-mail já tem outro `sub`: a API redireciona para
`/entrar?google=conta-vinculada` (RN-14, RN-18).

### Fluxo D: primeira vez pelo Google

5d. Não há conta com o `sub` nem com o e-mail: a API grava o cookie do
cadastro e redireciona para o destino (RN-15, RN-20).
6d. A área logada consulta `GET /api/auth/google/sign-up` e abre o pop-up
obrigatório com o primeiro nome e o e-mail do Google (RN-22).
7d. A pessoa informa UF e cidade, aceita os termos e envia
`POST /api/auth/google/sign-up` com o nome do Google (RN-16, RN-24).
8d. A API cria a conta, abre a sessão e responde; o pop-up fecha e a tela do
destino é montada, com o aviso de conclusão (RN-26).

### Fluxo E: a pessoa cancela no Google

3e. A pessoa nega a autorização. O Google redireciona com `error=access_denied`
e a API redireciona para `/entrar?google=cancelado` (RN-18).

### Fluxo F: falha no retorno

4f. O `state` não confere, o cookie venceu, a troca do `code` falha ou o ID
token é inválido: a API redireciona para `/entrar?google=falhou` (RN-04 a
RN-06, RN-18).

### Fluxo G: e-mail não verificado no Google

4g. O ID token traz `email_verified` diferente de `true`: a API redireciona
para `/entrar?google=email-nao-verificado` (RN-08, RN-18).

### Fluxo H: cadastro pelo Google expirado

6h. O cookie do cadastro venceu ou não existe: `GET` e `POST` de
`/api/auth/google/sign-up` respondem `401` `GOOGLE_SIGN_UP_EXPIRED`. No `GET`,
a área logada leva para `/entrar`; no `POST`, o pop-up oferece entrar com o
Google de novo (RN-15, RN-22).

## Contrato HTTP

Rotas no domínio `auth`. Os erros seguem o formato único do ADR-003
(`statusCode`, `code`, `message`). Os `GET` não exigem
`X-BookMatch-Client` (RN-19 da spec de login); o `POST` exige e responde
`403` `CSRF_CHECK_FAILED` sem ele ou com um `Origin` fora da lista.

### `GET /api/auth/google`

Pública. Aberta por navegação do navegador, não por `fetch`.

| Query | Obrigatória | Regra |
|---|---|---|
| `from` | não | Caminho interno de destino (RN-20) |

Resposta `302` para `https://accounts.google.com/o/oauth2/v2/auth`, com
`client_id`, `redirect_uri` (`GOOGLE_REDIRECT_URI`), `response_type=code`,
`scope=openid email profile`, `state`, `code_challenge` e
`code_challenge_method=S256` e `prompt=select_account`, e o cookie da RN-03:

```http
Set-Cookie: bookmatch_google_oauth=<jwt>; Max-Age=600; Path=/api/auth/google; HttpOnly; Secure; SameSite=Lax
```

Não responde com erro.

### `GET /api/auth/google/callback`

Pública. Chamada pelo Google, por redirecionamento. Lê o cookie
`bookmatch_google_oauth` e sempre o apaga (RN-03).

| Query | Quando vem |
|---|---|
| `code`, `state` | A pessoa autorizou |
| `error`, `state` | A pessoa negou (`access_denied`) ou o Google falhou |

Resposta sempre `302` para o frontend (RN-18). Nunca responde em JSON.

| Situação | `Location` | Cookies |
|---|---|---|
| Conta encontrada (RN-11 a RN-13) | `<FRONTEND_URL><destino>` | `bookmatch_session` |
| Sem conta (RN-15) | `<FRONTEND_URL><destino>` | `bookmatch_google_signup` |
| `error=access_denied` | `<FRONTEND_URL>/entrar?google=cancelado` | — |
| `email_verified` diferente de `true` (RN-08) | `<FRONTEND_URL>/entrar?google=email-nao-verificado` | — |
| E-mail vinculado a outro `sub` (RN-14) | `<FRONTEND_URL>/entrar?google=conta-vinculada` | — |
| Qualquer outra falha (RN-04 a RN-06) | `<FRONTEND_URL>/entrar?google=falhou` | — |

### `GET /api/auth/google/sign-up`

Pública. Lê o cookie `bookmatch_google_signup`. Resposta `200`, com
`Cache-Control: no-store`:

```json
{ "email": "ana@gmail.com", "name": "Ana Souza", "from": "/descobrir" }
```

| Status | `code` | Quando |
|---|---|---|
| 401 | `GOOGLE_SIGN_UP_EXPIRED` | Sem o cookie, ou cookie inválido ou vencido (RN-15) |

### `POST /api/auth/google/sign-up`

Pública. Exige `X-BookMatch-Client: web`. Lê o cookie
`bookmatch_google_signup`.

```json
{ "name": "Ana Souza", "city": "São Paulo", "state": "SP", "acceptedTerms": true }
```

Resposta `200`, com `Cache-Control: no-store`, o cookie `bookmatch_session`
e o cookie `bookmatch_google_signup` apagado (`Max-Age=0`). O corpo é o mesmo
do login:

```json
{
  "id": "0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f10",
  "name": "Ana Souza",
  "email": "ana@gmail.com",
  "city": "São Paulo",
  "state": "SP"
}
```

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | Campo ausente, de tipo errado ou não previsto (DTO) |
| 422 | `INVALID_NAME` | Mesma regra do cadastro (RN-16) |
| 422 | `INVALID_CITY` | Mesma regra do cadastro (RN-16) |
| 422 | `INVALID_STATE` | Mesma regra do cadastro (RN-16) |
| 422 | `TERMS_NOT_ACCEPTED` | `acceptedTerms` diferente de `true` (RN-16) |
| 401 | `GOOGLE_SIGN_UP_EXPIRED` | Sem o cookie, ou cookie inválido ou vencido (RN-15) |
| 409 | `EMAIL_ALREADY_REGISTERED` | Conta criada com o e-mail ou o `sub` no meio do caminho (RN-17) |

### Rota alterada: `POST /api/auth/sign-in`

Sem mudança no contrato. Uma conta sem senha responde `401`
`INVALID_CREDENTIALS` (RN-21).

### Documentação a atualizar

- `frontend/docs/contrato-api.md`: as quatro rotas novas, os dois cookies, os
  motivos de `/entrar?google=` e o código `GOOGLE_SIGN_UP_EXPIRED`.
- `backend/docs/adr/007-login-google-pelo-backend.md`: novo ADR com a decisão
  pelo fluxo Authorization Code com PKCE no backend; as alternativas (botão do
  Google Identity Services no frontend e serviços como Firebase Auth); e a
  exceção ao contrato: o `GET` do callback cria conta e sessão, protegido pelo
  `state` e pelo PKCE, e não pelo `X-BookMatch-Client`. Atualizar o índice em
  `backend/docs/adr/README.md`. O número 006 já é do ADR do armazenamento de
  arquivos.
- `docs/modelos-tabelas.md`: `password_hash` opcional e a coluna
  `google_subject`.
- Swagger: as rotas novas, indicando que as duas primeiras são abertas por
  navegação.

## Frontend

- **Botão "Continuar com Google"** (`/entrar` e `/criar-conta`): navega com
  `window.location.assign` para `${VITE_API_URL}/api/auth/google`, com `from`
  quando a tela tiver um destino guardado (o `from` que o `AuthenticatedLayout`
  já passa para `/entrar`).
- **`/entrar`**: lê `?google=` e mostra a mensagem do motivo num alerta:
  - `cancelado`: "Você cancelou a entrada com o Google.";
  - `email-nao-verificado`: "Seu e-mail ainda não foi confirmado no Google.";
  - `conta-vinculada`: "Este e-mail já está ligado a outra conta Google. Entre
    com a conta Google certa ou use sua senha.";
  - `falhou` ou outro valor: "Não foi possível entrar com o Google. Tente
    novamente."
- **Pop-up de cadastro** (`features/auth/complete-sign-up/`, aberto pelo
  `AuthenticatedLayout`, RN-22 a RN-26):
  - mostra a foto opcional (enviada conforme a spec `foto-perfil`), "Falta
    pouco, <primeiro nome>!", o e-mail do Google, UF e cidade obrigatórias,
    os termos e "Sair da conta";
  - "Concluir cadastro" fica desabilitado até UF, cidade e termos estarem
    preenchidos;
  - envia `POST /api/auth/google/sign-up`; com sucesso, grava a sessão no
    cache (como o login), fecha o pop-up e mostra o aviso de conclusão;
  - `GOOGLE_SIGN_UP_EXPIRED` ou `EMAIL_ALREADY_REGISTERED` no `POST`: mostra
    a mensagem e um botão para entrar com o Google de novo (RN-17);
  - erros de campo (`INVALID_NAME`, `INVALID_CITY`, `TERMS_NOT_ACCEPTED`)
    aparecem no campo correspondente.
- A rota `/completar-cadastro` deixa de existir.

## Configuração

Novas variáveis de ambiente, validadas no boot por `src/config`. Elas também
entram em `.env.example`, `deploy/env.production.example`,
`deploy/compose.prod.yaml`, `deploy/smoke-test.sh` e no CI.

| Variável | Uso | Regra |
|---|---|---|
| `GOOGLE_CLIENT_ID` | `client_id` e `aud` do ID token (RN-05, RN-06) | Obrigatória, termina com `.apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | Troca do `code` (RN-05) | Obrigatória. Nunca aparece em log |
| `GOOGLE_REDIRECT_URI` | `redirect_uri` do fluxo | Obrigatória, URL absoluta terminada em `/api/auth/google/callback`. Precisa estar cadastrada no Google Cloud |
| `FRONTEND_URL` | Destino dos redirecionamentos (RN-18) | Obrigatória, origin `http(s)://host[:porta]`, e precisa estar em `CORS_ORIGINS` |

Valores por ambiente:

| Ambiente | `GOOGLE_REDIRECT_URI` | `FRONTEND_URL` |
|---|---|---|
| Desenvolvimento | `http://localhost:3000/api/auth/google/callback` | `http://localhost:5173` |
| Produção | `https://api-bookmatch.galpao.tech/api/auth/google/callback` | `https://bookmatch.galpao.tech` |

Nenhuma dependência nova: o `jose` (já usado pela sessão) valida o ID token
com o JWKS do Google e assina os dois cookies temporários; a troca do `code`
é um `fetch`.

## Critérios de aceite

| ID | Dado | Quando | Então | Regra |
|---|---|---|---|---|
| CA-01 | — | Abre `GET /api/auth/google` | `302` para o Google com `client_id`, `redirect_uri`, `scope=openid email profile`, `state`, `code_challenge`, `code_challenge_method=S256` e `prompt=select_account`; cookie `bookmatch_google_oauth` com `HttpOnly`, `SameSite=Lax`, `Path=/api/auth/google` e `Max-Age=600` | RN-01 a RN-03 |
| CA-02 | — | Abre `GET /api/auth/google?from=/perfil` e conclui com uma conta vinculada | O callback redireciona para `<FRONTEND_URL>/perfil` | RN-20 |
| CA-03 | — | Abre o início com `from=https://site.com` ou `from=//site.com` | O destino final é `/descobrir` | RN-20 |
| CA-04 | Cookie `bookmatch_google_oauth` válido | O callback chega com outro `state` | `302` para `/entrar?google=falhou`, sem sessão; o cookie temporário é apagado | RN-03, RN-04 |
| CA-05 | — | O callback chega sem o cookie temporário, ou com ele vencido | `302` para `/entrar?google=falhou` | RN-04 |
| CA-06 | — | O callback chega com `error=access_denied` | `302` para `/entrar?google=cancelado` | RN-18 |
| CA-07 | Fluxo válido | A troca do `code` falha ou o Google está fora do ar | `302` para `/entrar?google=falhou` | RN-05, RN-18 |
| CA-08 | Fluxo válido | O ID token tem assinatura inválida, `aud` de outro app, `iss` diferente, `exp` vencido ou sem `sub`/`email` | `302` para `/entrar?google=falhou` | RN-06 |
| CA-09 | Fluxo válido | O ID token traz `email_verified=false` | `302` para `/entrar?google=email-nao-verificado`, sem criar nem alterar conta | RN-08 |
| CA-10 | Conta vinculada ao `sub` | Conclui o fluxo | `302` para o destino, cookie `bookmatch_session` com os atributos da spec de login | RN-11, RN-19 |
| CA-11 | Conta vinculada ao `sub`; o e-mail no Google mudou | Conclui o fluxo | Entra na mesma conta; o e-mail do BookMatch não muda | RN-11 |
| CA-12 | Conta `ACTIVE` com o e-mail `ana@gmail.com`, sem `sub` | Conclui o fluxo com o e-mail `Ana@Gmail.com` | A conta é vinculada ao `sub` e entra; a senha continua entrando pelo login por senha | RN-09, RN-12 |
| CA-13 | Conta `PENDING_VERIFICATION` com o e-mail | Conclui o fluxo | A conta fica `ACTIVE`, vinculada, com a mesma senha, nome, cidade e UF, e entra | RN-13 |
| CA-14 | Conta com o e-mail vinculada a outro `sub` | Conclui o fluxo | `302` para `/entrar?google=conta-vinculada`; a conta não muda | RN-14 |
| CA-15 | Nenhuma conta com o `sub` nem com o e-mail | Conclui o fluxo | Nenhum usuário criado; `302` para o destino; cookie `bookmatch_google_signup` com `Path=/api/auth/google/sign-up` | RN-15 |
| CA-16 | Cookie de cadastro válido | Consulta `GET /api/auth/google/sign-up` | `200` com `email`, `name` e `from`, e `Cache-Control: no-store` | RN-15 |
| CA-17 | Cookie de cadastro válido | Envia o `POST` com nome, cidade, UF e termos | `200` com o perfil; conta `ACTIVE`, sem senha, vinculada ao `sub`, com o aceite da versão vigente; cookie de sessão gravado e cookie de cadastro apagado | RN-16 |
| CA-18 | Cookie de cadastro válido | Envia o `POST` com nome de 1 caractere, UF `XX` ou `acceptedTerms: false` | `422` com `INVALID_NAME`, `INVALID_STATE` ou `TERMS_NOT_ACCEPTED`; nada é criado | RN-16 |
| CA-19 | Cookie de cadastro emitido há 30 min e 1 s, ou ausente | Consulta o `GET` ou envia o `POST` | `401` `GOOGLE_SIGN_UP_EXPIRED` | RN-15 |
| CA-20 | Cookie de cadastro válido; outra conta passou a usar o e-mail | Envia o `POST` | `409` `EMAIL_ALREADY_REGISTERED`; nada é criado | RN-17 |
| CA-21 | — | Envia o `POST` sem `X-BookMatch-Client` | `403` `CSRF_CHECK_FAILED` | Contrato HTTP |
| CA-22 | Conta criada pelo Google, sem senha | Tenta o login por senha | `401` `INVALID_CREDENTIALS`, com a verificação contra o hash fixo | RN-21 |
| CA-23 | Login concluído pelo Google | Lê o corpo das respostas, os cookies e o log | Nenhum token do Google nem o `GOOGLE_CLIENT_SECRET` aparece | RN-07 |
| CA-24 | Faltam ou são inválidas as variáveis `GOOGLE_*` ou `FRONTEND_URL`, ou `FRONTEND_URL` não está em `CORS_ORIGINS` | A aplicação sobe | A subida falha e lista todos os problemas | Configuração |
| CA-25 | Frontend em `/entrar?google=conta-vinculada` | A tela abre | Mostra a mensagem do motivo | Frontend |
| CA-26 | Frontend: primeira entrada pelo Google | Completa o cadastro | Entra no app no destino guardado, com o nome escolhido no cabeçalho | Frontend |
| CA-27 | Frontend: cadastro expirado | Abre uma rota da área logada sem sessão | Vai para `/entrar` | RN-22 |
| CA-28 | Frontend: pop-up de cadastro aberto | Aperta Esc ou clica fora | O pop-up continua aberto | RN-23 |
| CA-29 | Frontend: pop-up de cadastro aberto | Clica em "Sair da conta" | O logout apaga o cookie de cadastro e a pessoa vai para `/entrar`; voltar à área logada leva de novo a `/entrar` | RN-23 |
| CA-30 | Frontend: pop-up de cadastro | Conclui o cadastro | O pop-up fecha, a tela do destino aparece e o aviso mostra a cidade e a UF | RN-26 |

## Modelo de dados

**Estado atual:** existem `users`, `terms_acceptances` e
`verification_codes` (migration `create_account`). Detalhes em
`docs/modelos-tabelas.md`.

**O que esta spec altera em `users`:**

| Coluna | Mudança | Regra |
|---|---|---|
| `password_hash` | Passa a aceitar `NULL`: conta criada pelo Google, sem senha | RN-16, RN-21 |
| `google_subject` | Nova, `VARCHAR(255)`, opcional e **única**: o `sub` do Google vinculado à conta | RN-10 a RN-14, RN-16 |

- Uma conta tem senha, `google_subject` ou os dois. Nunca nenhum dos dois.
- O vínculo com o Google não é desfeito nesta spec.
- Nenhuma tabela nova. Uma tabela de identidades só será necessária se outro
  provedor for adicionado.
- `city`, `state` e o aceite dos termos continuam obrigatórios: a conta do
  Google só é criada quando a pessoa completa o cadastro (RN-15, RN-16).

**Estados do usuário:** não mudam. O login pelo Google leva
`PENDING_VERIFICATION` para `ACTIVE` (RN-13), e a conta criada pelo Google já
nasce `ACTIVE` (RN-16).

**Migration:** `npm run prisma:migrate -- --name add_google_sign_in`.
