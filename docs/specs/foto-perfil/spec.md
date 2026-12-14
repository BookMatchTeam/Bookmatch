# Spec: Foto de perfil

## Motivação

O pop-up obrigatório do cadastro pelo Google já deixa a pessoa escolher uma
foto de perfil, mas só mostra a prévia: a foto não sai do navegador
(login-google RN-25). A API não tem rota para receber a foto, o banco não sabe
qual é a foto de cada usuário e o Garage não guarda nenhuma. Sem isso, o
avatar do app fica sempre com as iniciais, e as próximas telas que mostram
pessoas (matches, mensagens e perfil) não têm foto para exibir.

Esta spec cobre o backend e o frontend:

- o novo domínio `profiles`, com a rota que recebe e troca a foto de perfil
  do usuário da sessão e a rota que entrega a foto;
- o tratamento da imagem e a gravação no Garage, na pasta do usuário
  (armazenamento-arquivos RN-10);
- a foto na resposta da sessão;
- o envio da foto escolhida no pop-up de cadastro pelo Google e a foto no
  avatar do cabeçalho.

**Resultado esperado:** a pessoa escolhe a foto no pop-up de cadastro pelo
Google, conclui o cadastro e passa a ver a própria foto no avatar do app, também
depois de recarregar a página ou entrar de novo.

## Fora de escopo

| Item | Motivo |
|---|---|
| Remover a foto (voltar às iniciais) | Entra com a tela de perfil, que ainda usa dados de exemplo |
| Trocar a foto pela tela de perfil | A rota desta spec já serve para isso. A tela entra com a spec de perfil |
| Foto no cadastro por e-mail e senha | A tela de criar conta não tem escolha de foto |
| Usar a foto da conta Google | A foto do Google continua ignorada (login-google, Fora de escopo) |
| Recortar ou ajustar o enquadramento no frontend | O recorte é sempre o centro da imagem (RN-07) |
| Apagar a pasta do usuário no Garage | Entra com a exclusão de conta |
| Moderação do conteúdo da foto | Não é necessária agora |

## Regras de negócio

**Domínio**
- **RN-01**: A foto de perfil pertence ao novo domínio `profiles` (ADR-011).
  O `profiles` grava a foto e a coluna `users.profile_photo_id`. O `auth` só
  lê essa coluna para devolver o endereço da foto na sessão (RN-15).

**Foto recebida**
- **RN-02**: A foto chega num único campo de arquivo, `photo`, com um arquivo.
  A requisição não tem campos de texto. Um arquivo em outro campo, mais de um
  arquivo ou qualquer campo de texto são recusados.
- **RN-03**: O arquivo tem no máximo 10 MB.
- **RN-04**: O formato é identificado pelo conteúdo do arquivo, e não pelo
  nome nem pelo `Content-Type` enviado. São aceitos JPEG, PNG e WebP. Um
  arquivo que não é imagem, que está corrompido, que está em outro formato ou
  que passa de 40 megapixels é recusado.

**Tratamento da foto**
- **RN-05**: Antes de gravar, a foto:
  1. é girada conforme a orientação do EXIF;
  2. é recortada no centro para um quadrado, com o lado igual ao menor lado
     da imagem;
  3. é reduzida para no máximo 512 × 512 px, sem ser ampliada se for menor;
  4. é convertida para WebP com qualidade 80; de uma imagem animada, fica só
     o primeiro quadro;
  5. perde todos os metadados (EXIF, GPS, XMP, câmera e data).

  Remover os metadados é obrigatório: fotos de celular trazem a localização
  de onde foram tiradas.
- **RN-06**: O tratamento de imagem com o `sharp` sai do domínio `books` para
  o módulo técnico `src/image`, usado pelos dois domínios. Cada domínio
  continua com o seu contrato na `application` e as suas próprias medidas
  (cadastro-livro RN-09 continua igual).
- **RN-07**: O recorte da RN-05 é sempre o centro. A pessoa não escolhe o
  enquadramento.

**Gravação e troca**
- **RN-08**: Cada foto enviada recebe um id novo (UUID v7) e é gravada no
  Garage na chave `storageKeys.profilePhoto(userId, photoId)`
  (`users/<userId>/profile-photo/<photoId>.webp`), com
  `Content-Type: image/webp`. O banco guarda só o id da foto atual, em
  `users.profile_photo_id`. A chave é sempre montada pelo `storageKeys`.
- **RN-09**: O envio segue esta ordem:
  1. validar a presença do arquivo (RN-02, RN-03);
  2. tratar a foto (RN-04, RN-05);
  3. gravar a foto nova no Garage (RN-08);
  4. trocar `users.profile_photo_id` pelo id novo, lendo o id anterior na
     mesma transação, com a linha do usuário travada;
  5. apagar do Garage a foto anterior, se havia uma.

  Nada é gravado se os passos 1 ou 2 falharem.
- **RN-10**: Se a gravação no Garage falhar, nada muda e a resposta é `500`
  `INTERNAL_ERROR`. Se a troca no banco falhar, a API apaga a foto nova do
  Garage e responde `500` `INTERNAL_ERROR`.
- **RN-11**: Se apagar a foto anterior (passo 5) ou a foto nova (RN-10)
  falhar, a resposta não muda e a API registra no log
  `profile_photo_cleanup_failed` com o `userId` e a chave que ficou.
- **RN-12**: Ao trocar a foto, a API registra no log `profile_photo_changed`
  com o `userId` e o `photoId`. O conteúdo da foto não vai para o log.
- **RN-13**: A conta da sessão precisa existir. Se ela não existir mais, a
  API apaga do Garage a foto que acabou de gravar, nada muda no banco e a
  resposta é `401` `UNAUTHENTICATED`.

**Leitura**
- **RN-14**: A rota de foto entrega o WebP guardado, com
  `Content-Type: image/webp` e
  `Cache-Control: private, max-age=31536000, immutable`. O conteúdo de uma
  foto nunca muda: trocar a foto gera um id e um endereço novos.
- **RN-15**: A sessão traz `photoUrl`, o endereço da foto atual relativo à
  raiz da API (`/api/users/<userId>/profile-photo/<photoId>`), ou `null`
  quando o usuário não tem foto. Vale para todas as respostas com os dados da
  conta logada: consulta da sessão, login por senha e conclusão do cadastro
  pelo Google (que sempre responde `null`).
- **RN-16**: A rota de foto exige sessão, e qualquer usuário com sessão pode
  ver a foto de perfil de qualquer usuário, porque a foto vai aparecer nos
  matches e nas mensagens. Sem sessão, a resposta é `401`.
- **RN-17**: A rota de foto responde `404` `PROFILE_PHOTO_NOT_FOUND` quando o
  id do usuário ou da foto não está no formato UUID, quando o usuário não
  existe, quando a foto não é a atual do usuário ou quando o arquivo não está
  no Garage.

**Segurança da requisição**
- **RN-18**: As duas rotas exigem uma sessão válida (`401` `UNAUTHENTICATED`).
  O envio, por ser `PUT`, também exige `X-BookMatch-Client: web` e `Origin`
  permitido (`403` `CSRF_CHECK_FAILED`). A sessão é conferida antes de ler o
  corpo: sem sessão, o arquivo não é lido.

**Frontend**
- **RN-19**: O pop-up de cadastro pelo Google guarda o arquivo escolhido,
  além da prévia. Antes de enviar, o frontend gira a foto conforme o EXIF,
  reduz para caber em 1024 × 1024 px e converte para JPEG com qualidade 0,85,
  com o mesmo utilitário das fotos de livro, que passa a receber o lado máximo
  e sai de `features/bookshelf/lib` para `src/lib`.
- **RN-20**: Uma foto que o navegador não consegue ler (por exemplo, HEIC num
  computador) não troca a prévia, e o pop-up mostra "Não foi possível ler esta
  foto. Tente outra.".
- **RN-21**: Ao concluir o cadastro, o pop-up envia primeiro
  `POST /api/auth/google/sign-up`. Com sucesso, e se houver foto escolhida,
  envia `PUT /api/me/profile-photo`. O botão mostra "Concluindo…" até as duas
  terminarem. Sem foto escolhida, nada muda no fluxo de hoje.
- **RN-22**: Se o envio da foto falhar, por qualquer motivo, o cadastro já
  está concluído: o pop-up fecha normalmente e o aviso de conclusão mostra,
  além da cidade, "Não foi possível salvar sua foto.". A pessoa entra sem
  foto.
- **RN-23**: Com a foto salva, o frontend grava o `photoUrl` da resposta no
  cache da sessão. O avatar do cabeçalho mostra a foto quando a sessão tem
  `photoUrl`, e as iniciais quando não tem ou quando a imagem não carrega.

## Fluxos

### Fluxo principal: cadastro pelo Google com foto

1. No pop-up de cadastro, a pessoa escolhe uma foto. O frontend a reduz e
   mostra a prévia (RN-19).
2. A pessoa preenche UF e cidade, aceita os termos e conclui. O frontend envia
   `POST /api/auth/google/sign-up` e recebe a sessão com `photoUrl: null`
   (RN-15, RN-21).
3. O frontend envia `PUT /api/me/profile-photo` com a foto no campo `photo`
   (RN-02, RN-21).
4. A API confere a sessão e o arquivo, trata a foto, grava no Garage e troca
   `users.profile_photo_id` (RN-03 a RN-09, RN-18).
5. A API registra `profile_photo_changed` e responde `200` com o `photoUrl`
   (RN-12, RN-15).
6. O frontend grava o `photoUrl` na sessão, fecha o pop-up e mostra o aviso
   de conclusão. O avatar do cabeçalho mostra a foto (RN-23).

### Fluxo A: cadastro sem foto

1a. A pessoa não escolhe foto. Ao concluir, o frontend envia só o
`POST /api/auth/google/sign-up`, como hoje (RN-21).

### Fluxo B: foto que o navegador não lê

1b. O navegador não consegue ler o arquivo: a prévia não muda e o pop-up
mostra a mensagem da RN-20.

### Fluxo C: a API recusa a foto ou falha

4c. O arquivo passa de 10 MB, não é uma imagem aceita, o Garage ou o banco
falham: a API responde com o erro (RN-03, RN-04, RN-10). O pop-up fecha e o
aviso de conclusão avisa que a foto não foi salva (RN-22).

### Fluxo D: troca de uma foto que já existe

4d. O usuário já tem foto. A API grava a nova, troca o id no banco e apaga a
anterior do Garage (RN-09). O endereço antigo passa a responder `404`
(RN-17).

5d. Apagar a foto anterior falha: a resposta continua `200` e a API registra
`profile_photo_cleanup_failed` (RN-11).

### Fluxo principal: ver uma foto de perfil

1. O frontend usa o `photoUrl` da sessão como endereço da imagem, com a sessão
   no cookie (RN-15, RN-16).
2. A API confere a sessão, que a foto é a atual do usuário e lê o arquivo no
   Garage (RN-17).
3. A API responde o WebP com cache longo (RN-14).

2a. A foto não é a atual, o usuário não existe ou o arquivo não está no
Garage: `404` `PROFILE_PHOTO_NOT_FOUND`. O avatar mostra as iniciais (RN-17,
RN-23).

## Contrato HTTP

Rotas no novo domínio `profiles`. Os erros seguem o formato único do ADR-003
(`statusCode`, `code`, `message`).

### `PUT /api/me/profile-photo`

Exige o cookie `bookmatch_session`, `X-BookMatch-Client: web` e `Origin`
permitido (RN-18). Corpo `multipart/form-data` com um único campo de arquivo:

| Campo | Tipo | Regra |
|---|---|---|
| `photo` | arquivo | Obrigatório. JPEG, PNG ou WebP, até 10 MB e 40 megapixels (RN-02 a RN-04) |

Resposta `200`, com `Cache-Control: no-store`:

```json
{
  "photoUrl": "/api/users/0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f10/profile-photo/0193a3b2-9d10-7c2e-8f11-3c7d2e9f5a21"
}
```

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sem sessão, sessão inválida ou conta que não existe mais (RN-13, RN-18) |
| 403 | `CSRF_CHECK_FAILED` | Sem `X-BookMatch-Client` ou com `Origin` fora da lista (RN-18) |
| 413 | `PHOTO_TOO_LARGE` | O arquivo passa de 10 MB (RN-03) |
| 422 | `VALIDATION_ERROR` | Sem o campo `photo`, arquivo em outro campo, mais de um arquivo ou campo de texto (RN-02) |
| 422 | `INVALID_PHOTO` | O arquivo não é JPEG, PNG ou WebP, está corrompido ou passa de 40 megapixels (RN-04) |
| 500 | `INTERNAL_ERROR` | O Garage ou o banco falharam (RN-10) |

### `GET /api/users/:userId/profile-photo/:photoId`

Exige o cookie `bookmatch_session` (RN-16). Não exige `X-BookMatch-Client`.

Resposta `200`: o arquivo WebP, com `Content-Type: image/webp` e
`Cache-Control: private, max-age=31536000, immutable` (RN-14).

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sem sessão ou sessão inválida (RN-16) |
| 404 | `PROFILE_PHOTO_NOT_FOUND` | Id fora do formato UUID, usuário inexistente, foto que não é a atual ou arquivo ausente no Garage (RN-17) |

### Rotas que mudam

`GET /api/auth/session`, `POST /api/auth/sign-in` e
`POST /api/auth/google/sign-up` passam a trazer `photoUrl` nos dados da conta
(RN-15):

```json
{
  "id": "0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f10",
  "name": "Ana Souza",
  "email": "ana@exemplo.com",
  "city": { "id": 3550308, "name": "São Paulo", "uf": "SP" },
  "photoUrl": null
}
```

### Documentação a atualizar

- `frontend/docs/contrato-api.md`: nova seção "Perfil (`profiles`)" com as
  duas rotas, `photoUrl` nas respostas da sessão e o `PUT` na exceção de
  `multipart/form-data`.
- Swagger: as duas rotas novas, com `multipart/form-data` no envio e
  `image/webp` na leitura, e `photoUrl` no `SessionResponseDto`.
- `docs/modelos-tabelas.md`: coluna `profile_photo_id` em `users`.
- `backend/docs/adr/011-dominio-profiles.md`: criação do domínio.
- `docs/specs/login-google/spec.md`: a RN-25 passa a apontar para esta spec.

## Critérios de aceite

| ID | Dado | Quando | Então | Regra |
|---|---|---|---|---|
| CA-01 | Usuário com sessão, sem foto | Envia um JPEG válido em `photo` | `200` com `photoUrl`; o WebP está no Garage na pasta do usuário e `users.profile_photo_id` tem o id novo | RN-08, RN-09 |
| CA-02 | Uma foto 1200 × 800 com EXIF de orientação e GPS | É tratada | A saída é WebP 512 × 512, girada, sem metadados | RN-05 |
| CA-03 | Uma foto 300 × 200 | É tratada | A saída é WebP 200 × 200, sem ampliar | RN-05 |
| CA-04 | Um arquivo de texto com nome `.jpg`, um GIF ou um JPEG truncado | É enviado | `422` `INVALID_PHOTO` e nada é gravado | RN-04, RN-09 |
| CA-05 | Um arquivo com mais de 10 MB | É enviado | `413` `PHOTO_TOO_LARGE` e nada é gravado | RN-03 |
| CA-06 | Requisição sem `photo`, com arquivo em outro campo, com dois arquivos ou com campo de texto | É enviada | `422` `VALIDATION_ERROR` | RN-02 |
| CA-07 | Usuário com foto | Envia outra foto | O id no banco muda, a foto anterior sai do Garage e o endereço antigo responde `404` | RN-09, RN-17 |
| CA-08 | Apagar a foto anterior falha | Envia outra foto | `200`, e o log registra `profile_photo_cleanup_failed` com o `userId` e a chave | RN-11 |
| CA-09 | A gravação no Garage falha | Envia uma foto | `500` `INTERNAL_ERROR` e o banco não muda | RN-10 |
| CA-10 | A troca no banco falha | Envia uma foto | `500` `INTERNAL_ERROR` e a foto nova é apagada do Garage | RN-10 |
| CA-11 | Uma foto trocada | A troca termina | O log registra `profile_photo_changed` com `userId` e `photoId` | RN-12 |
| CA-12 | Sessão de uma conta que não existe mais | Envia uma foto | `401` `UNAUTHENTICATED` e nenhuma foto fica no Garage | RN-13 |
| CA-13 | Sem sessão | Envia uma foto ou pede uma foto | `401` `UNAUTHENTICATED` | RN-16, RN-18 |
| CA-14 | Com sessão, sem `X-BookMatch-Client` | Envia uma foto | `403` `CSRF_CHECK_FAILED` | RN-18 |
| CA-15 | Outro usuário com sessão | Pede a foto atual de um usuário | `200`, `image/webp`, com o `Cache-Control` da RN-14 | RN-14, RN-16 |
| CA-16 | Id fora do formato UUID, usuário inexistente, foto que não é a atual ou arquivo ausente | Pede a foto | `404` `PROFILE_PHOTO_NOT_FOUND` | RN-17 |
| CA-17 | Usuário com foto | Consulta a sessão ou entra por senha | A resposta traz o `photoUrl` da foto atual | RN-15 |
| CA-18 | Usuário sem foto | Consulta a sessão ou conclui o cadastro pelo Google | `photoUrl` é `null` | RN-15 |
| CA-19 | Frontend: pop-up com foto escolhida | Conclui o cadastro | O frontend envia o cadastro e depois a foto; o pop-up fecha e o avatar do cabeçalho mostra a foto | RN-21, RN-23 |
| CA-20 | Frontend: pop-up sem foto | Conclui o cadastro | Só o cadastro é enviado e o avatar mostra as iniciais | RN-21, RN-23 |
| CA-21 | Frontend: a API recusa a foto | Conclui o cadastro | O pop-up fecha e o aviso de conclusão diz "Não foi possível salvar sua foto." | RN-22 |
| CA-22 | Frontend: um arquivo que o navegador não lê | É escolhido | A prévia não muda e aparece "Não foi possível ler esta foto. Tente outra." | RN-20 |
| CA-23 | Frontend: sessão com `photoUrl` cuja imagem não carrega | O cabeçalho aparece | O avatar mostra as iniciais | RN-23 |

## Modelo de dados

**Estado atual:** a tabela `users` não tem nenhuma coluna de foto. Os detalhes
estão em `docs/modelos-tabelas.md`.

**O que esta spec cria ou altera:**

| Tabela | Coluna | Tipo | Regra |
|---|---|---|---|
| `users` | `profile_photo_id` | `CHAR(36)`, nula | Id (UUID v7) da foto atual. `NULL` quando o usuário não tem foto. O arquivo fica no Garage em `users/<id>/profile-photo/<profile_photo_id>.webp` (RN-08) |

A coluna guarda só a foto atual: as anteriores são apagadas do Garage ao
trocar (RN-09), e não há histórico. Ela não tem índice, porque a leitura é
sempre pelo id do usuário.

**Migration:** `npm run prisma:migrate -- --name add_profile_photo_to_users`
(não usar `db push`).
