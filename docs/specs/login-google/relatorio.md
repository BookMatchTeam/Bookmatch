# Relatório: Login com Google

- **Spec:** [spec.md](./spec.md)
- **Escopo:** backend e frontend
- **Status:** concluída
- **Branch:** `feat/login-google`

## Resumo

O backend executa OAuth Authorization Code com PKCE, vincula contas existentes,
oferece cadastro complementar e abre a sessão habitual. O frontend inicia o
fluxo, trata os motivos de retorno e conclui o cadastro.

## Desvios da spec

Nenhum no contrato. A migration foi escrita como SQL equivalente após
`prisma migrate dev` falhar porque o usuário do banco de testes não pode criar
o banco auxiliar; `prisma migrate deploy` aplicou ambas as migrations com êxito.

## Decisões fora da spec

- `from` com barra invertida ou caracteres de controle cai em `/descobrir`,
  para impedir que o navegador interprete o destino como outra origem.
- Toda falha do callback que termina em `/entrar?google=falhou` é registrada
  no log com o evento `google_sign_in_failed` e um `reason`:
  - `invalid_state`, `missing_code` e `google_error` vão como aviso;
  - os motivos da troca do código vão como erro: `token_request_rejected`
    (com o `status` e o código `error` do Google, como `invalid_client` ou
    `redirect_uri_mismatch`), `token_request_unreachable`, `missing_id_token`
    e `invalid_id_token`;
  - `unexpected` vai como erro, com a pilha.

  O log nunca leva tokens, o `code`, o e-mail nem o secret (RN-07). Sem isso,
  um Client Secret errado em produção só apareceria como a mensagem genérica
  na tela.
- A regra do `email_verified` (RN-08) e a normalização do e-mail (RN-09) ficam
  no caso de uso `google-sign-in`, que lança `GoogleEmailNotVerifiedException`.
  O controller só traduz o resultado em redirecionamento.

## Critérios de aceite

| CA | Situação | Teste |
|---|---|---|
| CA-01 | coberto | `google-auth.e2e-spec.ts` › inicia com PKCE e cookie temporário (atributos do cookie) |
| CA-02 | coberto | `google-auth.e2e-spec.ts` › entra em conta vinculada |
| CA-03 | coberto | `google-oauth.service.spec.ts` › aceita apenas caminhos internos |
| CA-04 | coberto | `google-auth.e2e-spec.ts` › recusa state diferente e registra o motivo |
| CA-05 | coberto | `google-auth.e2e-spec.ts` › recusa o retorno sem o cookie temporário e com ele vencido |
| CA-06 | coberto | `google-auth.e2e-spec.ts` › volta como cancelado |
| CA-07 | coberto | `google-auth.e2e-spec.ts` › registra o erro do Google; `google-oauth.service.spec.ts` › troca recusada e Google fora do ar |
| CA-08 | coberto | `google-oauth.service.spec.ts` › recusa ID token (um caso por regra) |
| CA-09 | coberto | `google-auth.e2e-spec.ts` e `google-sign-in.use-case.spec.ts` › e-mail não verificado |
| CA-10 | coberto | `google-auth.e2e-spec.ts` › entra em conta vinculada (atributos do cookie de sessão) |
| CA-11 | coberto | `google-sign-in.use-case.spec.ts` › entra pelo subject |
| CA-12 | coberto | `google-auth.e2e-spec.ts` › vincula pelo e-mail e a senha continua entrando |
| CA-13 | coberto | `google-sign-in.use-case.spec.ts` › ativa conta pendente |
| CA-14 | coberto | `google-auth.e2e-spec.ts`, `google-sign-in.use-case.spec.ts` e `user.entity.spec.ts` › outro subject |
| CA-15 | coberto | `google-auth.e2e-spec.ts` › guarda o cadastro com e-mail normalizado |
| CA-16 | coberto | `google-auth.e2e-spec.ts` › guarda o cadastro (`GET` com `no-store`) |
| CA-17 | coberto | `google-auth.e2e-spec.ts` › conclui o cadastro; `complete-google-sign-up.use-case.spec.ts`; `prisma-google-account.gateway.int-spec.ts` |
| CA-18 | coberto | `google-auth.e2e-spec.ts` e `complete-google-sign-up.use-case.spec.ts` › nome, cidade, UF e termos |
| CA-19 | coberto | `google-oauth.service.spec.ts` › expira cadastro; `google-auth.e2e-spec.ts` › recusa cadastro ausente |
| CA-20 | coberto | `google-auth.e2e-spec.ts` e `complete-google-sign-up.use-case.spec.ts` › e-mail ou subject que ganhou conta |
| CA-21 | coberto | `google-auth.e2e-spec.ts` › exige o cabeçalho do cliente web |
| CA-22 | coberto | `sign-in.use-case.spec.ts` › conta sem senha |
| CA-23 | coberto em parte | `google-auth.e2e-spec.ts` › o log de falha inesperada não leva o e-mail; `google-oauth.service.spec.ts` › o log da troca recusada não leva a `error_description` |
| CA-24 | coberto | `environment.spec.ts` › valida credenciais e URLs |
| CA-25 | conferido à mão | Navegador contra a API local; o frontend não tem testes automatizados |
| CA-26 | conferido à mão | Navegador contra a API local, com cookie de cadastro assinado no teste |
| CA-27 | conferido à mão | Navegador contra a API local |

## Para quem integra

O início e o callback são navegações do navegador. O cadastro complementar
consulta o cookie HttpOnly com credenciais incluídas e envia
`X-BookMatch-Client: web` no POST. Configure as quatro variáveis OAuth em cada
ambiente e cadastre a URI de retorno no Google Cloud.

## Pendências

- Validar o fluxo real com credenciais Google e usuário de teste antes de
  publicar. Os testes automatizados usam JWKS e token locais, então a troca do
  `code` com o Google nunca rodou de verdade.
- Configurar `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`
  e `FRONTEND_URL` no `.env` de cada ambiente antes do deploy: sem elas a API
  não sobe.

## Atualização: cadastro em pop-up na área logada

O cadastro pelo Google saiu da tela `/completar-cadastro` e virou um pop-up
obrigatório sobre a área logada (RN-22 a RN-26, CA-27 a CA-30 da spec).

- **Backend**: o callback sem conta redireciona para o destino (`from`), e o
  `POST /api/auth/sign-out` apaga também o cookie `bookmatch_google_signup`.
  As rotas `GET` e `POST /api/auth/google/sign-up` não mudaram.
- **Frontend**: `CompleteSignUpDialog` e `SignUpDoneToast` em
  `features/auth/complete-sign-up/`, usados pelo `AuthenticatedLayout`. Sem
  sessão e com cadastro em andamento, o layout mostra o cabeçalho e um
  esqueleto no lugar da tela da rota, porque as telas chamariam rotas que
  respondem `401` sem sessão.
- **Diferenças do mockup**: Estado vem antes de Cidade, porque a busca de
  cidades depende da UF; o aviso diz "Só a cidade fica pública", porque o
  bairro não é pedido.
- **Verificação**: testes e2e do backend para o redirecionamento e o logout;
  fluxo do frontend conferido no navegador com a API simulada (pop-up vazio e
  preenchido, Esc e clique fora, conclusão com aviso, "Sair da conta" e
  cadastro expirado no `GET` e no `POST`), no celular, no desktop e no tema
  escuro.
- **Pendência**: a foto do pop-up é só prévia; o envio depende da spec de foto
  de perfil.
