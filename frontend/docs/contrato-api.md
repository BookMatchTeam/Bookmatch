# Contrato da API para o frontend

Este documento define as premissas da comunicação entre o frontend e a API do BookMatch.

## Endereços

| Ambiente | Frontend | API |
| --- | --- | --- |
| Desenvolvimento | `http://localhost:5173` | `http://localhost:3000` |
| Produção | `https://bookmatch.galpao.tech` | `https://api-bookmatch.galpao.tech` |

O frontend lê o endereço da API por `VITE_API_URL`. Variáveis com prefixo `VITE_` são públicas e nunca devem conter segredos.

## Sessão e cookie

A autenticação usa o cookie `bookmatch_session`, criado e apagado pelo backend. O frontend não recebe o token de sessão e não armazena credenciais em `localStorage` ou `sessionStorage`.

Configuração definida para o cookie:

- `HttpOnly`: sempre.
- `Secure`: obrigatório em produção.
- `SameSite=Lax`.
- `Path=/`.
- cookie restrito ao host da API, sem `Domain=.galpao.tech`.
- validade de 7 dias; a consulta da sessão renova o cookie depois de 3 dias e 12 horas.

O cliente HTTP envia `credentials: 'include'` em todas as requisições. Em desenvolvimento, o cookie pode omitir `Secure`, mas deve manter as demais proteções.

## CORS e CSRF

O backend deve responder somente aos origins conhecidos:

- `http://localhost:5173` em desenvolvimento.
- `https://bookmatch.galpao.tech` em produção.

O CORS deve habilitar credenciais e nunca pode combinar `Access-Control-Allow-Origin: *` com cookies.

Para métodos que alteram estado (`POST`, `PUT`, `PATCH` e `DELETE`), o cliente envia `X-BookMatch-Client: web`. O backend deverá exigir esse header e validar `Origin` contra a lista permitida. O header não simples força o preflight do CORS; combinado com `SameSite=Lax`, cookie restrito ao host da API e lista exata de origins, forma a proteção inicial contra CSRF.

Frontend e API são subdomínios de `galpao.tech` e, por isso, pertencem ao mesmo *site* para o navegador. O `SameSite=Lax` não bloqueia requisições vindas de outros subdomínios de `galpao.tech`; ele atua apenas contra sites de outros domínios. A proteção efetiva contra CSRF vem da validação de `Origin` combinada com a exigência de `X-BookMatch-Client`, e o `SameSite` funciona somente como camada complementar.

Requisições `GET`, `HEAD` e `OPTIONS` não enviam `X-BookMatch-Client` e, portanto, não passam por essa verificação. Por isso, esses métodos nunca devem alterar estado no backend.

Exceção: `GET /api/auth/google/callback` pode vincular conta e abrir sessão após
validar o `state` assinado e o código protegido por PKCE; ele chega por
navegação do Google, sem o header CSRF.

O backend deve incluir `X-BookMatch-Client` em `Access-Control-Allow-Headers`. Caso futuramente seja necessário aceitar novos origins ou requisições cross-site, deverá ser adotado um token CSRF explícito antes dessa mudança.

## Formato das respostas

Respostas com conteúdo devem usar JSON e o header `Content-Type: application/json`. Operações concluídas sem conteúdo podem retornar `204 No Content`.

Requisições com corpo também usam JSON, com duas exceções: `POST /api/books`
e `PUT /api/me/profile-photo` enviam `multipart/form-data`, porque levam
fotos. O cliente HTTP (`post` e `put`) passa o `FormData` sem definir o
`Content-Type`, que o navegador monta com o `boundary`. As rotas de foto
(`GET /api/books/:bookId/photos/:photoId` e
`GET /api/users/:userId/profile-photo/:photoId`) respondem o arquivo WebP, e
não JSON.

Toda resposta de erro da API tem o mesmo formato, definido no ADR-003 do
backend (`backend/docs/adr/003-formato-unico-de-erro.md`):

```json
{
  "statusCode": 409,
  "code": "EMAIL_ALREADY_REGISTERED",
  "message": "Este e-mail já está cadastrado."
}
```

- `code` é estável e é o que o frontend usa para decidir o que fazer.
- `message` está em português e pode ser exibida ao usuário.
- Não há `fieldErrors` nem `requestId`: a validação por campo fica no
  formulário do frontend.
- Erro de validação de formato (campo ausente ou de tipo errado) responde
  `422` `VALIDATION_ERROR`. JSON malformado responde `400` `BAD_REQUEST`.
- `403` `CSRF_CHECK_FAILED`: falta o header `X-BookMatch-Client: web` ou o
  `Origin` não está na lista permitida (veja CORS e CSRF).
- `413` `PHOTO_TOO_LARGE`: uma foto passou de 10 MB.
- `429`: limite atingido. Tente de novo mais tarde; o `code` diz qual limite.
- Erros inesperados respondem `500` `INTERNAL_ERROR`, sem detalhes.

O cliente HTTP do frontend também aceita o formato padrão do `ValidationPipe`
do NestJS, em que `message` pode ser uma string ou uma lista de mensagens,
mas a API não o usa mais.

## Endpoints

Todas as rotas ficam sob `https://<api>/api`. As que alteram estado exigem
`X-BookMatch-Client: web`. O Swagger fica em `/api/docs`.

### Localidades (`locations`)

Estados e cidades do IBGE, usados pelo campo de cidade do cadastro. As duas
rotas são `GET` públicas: não exigem sessão nem `X-BookMatch-Client` e
respondem com `Cache-Control: public, max-age=86400`. Spec:
`docs/specs/localidades-ibge/spec.md`.

#### `GET /api/states`

Responde `200` com os 27 estados, em ordem de nome:
`[{ "id": 35, "uf": "SP", "name": "São Paulo" }, ...]`. Não tem erros
próprios.

#### `GET /api/cities?search=<termo>&state=<UF>`

`search` é obrigatório, com 2 a 100 caracteres sem contar os espaços das
pontas. `state` é opcional: sigla com 2 letras, maiúsculas ou minúsculas.
Responde `200` com até 20 cidades cujo nome contém o termo, sem diferença de
maiúsculas e acentos: `[{ "id": 3509502, "name": "Campinas", "uf": "SP" }]`.
As que começam com o termo vêm primeiro; depois, a ordem é pelo nome e pela
sigla. Sem resultados, ou com uma sigla que não existe, responde `[]`.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `search` ausente, curto ou longo, ou `state` fora do formato |

O formulário guarda o `id` da cidade escolhida e o envia como `cityId`.

### Cadastro (`auth`)

O cadastro cria a conta pendente e envia por e-mail um código de 6 dígitos,
válido por 15 minutos. A conta só fica ativa depois que o código é confirmado.

#### `POST /api/auth/sign-up`

```json
{
  "name": "Ana Souza",
  "email": "ana@exemplo.com",
  "password": "Senha@1234",
  "cityId": 3550308,
  "acceptedTerms": true
}
```

Resposta `201`: `{ "email": "ana@exemplo.com" }`, com o e-mail normalizado
(sem espaços nas pontas e em minúsculas), que a tela do código deve usar.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | Campo ausente, de tipo errado ou não previsto (por exemplo, a foto) |
| 422 | `INVALID_NAME` | Nome sem 2 a 100 caracteres, sem contar os espaços das pontas |
| 422 | `INVALID_EMAIL` | Formato inválido ou mais de 254 caracteres |
| 422 | `INVALID_PASSWORD` | Senha sem 8 a 128 caracteres, ou sem letra, ou sem número |
| 422 | `INVALID_CITY` | `cityId` que não é uma cidade de `GET /api/cities` |
| 422 | `TERMS_NOT_ACCEPTED` | `acceptedTerms` diferente de `true` |
| 409 | `EMAIL_ALREADY_REGISTERED` | E-mail de uma conta já ativa |
| 429 | `VERIFICATION_CODE_RESEND_TOO_SOON` | E-mail de conta pendente com envio há menos de 60 s |
| 429 | `VERIFICATION_CODE_SEND_LIMIT_REACHED` | E-mail de conta pendente com 5 envios na última hora |

Se o e-mail for de uma conta ainda pendente, o cadastro é refeito: nome,
senha e cidade são substituídos e um novo código é enviado.

#### `POST /api/auth/email-verification`

```json
{ "email": "ana@exemplo.com", "code": "042317" }
```

Resposta `204`: conta ativada.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `code` sem exatamente 6 dígitos (a tentativa não conta) |
| 422 | `INVALID_VERIFICATION_CODE` | Código errado, e-mail sem cadastro ou nenhum código ativo |
| 422 | `VERIFICATION_CODE_EXPIRED` | Passaram 15 minutos desde o envio |
| 422 | `VERIFICATION_CODE_ATTEMPTS_EXCEEDED` | O código recebeu 5 tentativas erradas |
| 409 | `EMAIL_ALREADY_VERIFIED` | A conta já está ativa |

Só o código mais recente vale. Nos três últimos `422`, o caminho é pedir um
novo código.

#### `POST /api/auth/email-verification/resend`

```json
{ "email": "ana@exemplo.com" }
```

Resposta `204`. Também responde `204`, sem enviar nada, para e-mail sem
cadastro ou de conta já ativa, para não revelar quais contas existem.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | Campo ausente ou de tipo errado |
| 429 | `VERIFICATION_CODE_RESEND_TOO_SOON` | Menos de 60 s desde o último envio |
| 429 | `VERIFICATION_CODE_SEND_LIMIT_REACHED` | 5 envios na última hora |

Os limites contam todos os envios da conta: o cadastro, o cadastro refeito e
os reenvios.

### Sessão (`auth`)

#### Login com Google

`GET /api/auth/google?from=/caminho` é aberto por navegação do navegador e
responde `302` para o Google, com `prompt=select_account` (o Google sempre mostra a escolha de conta). `from` só vale como caminho interno; o padrão é
`/descobrir`. O cookie temporário `bookmatch_google_oauth` é HttpOnly,
SameSite=Lax, `Path=/api/auth/google`, validade de 10 minutos e `Secure` em
produção. O frontend não recebe tokens Google.

`GET /api/auth/google/callback` chega por redirecionamento do Google e sempre
responde `302` para o frontend. Em caso de sucesso, cria
`bookmatch_session` e segue para `from`. Na primeira entrada, cria o cookie
`bookmatch_google_signup` (HttpOnly, SameSite=Lax,
`Path=/api/auth/google/sign-up`, 30 minutos) e também segue para `from`. Lá,
sem sessão, o `AuthenticatedLayout` consulta o cadastro em andamento e abre o
pop-up obrigatório que conclui o cadastro. Sempre apaga
`bookmatch_google_oauth`.

Erros levam a `/entrar?google=` com `cancelado`, `email-nao-verificado`,
`conta-vinculada` ou `falhou`.

`GET /api/auth/google/sign-up` lê o cookie de cadastro e responde `200` com
`{ "email": "ana@gmail.com", "name": "Ana", "from": "/descobrir" }` e
`Cache-Control: no-store`. Cookie ausente, inválido ou vencido responde `401`
`GOOGLE_SIGN_UP_EXPIRED`.

`POST /api/auth/google/sign-up` exige `X-BookMatch-Client: web`, o cookie de
cadastro e `{ "name": "Ana", "cityId": 3550308, "acceptedTerms": true }`. Responde `200` com o mesmo perfil do login por
senha, o cookie de sessão e o cookie de cadastro apagado. Também usa
`Cache-Control: no-store`. Erros possíveis: `422` `VALIDATION_ERROR`,
`INVALID_NAME`, `INVALID_CITY`, `TERMS_NOT_ACCEPTED`;
`401` `GOOGLE_SIGN_UP_EXPIRED`; `409` `EMAIL_ALREADY_REGISTERED`.

Contas sem senha respondem `401` `INVALID_CREDENTIALS` no login por senha.

`POST /api/auth/sign-in` recebe `{ "email": "ana@exemplo.com", "password": "Senha@1234" }`.
Responde `200` com `{ "id": "...", "name": "Ana Souza", "email": "ana@exemplo.com", "city": { "id": 3550308, "name": "São Paulo", "uf": "SP" }, "photoUrl": null, "profilePromptPending": true }`, `Cache-Control: no-store` e o cookie `bookmatch_session` (`HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age=604800`; `Secure` em produção). Não inclui o JWT no corpo.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | E-mail ou senha ausente ou de tipo errado |
| 401 | `INVALID_CREDENTIALS` | E-mail desconhecido, inválido ou senha errada |
| 403 | `EMAIL_NOT_VERIFIED` | Credenciais certas, mas conta pendente |

`GET /api/auth/session` lê o cookie e responde `200` com o mesmo perfil e `Cache-Control: no-store`. Após metade da validade, também substitui o cookie. Sem sessão válida ou com usuário inexistente ou inativo, responde `401` `UNAUTHENTICATED`; se a requisição trouxe o cookie, a resposta o apaga.

`photoUrl` é o endereço da foto de perfil atual, relativo à raiz da API
(`/api/users/<id>/profile-photo/<photoId>`), ou `null` sem foto. Vale para o
login, a sessão e a conclusão do cadastro pelo Google (que responde sempre
`null`). O frontend o usa no `<img>` do avatar prefixado com `VITE_API_URL`,
como as fotos de livro.

`profilePromptPending` é `true` enquanto `users.profile_prompt_seen_at` for
`NULL`, nas respostas do login, sessão e conclusão do cadastro Google. O
convite opcional abre depois do cadastro obrigatório (que agora contém só
nome, quando necessário, cidade e termos). O frontend avisa a API assim que
abre o convite. Se o aviso falhar, o convite permanece utilizável e poderá
aparecer no próximo acesso.

#### `PUT /api/me/name`

Troca o nome no domínio `auth`. Exige sessão, `X-BookMatch-Client: web` e
`Origin` permitido. Recebe `{ "name": "Ana Lima" }`, de 2 a 100 caracteres
após remover espaços das pontas. Responde `200`, `Cache-Control: no-store`,
com o mesmo corpo da sessão. O frontend atualiza o cache da sessão sem apagar
os dados das telas. O log `account_name_changed` contém só o `userId`.

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sessão ausente, inválida ou conta inexistente |
| 403 | `CSRF_CHECK_FAILED` | Header ausente ou `Origin` fora da lista |
| 422 | `VALIDATION_ERROR` | Nome ausente ou de tipo errado |
| 422 | `INVALID_NAME` | Nome fora do limite após remover espaços das pontas |

#### `DELETE /api/me`

Exclui de forma permanente a conta da sessão, criada por e-mail ou pelo Google
(spec `docs/specs/excluir-conta`). Exige sessão, `X-BookMatch-Client: web` e
`Origin` permitido, sem corpo. O banco apaga junto aceites, códigos, gêneros e
todos os livros com formas e fotos; a API apaga as pastas do usuário e dos
livros no Garage. Responde `204`, `Cache-Control: no-store`, e apaga o cookie
de sessão e o `bookmatch_google_signup` (`Max-Age=0`). O frontend descarta a
sessão e o cache com `clearSession`, e o `AuthenticatedLayout` leva a pessoa
para `/entrar`. O log `account_deleted` contém só o `userId`.

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sessão ausente, inválida ou conta já excluída (o cookie é apagado) |
| 403 | `CSRF_CHECK_FAILED` | Header ausente ou `Origin` fora da lista |

`POST /api/auth/sign-out` responde `204` e apaga o cookie de sessão e o cookie `bookmatch_google_signup` (`Max-Age=0`), mesmo sem sessão. É a rota do "Sair da conta" do pop-up de cadastro pelo Google. Os dois endpoints `POST` exigem `X-BookMatch-Client: web` e passam pela checagem de `Origin`; falhas respondem `403` `CSRF_CHECK_FAILED`.

### Livros (`books`)

Specs `docs/specs/cadastro-livro` e `docs/specs/descoberta-por-cidade`. As
quatro rotas exigem o cookie de sessão e respondem `401` `UNAUTHENTICATED` sem
ele.

Formato de um livro, igual na criação e na lista:

```json
{
  "id": "0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90",
  "title": "Macunaíma",
  "author": "Mário de Andrade",
  "condition": "GOOD",
  "shareTypes": ["LOAN", "TRADE"],
  "loanDays": 21,
  "status": "AVAILABLE",
  "photos": [
    {
      "id": "0193c1a2-7c01-7d22-8b10-1a2b3c4d5e6f",
      "role": "COVER",
      "width": 1200,
      "height": 1600,
      "url": "/api/books/0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90/photos/0193c1a2-7c01-7d22-8b10-1a2b3c4d5e6f"
    }
  ],
  "createdAt": "2026-12-14T15:30:00.000Z"
}
```

- `condition`: `LIKE_NEW`, `GOOD`, `WORN` ou `ANNOTATED`.
- `shareTypes`: sempre na ordem `LOAN`, `TRADE`, `DONATION`. Sem `LOAN`,
  `loanDays` vem `null`.
- `status`: `AVAILABLE`, `PAUSED` ou `LENT` (emprestado após aprovação).
- `photos`: na ordem `COVER`, `PAGES`, `DETAIL`. A `url` é relativa à raiz da
  API: o frontend a usa no `<img>` prefixada com `VITE_API_URL`. Frontend e
  API são o mesmo site (`galpao.tech`), e o navegador envia o cookie
  `SameSite=Lax` na imagem.

#### `POST /api/books`

Exige `X-BookMatch-Client: web`. Corpo `multipart/form-data`:

| Campo | Tipo | Obrigatório | Regra |
|---|---|---|---|
| `title` | texto | Sim | 1 a 200 caracteres, sem contar os espaços das pontas |
| `author` | texto | Sim | 1 a 150 caracteres, sem contar os espaços das pontas |
| `condition` | texto | Sim | `LIKE_NEW`, `GOOD`, `WORN` ou `ANNOTATED` |
| `shareTypes` | texto, repetido uma vez por forma | Sim | `LOAN`, `TRADE` ou `DONATION`, de 1 a 3, sem repetir |
| `loanDays` | texto com número | Só com `LOAN` | `15`, `21` ou `30`. Proibido sem `LOAN` |
| `cover` | arquivo | Sim | JPEG, PNG ou WebP, até 10 MB e 40 megapixels |
| `pages` | arquivo | Sim | Idem |
| `detail` | arquivo | Não | Idem |

No máximo 3 arquivos, um por campo, e 10 campos de texto de até 1 KB. A API
gira a foto pelo EXIF, reduz para caber em 1600 × 1600 px, converte para WebP
e remove todos os metadados. Responde `201` com o livro.

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sem sessão válida |
| 403 | `CSRF_CHECK_FAILED` | Sem `X-BookMatch-Client: web` ou `Origin` fora da lista |
| 413 | `PHOTO_TOO_LARGE` | Um arquivo com mais de 10 MB |
| 422 | `VALIDATION_ERROR` | Campo de texto ausente ou fora das regras, `loanDays` sem `LOAN`, falta `cover` ou `pages`, arquivo repetido ou em campo desconhecido, limites de campos |
| 422 | `INVALID_PHOTO` | Arquivo que não é JPEG, PNG ou WebP, corrompido ou com mais de 40 megapixels |
| 500 | `INTERNAL_ERROR` | Falha ao gravar. Nada fica gravado |

#### `GET /api/me/books`

Responde `200` com a lista de livros do usuário da sessão, do mais novo para
o mais antigo, sem paginação, e `Cache-Control: no-store`. Sem livros,
responde `[]`. Livros removidos não aparecem.

#### `GET /api/books/feed?cursor=<cursor>`

O feed exclui também livros já pedidos pelo usuário, em qualquer status do
pedido. Livros `LENT` não aparecem.

Feed da home: os livros `AVAILABLE` e não removidos de outras pessoas da
cidade do usuário da sessão (mesmo `cityId`, lido do banco a cada chamada).
Os livros do próprio usuário nunca aparecem. Responde `200` com
`Cache-Control: no-store`:

```json
{
  "items": [
    {
      "id": "0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90",
      "title": "Macunaíma",
      "author": "Mário de Andrade",
      "condition": "GOOD",
      "shareTypes": ["LOAN", "TRADE"],
      "loanDays": 21,
      "photos": [
        {
          "id": "0193c1a2-7c01-7d22-8b10-1a2b3c4d5e6f",
          "role": "COVER",
          "width": 1200,
          "height": 1600,
          "url": "/api/books/0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90/photos/0193c1a2-7c01-7d22-8b10-1a2b3c4d5e6f"
        }
      ],
      "owner": { "id": "0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f10", "name": "Ana Souza" },
      "createdAt": "2026-12-14T15:30:00.000Z"
    }
  ],
  "nextCursor": "MjAyNi0xMi0xNFQxNTozMDowMC4wMDBafDAxOTNjMWEy"
}
```

- Cada livro segue o formato acima, sem `status` e com o dono (`id` e nome
  completo). Nenhum outro dado da conta do dono sai.
- `items` tem de 0 a 10 livros, do mais novo para o mais antigo (empate pelo
  `id`). O tamanho da página é fixo.
- `nextCursor` é um texto opaco: o frontend só o repete em `?cursor=` para
  pedir a página seguinte. Vem `null` na última página. Um livro publicado
  enquanto a pessoa rola não repete nem desloca as páginas seguintes.

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sem sessão válida |
| 422 | `VALIDATION_ERROR` | `cursor` vazio ou que a API não consegue ler |

#### `GET /api/books/:bookId/photos/:photoId`

Responde `200` com o arquivo, `Content-Type: image/webp` e
`Cache-Control: private, max-age=31536000, immutable`: o conteúdo de uma foto
nunca muda, e trocar uma foto gera outro id. Qualquer usuário com sessão vê a
foto de qualquer livro não removido.

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sem sessão válida |
| 404 | `BOOK_PHOTO_NOT_FOUND` | Id fora do formato UUID, foto inexistente, de outro livro, de livro removido ou sem arquivo |

### Perfil (`profiles`)

Specs `docs/specs/foto-perfil` e `docs/specs/perfil-sobre`. As rotas exigem o cookie de sessão e
respondem `401` `UNAUTHENTICATED` sem ele.

#### `PUT /api/me/profile-photo`

Envia ou troca a foto de perfil do usuário da sessão. Exige
`X-BookMatch-Client: web`. Corpo `multipart/form-data` com um único campo,
sem campos de texto:

| Campo | Tipo | Obrigatório | Regra |
|---|---|---|---|
| `photo` | arquivo | Sim | JPEG, PNG ou WebP, até 10 MB e 40 megapixels |

A API gira a foto pelo EXIF, recorta o centro num quadrado, reduz para no
máximo 512 × 512 px, converte para WebP e remove todos os metadados. A foto
anterior é apagada. Responde `200` com
`{ "photoUrl": "/api/users/<id>/profile-photo/<photoId>" }` e
`Cache-Control: no-store`.

O convite opcional "Complete seu perfil" e a tela "Foto e nome" enviam a
foto reduzida no navegador para caber em 1024 × 1024 px, em JPEG. Enviam a
foto antes do perfil ou nome. Uma falha mantém os campos e a mensagem na
tela; uma tentativa seguinte envia só o que ainda não foi salvo.

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sem sessão válida ou conta que não existe mais |
| 403 | `CSRF_CHECK_FAILED` | Sem `X-BookMatch-Client: web` ou `Origin` fora da lista |
| 413 | `PHOTO_TOO_LARGE` | Arquivo com mais de 10 MB |
| 422 | `VALIDATION_ERROR` | Sem `photo`, arquivo em outro campo, mais de um arquivo ou campo de texto |
| 422 | `INVALID_PHOTO` | Arquivo que não é JPEG, PNG ou WebP, corrompido ou com mais de 40 megapixels |
| 500 | `INTERNAL_ERROR` | Falha ao gravar. A foto atual não muda |

#### `GET /api/users/:userId/profile-photo/:photoId`

Responde `200` com o arquivo, `Content-Type: image/webp` e
`Cache-Control: private, max-age=31536000, immutable`: trocar a foto gera
outro id e outro endereço. Qualquer usuário com sessão vê a foto atual de
qualquer usuário.

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sem sessão válida |
| 404 | `PROFILE_PHOTO_NOT_FOUND` | Id fora do formato UUID, usuário inexistente, foto que não é a atual ou sem arquivo |

#### `GET /api/genres`

Responde `200` com `[{ "id": "poesia", "name": "Poesia" }, ...]`, os 12
gêneros fixos criados pela migration, em ordem alfabética pelo nome.
Sem sessão: `401` `UNAUTHENTICATED`.

#### `GET /api/me/profile`

Responde `200`, `Cache-Control: no-store`, com
`{ "bio": null, "genres": [] }` quando não preenchido. Cada gênero contém
`id` e `name`, em ordem alfabética pelo nome. Sem sessão válida ou conta
inexistente: `401` `UNAUTHENTICATED`.

#### `PUT /api/me/profile`

Exige `X-BookMatch-Client: web` e `Origin` permitido. Recebe
`{ "bio": "Leio no metrô.", "genreIds": ["classicos", "poesia"] }`.
Os dois campos são obrigatórios: `bio` aceita texto ou `null`, até 300
caracteres Unicode (pontos de código) após tirar espaços das pontas; vazio
vira `null`. `genreIds`
aceita de zero a cinco ids distintos. Substitui os dois campos na mesma
transação; lista vazia remove as escolhas. Responde `200`,
`Cache-Control: no-store`, com o mesmo corpo do GET.

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sessão inválida ou conta inexistente |
| 403 | `CSRF_CHECK_FAILED` | Header ausente ou `Origin` fora da lista |
| 422 | `VALIDATION_ERROR` | Campo ausente, tipo errado, bio longa, mais de cinco gêneros ou repetição |
| 422 | `GENRE_NOT_FOUND` | Algum id não existe; nada é gravado |

#### `POST /api/me/profile-prompt/seen`

Sem corpo. Exige sessão, `X-BookMatch-Client: web` e `Origin` permitido.
Responde `204`; grava a data da primeira exibição do convite e nunca a
sobrescreve. Contas antigas também começam com convite pendente.
Sem sessão válida ou conta inexistente: `401` `UNAUTHENTICATED`.
Header ausente ou `Origin` fora da lista: `403` `CSRF_CHECK_FAILED`.

## Tratamento no frontend

- Timeout padrão de 15 segundos.
- Respostas da API usam `cache: 'no-store'`.
- Requisições podem ser canceladas com `AbortSignal`.
- Queries são consideradas atuais por 30 segundos.
- Estados e cidades nunca ficam desatualizados durante o uso: só mudam por migration no backend.
- Falhas de rede, timeout e erros `5xx` recebem no máximo uma nova tentativa.
- Erros `4xx` e mutations não são repetidos automaticamente.
- `401` `UNAUTHENTICATED` representa sessão ausente ou expirada; `INVALID_CREDENTIALS` representa falha no login.
- `403` representa uma ação não permitida: uma sessão válida sem autorização para a ação (`FORBIDDEN`), o login de uma conta que não confirmou o e-mail (`EMAIL_NOT_VERIFIED`, que deve levar a pessoa para `/confirmar-email` com o e-mail) ou uma falha na proteção da requisição (`CSRF_CHECK_FAILED`).

## Pendências conhecidas

Pontos identificados na revisão da Etapa 4 que serão tratados quando a integração com o backend começar.

### Backend

- [x] Habilitar CORS com a lista exata de origins e `credentials: true`.
- [x] Incluir `X-BookMatch-Client` em `Access-Control-Allow-Headers`.
- [x] Validar `Origin` e exigir `X-BookMatch-Client` nos métodos `POST`, `PUT`, `PATCH` e `DELETE`.

Concluídas na spec `docs/specs/criar-conta`. A lista de origins vem de
`CORS_ORIGINS` no backend. Uma requisição sem `Origin` (cliente que não é
navegador) passa pela checagem de origem, mas ainda precisa do header.

### Cliente HTTP

- [x] Aceitar `FormData` no corpo da requisição, sem definir `content-type` manualmente, para permitir o envio de imagens de perfil e capas. Feito na spec `docs/specs/cadastro-livro`: `apiClient.post` envia um `FormData` como `multipart/form-data`.
- [ ] Tratar como `invalid-response` uma resposta bem-sucedida que não seja JSON quando a chamada espera JSON, em vez de devolver o texto como se fosse o tipo esperado.
- [ ] Classificar o status `413` como um tipo de erro próprio, com mensagem sobre tamanho de arquivo. Outros `4xx` sem tratamento específico, como `405` e `410`, continuam como `unknown`.

### Aplicação

- [x] Tratar `401` de forma global, por exemplo no `onError` do `QueryCache`, limpando a sessão e redirecionando para `/entrar`. Depende do fluxo de autenticação da Etapa 5.

Concluída na integração do login. O `QueryCache` e o `MutationCache`
(`services/api/query-client.ts`) avisam quando uma chamada recebe `401`
`UNAUTHENTICATED`. O `AppProviders` então limpa a sessão, e o
`AuthenticatedLayout` leva a pessoa para `/entrar`, guardando a página de
origem para voltar a ela depois do login.
- [ ] Remover `navigateFallbackDenylist: [/^\/api/]` da configuração do PWA, que não tem efeito porque a API está em outro subdomínio.


## Empréstimos (`loans`)

As rotas de pedido e aprovação pertencem a `loans`, e as de conversa a `chat`. Todas exigem o cookie de sessão. As rotas `POST`
exigem também `X-BookMatch-Client: web` e o `Origin` permitido, e respondem
`403` `CSRF_CHECK_FAILED` sem eles. Os erros seguem o formato único do ADR-003
(`statusCode`, `code`, `message`). As respostas JSON usam `Cache-Control: no-store`.
Toda rota responde `401` `UNAUTHENTICATED`
sem sessão válida, e as tabelas abaixo não repetem esse erro. A aprovação
é atômica: fixa o prazo do pedido, marca o livro como `LENT`, encerra os
outros pedidos pendentes e cria conversa, participantes e mensagem automática.

Os endereços de foto (`coverUrl`, `photoUrl`) são relativos à raiz da API e
usam as rotas de foto que já existem: `GET /api/books/:bookId/photos/:photoId`
para a capa (`COVER`) e `GET /api/users/:userId/profile-photo/:photoId` para a
foto de perfil. `photoUrl` é `null` quando a pessoa não tem foto.

As políticas e os textos das telas estão na [spec de empréstimo](../../docs/specs/emprestimo-livro/spec.md).

### `POST /api/loan-requests`

```json
{ "bookId": "0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90" }
```

Resposta `201`:

```json
{
  "id": "0193d0f1-2a3b-7c4d-8e5f-6a7b8c9d0e1f",
  "bookId": "0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90",
  "status": "PENDING",
  "createdAt": "2026-12-14T15:30:00.000Z"
}
```

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `bookId` ausente ou que não é UUID (DTO) |
| 404 | `BOOK_NOT_AVAILABLE` | Livro inexistente, removido, pausado ou emprestado |
| 422 | `CANNOT_REQUEST_OWN_BOOK` | Tentativa de pedir o próprio livro |
| 422 | `BOOK_NOT_FOR_LOAN` | Livro sem LOAN |
| 409 | `LOAN_ALREADY_REQUESTED` | A pessoa já pediu o livro, em qualquer status |

### `GET /api/me/loan-requests/received`

Resposta `200`, com os livros ordenados pelo pedido pendente mais recente:

```json
{
  "newCount": 2,
  "items": [
    {
      "book": {
        "id": "0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90",
        "title": "Torto arado",
        "loanDays": 30,
        "coverUrl": "/api/books/0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90/photos/0193c1a2-7c01-7d22-8b10-1a2b3c4d5e6f"
      },
      "pendingCount": 4,
      "newCount": 2,
      "latestRequesters": [
        {
          "id": "0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f10",
          "name": "Clara Lima",
          "photoUrl": null
        }
      ]
    }
  ]
}
```

`newCount` na raiz é o total de pedidos pendentes não vistos, usado nos badges.
`latestRequesters` contém até 4 pessoas, das mais recentes para as mais antigas.

### `GET /api/me/books/:bookId/loan-requests`

Resposta `200`, com os pedidos `PENDING` do mais recente para o mais antigo:

```json
{
  "book": {
    "id": "0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90",
    "title": "Torto arado",
    "loanDays": 30,
    "coverUrl": "/api/books/0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90/photos/0193c1a2-7c01-7d22-8b10-1a2b3c4d5e6f"
  },
  "items": [
    {
      "id": "0193d0f1-2a3b-7c4d-8e5f-6a7b8c9d0e1f",
      "createdAt": "2026-12-14T15:30:00.000Z",
      "seen": false,
      "requester": {
        "id": "0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f10",
        "name": "Clara Lima",
        "photoUrl": null,
        "memberSince": "2026-12-01T10:00:00.000Z",
        "city": { "name": "Campinas", "uf": "SP" },
        "bio": "Leio de tudo um pouco.",
        "genres": [{ "id": "romance", "name": "Romance" }]
      }
    }
  ]
}
```

`memberSince` é o `users.created_at`, usado no selo "Nova" para contas com
menos de 30 dias e no painel do perfil. `bio` é `null` quando vazia, e `genres` pode ser
vazio. A rota não traz e-mail nem outro dado da conta.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `bookId` que não é UUID |
| 404 | `BOOK_NOT_FOUND` | Livro removido ou pertencente a outra pessoa |

### `POST /api/me/books/:bookId/loan-requests/seen`

```json
{ "requestIds": ["0193d0f1-2a3b-7c4d-8e5f-6a7b8c9d0e1f"] }
```

`requestIds` traz os pedidos que a tela mostrou, até 500. Marca como vistos
só os que são pedidos `PENDING` desse livro, sem sobrescrever uma leitura
anterior. IDs de outro livro, já encerrados ou inexistentes são ignorados, e
um pedido que chegou depois de a tela carregar continua novo.

Resposta `204`.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `bookId` que não é UUID, ou `requestIds` ausente, que não é lista, com item que não é UUID ou com mais de 500 itens |
| 404 | `BOOK_NOT_FOUND` | Livro removido ou pertencente a outra pessoa |

### `POST /api/loan-requests/:requestId/approve`

Sem corpo.

Resposta `200`:

```json
{ "conversationId": "0193d1a0-5b6c-7d8e-9f0a-1b2c3d4e5f60" }
```

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `requestId` que não é UUID |
| 404 | `LOAN_REQUEST_NOT_FOUND` | Pedido inexistente ou livro pertencente a outra pessoa |
| 409 | `LOAN_REQUEST_NOT_PENDING` | Pedido já aprovado ou encerrado |
| 409 | `BOOK_NOT_AVAILABLE` | Livro pausado, removido ou já emprestado |

### `GET /api/me/loan-requests/sent`

Resposta `200`, do pedido mais recente para o mais antigo:

```json
{
  "items": [
    {
      "id": "0193d0f1-2a3b-7c4d-8e5f-6a7b8c9d0e1f",
      "status": "APPROVED",
      "createdAt": "2026-12-14T15:30:00.000Z",
      "book": {
        "id": "0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90",
        "title": "Torto arado",
        "loanDays": 30,
        "coverUrl": "/api/books/0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90/photos/0193c1a2-7c01-7d22-8b10-1a2b3c4d5e6f"
      },
      "owner": { "id": "0193a3b2-7c4e-7a1d-9f00-aaaaaaaaaaaa", "name": "Bia Martins" },
      "conversationId": "0193d1a0-5b6c-7d8e-9f0a-1b2c3d4e5f60"
    }
  ]
}
```

`status` é `PENDING`, `APPROVED` ou `CLOSED`. `conversationId` só é preenchido
em `APPROVED`. Nos outros status, é `null`. `loanDays` é o do pedido aprovado
em `APPROVED` e o do livro nos demais.

## Conversas (`chat`)

Todas as rotas exigem sessão. Os `POST` exigem `X-BookMatch-Client: web` e
um `Origin` presente e permitido, com `403` `CSRF_CHECK_FAILED` se faltar
ou for inválido. As respostas JSON usam `Cache-Control: no-store`.

### `GET /api/conversations`

Resposta `200`, da última mensagem mais recente para a mais antiga:

```json
{
  "items": [
    {
      "id": "0193d1a0-5b6c-7d8e-9f0a-1b2c3d4e5f60",
      "type": "LOAN",
      "partner": {
        "id": "0193a3b2-7c4e-7a1d-9f00-aaaaaaaaaaaa",
        "name": "Bia Martins",
        "photoUrl": null
      },
      "book": {
        "id": "0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90",
        "title": "Torto arado",
        "coverUrl": "/api/books/0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90/photos/0193c1a2-7c01-7d22-8b10-1a2b3c4d5e6f"
      },
      "unreadCount": 1,
      "lastMessage": {
        "kind": "LOAN_APPROVED",
        "text": null,
        "sentAt": "2026-12-14T16:00:00.000Z",
        "fromMe": false
      }
    }
  ]
}
```

`type` é `LOAN` (pedido aprovado) ou `TRADE` (match de troca). Na troca,
`book` é o livro da outra pessoa, e a primeira mensagem tem `kind`
`TRADE_MATCHED`, sem texto nem remetente. `partner` é o outro participante.
`unreadCount` conta textos da outra pessoa e mensagens automáticas posteriores
ao `last_read_at` do participante. Sem marcador, conta todas essas mensagens. Em `LOAN_APPROVED`, `text` é `null` e `fromMe` é
`false`.

### `GET /api/conversations/:conversationId`

Resposta `200`, com as mensagens da mais antiga para a mais recente:

```json
{
  "id": "0193d1a0-5b6c-7d8e-9f0a-1b2c3d4e5f60",
  "type": "LOAN",
  "myRole": "BORROWER",
  "partner": {
    "id": "0193a3b2-7c4e-7a1d-9f00-aaaaaaaaaaaa",
    "name": "Bia Martins",
    "photoUrl": null
  },
  "loan": {
    "status": "APPROVED",
    "loanDays": 30,
    "book": {
      "id": "0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90",
      "title": "Torto arado",
      "coverUrl": "/api/books/0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90/photos/0193c1a2-7c01-7d22-8b10-1a2b3c4d5e6f"
    }
  },
  "unreadCount": 1,
  "messages": [
    {
      "id": "0193d1a0-5b6d-7000-8000-000000000001",
      "kind": "LOAN_APPROVED",
      "text": null,
      "sentAt": "2026-12-14T16:00:00.000Z",
      "fromMe": false
    },
    {
      "id": "0193d1a2-0000-7000-8000-000000000002",
      "kind": "TEXT",
      "text": "Oi, Bia! Posso buscar sábado de manhã?",
      "sentAt": "2026-12-14T16:05:00.000Z",
      "fromMe": true
    }
  ]
}
```

`myRole` é `LENDER` para o dono do livro e `BORROWER` para quem pediu. O
frontend usa esse campo para escolher o texto da mensagem automática.
Na conversa de empréstimo, `trade` é `null`.

Na conversa de troca (`type: "TRADE"`), `myRole` e `loan` são `null`, e
`trade` traz os dois livros do match:

```json
{
  "type": "TRADE",
  "myRole": null,
  "loan": null,
  "trade": {
    "myBook": { "id": "…", "title": "Memórias póstumas de Brás Cubas", "coverUrl": "/api/books/…/photos/…" },
    "partnerBook": { "id": "…", "title": "Dom Casmurro", "coverUrl": "/api/books/…/photos/…" }
  }
}
```

`myBook` é o livro do usuário da sessão; `partnerBook`, o da outra pessoa.
A rota não marca a conversa como lida, porque `GET` não altera estado.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `conversationId` que não é UUID |
| 404 | `CONVERSATION_NOT_FOUND` | Conversa inexistente ou usuário fora dos participantes |

### `POST /api/conversations/:conversationId/messages`

```json
{ "text": "Oi, Bia! Posso buscar sábado de manhã?" }
```

Resposta `201`, com a mensagem no mesmo formato de `messages`:

```json
{
  "id": "0193d1a2-0000-7000-8000-000000000002",
  "kind": "TEXT",
  "text": "Oi, Bia! Posso buscar sábado de manhã?",
  "sentAt": "2026-12-14T16:05:00.000Z",
  "fromMe": true
}
```

Enviar uma mensagem também marca a conversa como lida para quem enviou.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `text` ausente ou que não é texto (DTO) |
| 422 | `INVALID_MESSAGE_TEXT` | Texto vazio ou acima de 1000 code points após trim |
| 404 | `CONVERSATION_NOT_FOUND` | Conversa inexistente ou usuário fora dos participantes |

### `POST /api/conversations/:conversationId/read`

Sem corpo. Avança a leitura da conversa para o momento atual para o usuário
da sessão, sem recuar um marcador mais recente.

Resposta `204`.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `conversationId` que não é UUID |
| 404 | `CONVERSATION_NOT_FOUND` | Conversa inexistente ou usuário fora dos participantes |

## Trocas (`trades`)

Curtidas de troca, a aba Trocas, a estante de troca de quem curtiu e o match.
Valem as mesmas regras de sessão, CSRF, `Origin`, `Cache-Control: no-store` e
endereços de foto das seções de Empréstimos e Conversas. Toda rota responde
`401` `UNAUTHENTICATED` sem sessão válida. As políticas e os textos das telas
estão na [spec do match de troca](../../docs/specs/match-troca/spec.md).

O frontend também mostra exemplos mocados na home e na aba Trocas. Os IDs dos
exemplos começam com `exemplo-` e nunca chegam à API (match-troca RN-23 a
RN-25).

### `POST /api/trade-likes`

```json
{
  "bookId": "0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90",
  "replyToLikeId": "0193d0f1-2a3b-7c4d-8e5f-6a7b8c9d0e1f"
}
```

`replyToLikeId` é opcional: a estante de troca envia a curtida que a abriu, e
o match usa essa curtida. Sem ele (home), o match usa a curtida pendente mais
recente do dono do livro em um livro de troca do usuário.

Resposta `201`:

```json
{
  "id": "0193d2b0-1a2b-7c3d-8e4f-5a6b7c8d9e0f",
  "bookId": "0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90",
  "createdAt": "2026-12-14T15:30:00.000Z",
  "match": {
    "conversationId": "0193d1a0-5b6c-7d8e-9f0a-1b2c3d4e5f60",
    "partner": { "id": "…", "name": "Clara Lima", "photoUrl": null },
    "myBook": { "id": "…", "title": "Dom Casmurro", "coverUrl": "/api/books/…/photos/…" },
    "partnerBook": { "id": "…", "title": "Memórias póstumas de Brás Cubas", "coverUrl": "/api/books/…/photos/…" }
  }
}
```

`match` é `null` quando a curtida ficou pendente.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `bookId` ausente ou não UUID; `replyToLikeId` não UUID |
| 404 | `BOOK_NOT_AVAILABLE` | Livro inexistente, pausado, emprestado ou removido |
| 422 | `CANNOT_LIKE_OWN_BOOK` | Livro do próprio usuário |
| 422 | `BOOK_NOT_FOR_TRADE` | Livro sem `TRADE` |
| 409 | `TRADE_ALREADY_LIKED` | O usuário já curtiu o livro, em qualquer status |
| 404 | `TRADE_LIKE_NOT_FOUND` | `replyToLikeId` não é mais uma curtida válida para o match |

### `GET /api/me/trade-likes/received`

Resposta `200`, da curtida mais recente para a mais antiga. Só curtidas
pendentes em livros de troca disponíveis do usuário:

```json
{
  "items": [
    {
      "id": "0193d0f1-2a3b-7c4d-8e5f-6a7b8c9d0e1f",
      "createdAt": "2026-12-14T13:00:00.000Z",
      "book": { "id": "…", "title": "Dom Casmurro", "coverUrl": "/api/books/…/photos/…" },
      "liker": { "id": "…", "name": "Clara Lima", "photoUrl": null },
      "likerTradeBookCount": 3
    }
  ]
}
```

`likerTradeBookCount` conta os livros de troca disponíveis de quem curtiu que
o usuário ainda não curtiu. O número de itens entra no badge de Matches.

### `GET /api/me/trade-likes/:likeId/shelf`

Resposta `200`: `like`, no formato de um item da rota anterior, e `items`,
os livros contados em `likerTradeBookCount`, do mais novo para o mais antigo,
no formato dos itens de `GET /api/books/feed`.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `likeId` que não é UUID |
| 404 | `TRADE_LIKE_NOT_FOUND` | Curtida inexistente, de outra pessoa ou não pendente |

### `POST /api/trade-likes/:likeId/dismiss`

Sem corpo. Dispensa a curtida, que sai da aba Trocas. Resposta `204`.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `likeId` que não é UUID |
| 404 | `TRADE_LIKE_NOT_FOUND` | Curtida inexistente, de outra pessoa ou não pendente |

## Tempo real (WebSocket)

Mensagens e conversas novas chegam sem recarregar a tela por um WebSocket:
`wss://api-bookmatch.galpao.tech/api/realtime` (em desenvolvimento,
`ws://localhost:3000/api/realtime`). A decisão está no
[ADR-014](../../backend/docs/adr/014-tempo-real-por-websocket.md).

O navegador envia o cookie de sessão no upgrade. A API recusa antes de abrir
a conexão, com status HTTP e sem corpo JSON:

| Status | Quando |
|---|---|
| 404 | Caminho diferente de `/api/realtime` |
| 403 | `Origin` ausente ou fora da lista do CORS |
| 401 | Sessão ausente, inválida ou expirada |

O canal só vai do servidor para o cliente: enviar mensagem continua sendo
`POST /api/conversations/:conversationId/messages`, e o que o cliente
escreve no socket é ignorado (no máximo 1 KiB por quadro). Os eventos são
JSON:

```json
{
  "type": "message.created",
  "conversationId": "0193d1a0-5b6c-7d8e-9f0a-1b2c3d4e5f60",
  "message": {
    "id": "0193d1a2-0000-7000-8000-000000000002",
    "kind": "TEXT",
    "text": "Oi, Bia! Posso buscar sábado de manhã?",
    "sentAt": "2026-12-14T16:05:00.000Z",
    "fromMe": false
  }
}
```

```json
{ "type": "conversation.created", "conversationId": "0193d1a0-5b6c-7d8e-9f0a-1b2c3d4e5f60" }
```

- `message.created` vai para todos os participantes, inclusive para quem
  enviou (outras abas e aparelhos), com `fromMe` do ponto de vista de quem
  recebe. `message` tem o formato de `messages` da conversa. O evento não
  altera a leitura.
- `conversation.created` vai para os dois participantes quando um empréstimo
  é aprovado ou quando dá match de troca.
- Tipos desconhecidos devem ser ignorados.
- O servidor manda `ping` a cada 30 segundos e fecha a conexão que não
  responder. Quando a sessão expira, fecha com o código `4401`; o cliente
  confere a sessão em vez de reconectar.
- Eventos emitidos com a conexão caída não são reenviados. Ao conectar ou
  reconectar, o cliente busca de novo as conversas.
