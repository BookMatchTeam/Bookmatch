# ADR-007: Login Google pelo backend

## Status

Aceito.

## Contexto

As telas de entrada já oferecem Google, mas não autenticam. O BookMatch usa
sessão própria em cookie HttpOnly e precisa vincular contas existentes pelo
e-mail verificado, além de concluir nome, cidade, UF e termos na primeira
entrada.

## Decisão

O backend executa Authorization Code com PKCE S256. O navegador navega para a
rota de início e volta pelo callback; o backend troca o código e valida o ID
token com o JWKS público do Google. `state` e `code_verifier` ficam em JWT
temporário HttpOnly de dez minutos. O token Google não é persistido. A sessão
final usa o mesmo cookie do login por senha.

O callback `GET` pode vincular uma conta, ativá-la e abrir sessão. É exceção à
regra geral de que `GET` não altera estado: a transição exige o `state`
assinado, de uso limitado no tempo, e o código protegido por PKCE. O callback
não exige `X-BookMatch-Client`, pois chega por navegação do Google. O `POST`
que conclui o cadastro mantém a proteção CSRF usual.

## Alternativas consideradas

- Botão do Google Identity Services no frontend: levaria a verificação do
  token e a orquestração do fluxo para duas camadas.
- Firebase Auth ou serviço equivalente: adicionaria uma dependência operacional
  e outro ciclo de sessão, sem necessidade para um provedor.

## Consequências

O backend precisa de credenciais OAuth e URI de retorno cadastrada no Google
Cloud. Contas criadas pelo Google têm `password_hash` nulo. O cadastro novo só
é persistido depois do aceite dos termos. Uma conta existente com o mesmo
e-mail verificado é vinculada, conforme a spec de login Google.
