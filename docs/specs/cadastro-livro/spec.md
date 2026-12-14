# Spec: Cadastro de livro na estante

## Motivação

O frontend já tem a Estante e o fluxo de adicionar livro (fotos, detalhes,
revisão e comemoração), mas tudo com dados de exemplo: o livro publicado só
existe na memória da aba e some ao recarregar a página, e a câmera é
simulada. O backend ainda não tem livros, e o armazenamento de arquivos
(Garage, ADR-006) está pronto, mas nenhuma funcionalidade o usa.

Esta spec cobre:

- as tabelas `books`, `book_share_types` e `book_photos`;
- a rota que cria um livro com as fotos, num único envio `multipart/form-data`;
- o tratamento das fotos (formato, tamanho e remoção de metadados) e a
  gravação no Garage;
- a rota que entrega uma foto e a que lista os livros do usuário;
- a integração do fluxo de adicionar livro e da aba Ofereço com essas rotas,
  com a câmera do aparelho no lugar da simulada.

**Resultado esperado:** a pessoa fotografa o livro com a câmera do celular,
preenche os detalhes, publica, e o livro fica gravado na sua estante, com as
fotos guardadas no Garage e visíveis na aba Ofereço, também depois de
recarregar a página.

## Fora de escopo

| Item | Motivo |
|---|---|
| Editar, pausar ou remover um livro | Terão spec própria. A coluna `deleted_at` já é criada (RN-21), mas nenhuma rota a preenche ainda |
| Local de entrega | Precisa de um modelo próprio de pontos de encontro. O campo sai do formulário (RN-29) |
| "Quem vê" (visibilidade do livro) | Entra com a spec de descoberta. A linha sai da revisão (RN-29) |
| Reconhecer o livro pela foto, ISBN e catálogo de obras | Título e autor são texto livre nesta spec |
| Curtidas, matches, empréstimos e histórico | As abas Em andamento e Histórico continuam com dados de exemplo (RN-30) |
| Mostrar livros de outras pessoas | Entra com a spec de descoberta. A rota de foto já aceita qualquer sessão (RN-17) |
| Paginação da lista de livros | Uma estante pessoal tem poucos livros. Entra quando fizer falta |
| Enviar as fotos antes de publicar | Exigiria pasta temporária e limpeza de fotos sem livro. O envio é único, no fim (RN-11) |
| Flash, foco manual e troca de lente no visor | O visor usa a lente traseira com os ajustes automáticos do navegador (RN-24) |
| Limite de requisições por usuário | A API ainda não tem limite de requisições. Entra com a spec que criar esse mecanismo |
| Apagar do Garage as fotos de um livro removido | Entra com a remoção de livro |

## Regras de negócio

**Dados do livro**
- **RN-01**: O título tem de 1 a 200 caracteres e o autor de 1 a 150,
  contados depois de remover os espaços nas pontas. São gravados sem esses
  espaços.
- **RN-02**: O estado de conservação é um destes: `LIKE_NEW` (como novo),
  `GOOD` (bom), `WORN` (gasto) ou `ANNOTATED` (com anotações).
- **RN-03**: O livro tem de 1 a 3 formas de compartilhamento, sem repetição,
  entre `LOAN` (empréstimo), `TRADE` (troca) e `DONATION` (doação).
- **RN-04**: O prazo de empréstimo (`loanDays`) é 15, 21 ou 30 dias. É
  obrigatório quando o livro aceita `LOAN` e proibido quando não aceita.
- **RN-05**: O dono do livro é o usuário da sessão. O livro nasce com o status
  `AVAILABLE`.

**Fotos recebidas**
- **RN-06**: As fotos chegam em três campos de arquivo, cada um com no máximo
  um arquivo:
  - `cover` (capa): obrigatório;
  - `pages` (páginas abertas, para mostrar a conservação): obrigatório;
  - `detail` (dedicatória, marcas, lombada): opcional.

  Um arquivo em qualquer outro campo é recusado.
- **RN-07**: Cada arquivo tem no máximo 10 MB.
- **RN-08**: O formato é identificado pelo conteúdo do arquivo, e não pelo nome
  nem pelo `Content-Type` enviado. São aceitos JPEG, PNG e WebP. Um arquivo
  que não é imagem, que está corrompido, que está em outro formato ou que
  passa de 40 megapixels é recusado.

**Tratamento das fotos**
- **RN-09**: Antes de gravar, cada foto:
  1. é girada conforme a orientação do EXIF;
  2. é reduzida para caber em 1600 × 1600 px, mantendo a proporção, sem ser
     ampliada se for menor;
  3. é convertida para WebP com qualidade 80; de uma imagem animada, fica só o
     primeiro quadro;
  4. perde todos os metadados (EXIF, GPS, XMP, câmera e data).

  Remover os metadados é obrigatório: fotos de celular trazem a localização
  de onde foram tiradas, normalmente a casa da pessoa.
- **RN-10**: Cada foto recebe um id próprio (UUID v7) e é gravada no Garage na
  chave `storageKeys.bookPhoto(bookId, photoId)`
  (`books/<bookId>/photos/<photoId>.webp`), com `Content-Type: image/webp`. A
  chave não é guardada no banco: é sempre montada pelo `storageKeys`
  (armazenamento-arquivos RN-11).

**Consistência da criação**
- **RN-11**: A criação segue esta ordem:
  1. validar os campos de texto e a presença das fotos (RN-01 a RN-07);
  2. tratar todas as fotos (RN-08, RN-09);
  3. gravar as fotos no Garage (RN-10);
  4. gravar o livro, as formas de compartilhamento e as fotos numa única
     transação do banco.

  Nada é gravado no Garage nem no banco se os passos 1 ou 2 falharem.
- **RN-12**: Se a gravação de uma foto no Garage ou a transação do banco
  falharem, a API apaga as fotos do livro que já tinha gravado no Garage e
  responde `500` `INTERNAL_ERROR`. Se apagar também falhar, registra no log
  `book_photo_cleanup_failed` com o `bookId` e as chaves que ficaram.
- **RN-13**: Ao criar o livro, a API registra no log `book_created` com o
  `bookId`, o `ownerId` e a quantidade de fotos. Título, autor e conteúdo das
  fotos não vão para o log.

**Leitura**
- **RN-14**: A lista "meus livros" traz os livros do usuário da sessão que não
  foram removidos (RN-21), do mais novo para o mais antigo, sem paginação.
- **RN-15**: Cada livro nas respostas traz suas fotos na ordem `COVER`,
  `PAGES`, `DETAIL`, cada uma com o endereço da rota de foto (RN-16), relativo
  à raiz da API.
- **RN-16**: A rota de foto entrega o WebP guardado, com
  `Content-Type: image/webp` e `Cache-Control: private, max-age=31536000, immutable`.
  O conteúdo de uma foto nunca muda depois de gravado: trocar uma foto, quando
  existir, gera um novo id.
- **RN-17**: A rota de foto exige sessão, e qualquer usuário com sessão pode ver
  a foto de qualquer livro não removido. Fotos não são públicas: sem sessão,
  a resposta é `401`.
- **RN-18**: A rota de foto responde `404` `BOOK_PHOTO_NOT_FOUND` quando o id
  do livro ou da foto não está no formato UUID, quando a foto não existe,
  quando ela pertence a outro livro, quando o livro foi removido (RN-21) ou
  quando o arquivo não está no Garage.

**Segurança da requisição**
- **RN-19**: As três rotas exigem uma sessão válida (`401` `UNAUTHENTICATED`).
  A criação, por ser `POST`, também exige `X-BookMatch-Client: web` e
  `Origin` permitido (`403` `CSRF_CHECK_FAILED`), como as outras rotas que
  alteram estado.
- **RN-20**: A criação aceita no máximo 3 arquivos e 10 campos de texto por
  requisição, com até 1 KB por campo de texto. O que passar disso é recusado
  antes de qualquer tratamento.

**Remoção lógica**
- **RN-21**: `books.deleted_at` marca um livro removido. Enquanto ela estiver
  vazia, o livro existe. Todas as leituras desta spec ignoram livros com
  `deleted_at` preenchido. As fotos, as formas de compartilhamento e o arquivo
  no Garage seguem o livro e não têm coluna própria de remoção.

**Fotos no frontend**
- **RN-22**: A tela de fotos tem três espaços, na ordem Capa, Páginas e
  Detalhe (opcional). O espaço da vez é o primeiro vazio, ou o que a pessoa
  tocou para refazer, e a instrução no centro da tela muda conforme ele:
  - Capa: "Enquadre a capa inteira, com boa luz";
  - Páginas: "Agora uma página aberta, para mostrar o estado";
  - Detalhe: "Algum detalhe? Dedicatória, marcas, lombada";
  - todos preenchidos: "Pronto! Toque em Continuar".
- **RN-23**: Cada foto tirada ou escolhida vai para o espaço da vez. Tocar num
  espaço preenchido o torna o espaço da vez, e a próxima foto o substitui.
  "Continuar" fica liberado quando Capa e Páginas estão preenchidas.
- **RN-24**: Ao abrir a tela de fotos, o frontend pede a permissão da câmera
  (`getUserMedia`, lente traseira) e mostra a imagem ao vivo no visor. O botão
  de tirar foto captura o quadro do visor para o espaço da vez, com um clarão
  rápido de confirmação, sem tela de "usar ou repetir": refazer é tocar no
  espaço. Com a permissão negada, sem câmera ou sem suporte no navegador, o
  visor explica o motivo (com "Tentar de novo" quando faz sentido) e o botão
  de tirar foto abre a câmera nativa do aparelho
  (`<input type="file" accept="image/*" capture="environment">`). O botão da
  galeria abre a galeria e aceita uma foto por vez. Com os três espaços
  preenchidos, o visor mostra a última foto. A câmera é desligada ao sair da
  tela. O botão de flash sai.
- **RN-25**: Antes de guardar a foto, o frontend a reduz para caber em
  2048 × 2048 px, já girada conforme o EXIF, e a converte para JPEG com
  qualidade 0,85. A foto fica na memória como arquivo (`Blob`), e a miniatura
  usa um endereço local (`URL.createObjectURL`), liberado quando a foto é
  trocada ou a tela é fechada.
- **RN-26**: Uma foto que o navegador não consegue ler (por exemplo, HEIC num
  computador) não entra no espaço, e a tela mostra "Não foi possível ler esta
  foto. Tente outra.".

**Publicação no frontend**
- **RN-27**: Ao publicar, o frontend envia `POST /api/books` com os campos de
  texto e as fotos nos campos `cover`, `pages` e `detail` (RN-06). O
  `loanDays` só é enviado quando o livro aceita empréstimo (RN-04). O
  `apiClient` passa a aceitar `FormData` sem definir o `Content-Type`, que o
  navegador monta com o `boundary`.
- **RN-28**: Se a publicação falhar, a pessoa continua na revisão, com as fotos
  e os dados preservados, e vê a `message` da API, ou "Não foi possível
  publicar. Tente de novo." quando não houver resposta. Depois do sucesso, o
  frontend recarrega a lista de livros (RN-14) e a comemoração mostra a
  quantidade de livros dessa lista.
- **RN-29**: Os campos "Onde você pode entregar" (detalhes) e "Quem vê"
  (revisão) saem do fluxo, junto com os dados de exemplo de locais e de
  público.

**Estante no frontend**
- **RN-30**: A aba Ofereço e a contagem "N livros oferecidos" passam a vir de
  `GET /api/me/books`. As abas Em andamento e Histórico continuam com dados de
  exemplo. Um livro `AVAILABLE` aparece sem selo e um `PAUSED` com o selo
  "Pausado". A foto do card é a capa.

## Fluxos

### Fluxo principal: adicionar um livro

1. A pessoa toca em "Adicionar livro" na aba Ofereço.
2. A tela de fotos pede a permissão da câmera e mostra o visor ao vivo. A
   pessoa enquadra a capa e toca no botão de tirar foto (RN-22, RN-24).
3. O frontend reduz a foto e a coloca no espaço Capa (RN-25). A instrução
   passa para as páginas (RN-22).
4. A pessoa fotografa as páginas e, se quiser, um detalhe, e toca em
   "Continuar" (RN-23).
5. A pessoa preenche título, autor, conservação, formas de compartilhamento e,
   se escolheu empréstimo, o prazo (RN-01 a RN-04, RN-29).
6. A revisão mostra a prévia do card. A pessoa toca em "Publicar".
7. O frontend envia `POST /api/books` (RN-27).
8. A API confere a sessão e a proteção da requisição (RN-19, RN-20), valida
   os dados (RN-01 a RN-07), trata as fotos (RN-08, RN-09), grava as fotos no
   Garage (RN-10) e grava o livro no banco (RN-05, RN-11). Registra
   `book_created` (RN-13) e responde `201` com o livro.
9. O frontend recarrega a lista de livros e mostra a comemoração com a
   quantidade de livros da estante (RN-28).
10. Em "Ver minha estante", a aba Ofereço mostra o livro novo no topo, com a
    capa carregada pela rota de foto (RN-14 a RN-17, RN-30).

2a. A pessoa nega a câmera, ou o aparelho não tem câmera: o visor explica o
motivo e o botão de tirar foto abre a câmera nativa do aparelho. A galeria
continua disponível (RN-24).

3a. O navegador não consegue ler a foto: ela não entra no espaço e a tela
mostra "Não foi possível ler esta foto. Tente outra." (RN-26).

4a. A capa saiu ruim: a pessoa toca no espaço Capa e tira outra foto, que
substitui a anterior (RN-23).

4b. A pessoa escolhe uma foto da galeria: ela vai para o espaço da vez, uma
por vez (RN-24).

8a. Um campo de texto está fora das regras, falta `cover` ou `pages`, ou há
arquivo em campo desconhecido: `422` `VALIDATION_ERROR`, e nada é gravado
(RN-01 a RN-06, RN-11).

8b. Um arquivo passa de 10 MB: `413` `PHOTO_TOO_LARGE`, e nada é gravado
(RN-07).

8c. Um arquivo não é JPEG, PNG ou WebP, está corrompido ou passa de 40
megapixels: `422` `INVALID_PHOTO`, e nada é gravado (RN-08).

8d. O Garage ou o banco falham: a API apaga as fotos já gravadas e responde
`500` `INTERNAL_ERROR` (RN-12).

8e. Sem sessão ou sem a proteção da requisição: `401` ou `403`, e nada é
gravado (RN-19).

9a. A publicação falhou: a pessoa continua na revisão com tudo preenchido e vê
a mensagem de erro (RN-28).

### Fluxo principal: ver a estante

1. A aba Ofereço chama `GET /api/me/books` (RN-30).
2. A API devolve os livros não removidos do usuário, do mais novo para o mais
   antigo (RN-14, RN-15, RN-21).
3. Cada card carrega a capa por `GET /api/books/<bookId>/photos/<photoId>`,
   com o cookie de sessão (RN-16, RN-17). O navegador guarda a imagem em
   cache e não a pede de novo.

3a. A foto não existe, é de outro livro ou o livro foi removido: `404`
`BOOK_PHOTO_NOT_FOUND`, e o card mostra o espaço da capa vazio (RN-18).

## Contrato HTTP

As rotas ficam no domínio novo `books`. Todas exigem sessão (RN-19). Os erros
seguem o formato único do ADR-003 (`statusCode`, `code`, `message`).

### `POST /api/books`

Exige o cookie de sessão e `X-BookMatch-Client: web`. O corpo é
`multipart/form-data`, a única exceção ao JSON nas requisições da API, porque
leva arquivos.

| Campo | Tipo | Obrigatório | Regra |
|---|---|---|---|
| `title` | texto | Sim | RN-01 |
| `author` | texto | Sim | RN-01 |
| `condition` | texto | Sim | `LIKE_NEW`, `GOOD`, `WORN` ou `ANNOTATED` (RN-02) |
| `shareTypes` | texto, repetido uma vez por forma | Sim | `LOAN`, `TRADE` ou `DONATION`, de 1 a 3, sem repetir (RN-03) |
| `loanDays` | texto com número inteiro | Só com `LOAN` | `15`, `21` ou `30` (RN-04) |
| `cover` | arquivo | Sim | RN-06 a RN-08 |
| `pages` | arquivo | Sim | RN-06 a RN-08 |
| `detail` | arquivo | Não | RN-06 a RN-08 |

Exemplo de envio no frontend:

```ts
const form = new FormData()
form.append('title', 'Macunaíma')
form.append('author', 'Mário de Andrade')
form.append('condition', 'GOOD')
form.append('shareTypes', 'LOAN')
form.append('shareTypes', 'TRADE')
form.append('loanDays', '21')
form.append('cover', coverBlob, 'cover.jpg')
form.append('pages', pagesBlob, 'pages.jpg')
```

Resposta `201`:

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
    },
    {
      "id": "0193c1a2-7c02-7e33-9c21-2b3c4d5e6f70",
      "role": "PAGES",
      "width": 1600,
      "height": 1200,
      "url": "/api/books/0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90/photos/0193c1a2-7c02-7e33-9c21-2b3c4d5e6f70"
    }
  ],
  "createdAt": "2026-12-14T15:30:00.000Z"
}
```

`shareTypes` vem sempre na ordem `LOAN`, `TRADE`, `DONATION`. Sem `LOAN`,
`loanDays` vem `null`.

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sem sessão válida (RN-19) |
| 403 | `CSRF_CHECK_FAILED` | Sem `X-BookMatch-Client: web` ou `Origin` fora da lista (RN-19) |
| 413 | `PHOTO_TOO_LARGE` | Um arquivo com mais de 10 MB (RN-07) |
| 422 | `VALIDATION_ERROR` | Campo de texto ausente ou fora das regras, `loanDays` presente sem `LOAN`, falta `cover` ou `pages`, mais de um arquivo num campo, arquivo em campo desconhecido ou limites da RN-20 (RN-01 a RN-06, RN-20) |
| 422 | `INVALID_PHOTO` | Arquivo que não é JPEG, PNG ou WebP, corrompido ou com mais de 40 megapixels (RN-08) |
| 500 | `INTERNAL_ERROR` | Falha no Garage ou no banco, depois de apagar as fotos já gravadas (RN-12) |

### `GET /api/me/books`

Exige o cookie de sessão. Resposta `200` com a lista de livros do usuário, no
mesmo formato da resposta da criação, do mais novo para o mais antigo
(RN-14, RN-15). Sem livros, responde `[]`.

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sem sessão válida (RN-19) |

### `GET /api/books/:bookId/photos/:photoId`

Exige o cookie de sessão. Resposta `200` com o arquivo, `Content-Type:
image/webp` e `Cache-Control: private, max-age=31536000, immutable` (RN-16).
O frontend usa o endereço direto no `<img>`: frontend e API são o mesmo site
(`galpao.tech`), e o navegador envia o cookie `SameSite=Lax` da API.

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sem sessão válida (RN-17, RN-19) |
| 404 | `BOOK_PHOTO_NOT_FOUND` | Id fora do formato, foto inexistente, de outro livro, de livro removido ou sem arquivo no Garage (RN-18) |

### Documentação a atualizar

- `frontend/docs/contrato-api.md`: seção nova "Livros (`books`)", com as três
  rotas, e a exceção do `multipart/form-data` em "Formato das respostas". O
  item "Aceitar `FormData`" da lista de pendências do cliente HTTP é marcado
  como feito.
- Swagger: as três rotas, com a tag `books`, e o corpo `multipart/form-data`
  da criação.
- `docs/modelos-tabelas.md`: as tabelas `books`, `book_share_types` e
  `book_photos`, no diagrama, no schema e na seção de tabelas.
- `docs/specs/armazenamento-arquivos/spec.md`: tirar "Fotos de livros" e o
  tratamento de imagens da tabela de fora de escopo, apontando para esta spec.
- `backend/docs/adr/010-dominio-books.md`: novo ADR com a criação do domínio
  `books`, o uso do `SessionGuard` exportado por `auth` e do
  `ObjectStorageService`, e a nova dependência `sharp`.
- `backend/docs/adr/README.md`: o ADR novo no índice.

## Critérios de aceite

| ID | Dado | Quando | Então | Regra |
|---|---|---|---|---|
| CA-01 | Uma sessão válida, dados válidos com `LOAN` e `TRADE`, `loanDays` 21, capa e páginas em JPEG | Chama `POST /api/books` | `201` com o livro, `status` `AVAILABLE`, as duas fotos com `role` e `url`, e o livro, as formas e as fotos gravados no banco | RN-01 a RN-06, RN-11, RN-15 |
| CA-02 | O livro criado no CA-01 | Lê os objetos do Garage | Há dois arquivos em `books/<bookId>/photos/<photoId>.webp`, um para cada foto do banco, e o banco não tem coluna com a chave | RN-10 |
| CA-03 | Capa, páginas e detalhe | Chama `POST /api/books` | `201` com três fotos, na ordem `COVER`, `PAGES`, `DETAIL` | RN-06, RN-15 |
| CA-04 | Título ou autor com espaços nas pontas | Cria o livro | São gravados sem os espaços | RN-01 |
| CA-05 | Título vazio, só com espaços ou com 201 caracteres; autor com 151 | Chama `POST /api/books` | `422` `VALIDATION_ERROR`, nada no banco nem no Garage | RN-01, RN-11 |
| CA-06 | `condition` `NEW` | Chama `POST /api/books` | `422` `VALIDATION_ERROR` | RN-02 |
| CA-07 | Nenhum `shareTypes`, `shareTypes` `RENT` ou `LOAN` repetido | Chama `POST /api/books` | `422` `VALIDATION_ERROR` | RN-03 |
| CA-08 | `LOAN` sem `loanDays`, `loanDays` `20`, ou `TRADE` com `loanDays` `21` | Chama `POST /api/books` | `422` `VALIDATION_ERROR` | RN-04 |
| CA-09 | Só `TRADE` e `DONATION`, sem `loanDays` | Cria o livro | `201` com `loanDays` `null` | RN-04 |
| CA-10 | Sem `cover`, ou sem `pages` | Chama `POST /api/books` | `422` `VALIDATION_ERROR`, nada gravado | RN-06, RN-11 |
| CA-11 | Dois arquivos em `cover`, ou um arquivo no campo `extra` | Chama `POST /api/books` | `422` `VALIDATION_ERROR`, nada gravado | RN-06 |
| CA-12 | Um arquivo com 10 MB + 1 byte | Chama `POST /api/books` | `413` `PHOTO_TOO_LARGE`, nada gravado | RN-07 |
| CA-13 | Um PDF enviado como `cover.jpg` com `Content-Type: image/jpeg` | Chama `POST /api/books` | `422` `INVALID_PHOTO`, nada gravado | RN-08 |
| CA-14 | Um JPEG truncado, ou uma imagem de 8000 × 6000 px | Chama `POST /api/books` | `422` `INVALID_PHOTO`, nada gravado | RN-08 |
| CA-15 | Uma capa PNG e páginas WebP | Cria o livro | `201`, e as duas fotos são gravadas em WebP | RN-08, RN-09 |
| CA-16 | Um JPEG 4000 × 3000 com orientação EXIF de 90° e coordenadas GPS | Cria o livro e lê a foto | A foto lida é WebP de 1200 × 1600, sem nenhum metadado EXIF, GPS ou XMP | RN-09 |
| CA-17 | Um JPEG de 800 × 600 | Cria o livro | A foto gravada tem 800 × 600 | RN-09 |
| CA-18 | O Garage falha ao gravar a segunda foto | Chama `POST /api/books` | `500` `INTERNAL_ERROR`, a primeira foto é apagada do Garage e nada é gravado no banco | RN-11, RN-12 |
| CA-19 | A transação do banco falha | Chama `POST /api/books` | `500` `INTERNAL_ERROR` e as fotos gravadas são apagadas do Garage | RN-12 |
| CA-20 | A transação falha e apagar uma foto também falha | Chama `POST /api/books` | O log registra `book_photo_cleanup_failed` com o `bookId` e a chave | RN-12 |
| CA-21 | Uma criação com sucesso | Lê o log | Há `book_created` com `bookId`, `ownerId` e a quantidade de fotos, sem título nem autor | RN-13 |
| CA-22 | Sem cookie de sessão | Chama qualquer uma das três rotas | `401` `UNAUTHENTICATED` | RN-17, RN-19 |
| CA-23 | Sessão válida, sem `X-BookMatch-Client` | Chama `POST /api/books` | `403` `CSRF_CHECK_FAILED`, nada gravado | RN-19 |
| CA-24 | Quatro arquivos, ou um campo de texto com 2 KB | Chama `POST /api/books` | `422` `VALIDATION_ERROR`, sem tratar nenhuma foto | RN-20 |
| CA-25 | Um usuário com três livros criados em momentos diferentes e outro usuário com um livro | O primeiro chama `GET /api/me/books` | `200` com os três livros dele, do mais novo para o mais antigo | RN-14 |
| CA-26 | Um usuário com um livro com `deleted_at` preenchido | Chama `GET /api/me/books` | O livro removido não aparece | RN-14, RN-21 |
| CA-27 | Uma foto gravada | Um usuário com sessão, dono ou não do livro, chama a rota de foto | `200` com o WebP, `Content-Type: image/webp` e `Cache-Control: private, max-age=31536000, immutable` | RN-16, RN-17 |
| CA-28 | Uma foto do livro A pedida com o id do livro B, um id inexistente ou `abc` | Chama a rota de foto | `404` `BOOK_PHOTO_NOT_FOUND` | RN-18 |
| CA-29 | Uma foto de livro removido, ou cujo arquivo não está no Garage | Chama a rota de foto | `404` `BOOK_PHOTO_NOT_FOUND` | RN-18, RN-21 |
| CA-30 | A tela de fotos aberta, sem fotos | A pessoa olha a tela | O espaço Capa está destacado e a instrução é "Enquadre a capa inteira, com boa luz" | RN-22 |
| CA-31 | Capa preenchida | A pessoa tira outra foto | A foto vai para Páginas e a instrução muda para "Agora uma página aberta, para mostrar o estado" | RN-22, RN-23 |
| CA-32 | Capa e páginas preenchidas | A pessoa toca no espaço Capa e tira uma foto | A nova foto substitui a capa, e Páginas continua igual | RN-23 |
| CA-33 | Só a capa preenchida | A pessoa olha "Continuar" | O botão está desabilitado | RN-23 |
| CA-34 | A tela de fotos | A pessoa toca na galeria | O seletor aceita uma foto só, que vai para o espaço da vez | RN-24 |
| CA-35 | Uma foto de 4032 × 3024 | A pessoa a tira | A foto guardada é JPEG de 2048 × 1536 | RN-25 |
| CA-36 | Um arquivo que o navegador não lê | A pessoa o escolhe na galeria | O espaço continua vazio e aparece "Não foi possível ler esta foto. Tente outra." | RN-26 |
| CA-37 | Detalhes com `TRADE` e sem `LOAN` | A pessoa publica | O corpo enviado tem `cover`, `pages`, os campos de texto e não tem `loanDays` | RN-04, RN-27 |
| CA-38 | A API responde `413` `PHOTO_TOO_LARGE` | A pessoa publica | Ela continua na revisão, com fotos e dados preservados, e vê a `message` da API | RN-28 |
| CA-39 | Uma estante com dois livros | A pessoa publica um terceiro | A comemoração diz que a estante tem 3 livros, e a aba Ofereço mostra o novo no topo, também depois de recarregar a página | RN-28, RN-30 |
| CA-40 | O formulário de detalhes e a revisão | A pessoa os percorre | Não há "Onde você pode entregar" nem "Quem vê" | RN-29 |
| CA-41 | Um livro `PAUSED` gravado no banco | A pessoa abre a aba Ofereço | O card mostra a capa e o selo "Pausado" | RN-30 |

## Modelo de dados

**Estado atual:** existem as tabelas de usuários e de autenticação. Os
detalhes estão em `docs/modelos-tabelas.md`. Não há tabela de livros, e o
Garage não guarda nenhum arquivo.

**O que esta spec cria:**

```prisma
enum BookCondition {
  LIKE_NEW
  GOOD
  WORN
  ANNOTATED
}

enum BookStatus {
  AVAILABLE
  PAUSED
}

enum ShareType {
  LOAN
  TRADE
  DONATION
}

enum BookPhotoRole {
  COVER
  PAGES
  DETAIL
}

model Book {
  id        String        @id @db.Char(36)
  ownerId   String        @map("owner_id") @db.Char(36)
  title     String        @db.VarChar(200)
  author    String        @db.VarChar(150)
  condition BookCondition
  loanDays  Int?          @map("loan_days") @db.UnsignedTinyInt
  status    BookStatus
  createdAt DateTime      @map("created_at") @db.DateTime(3)
  updatedAt DateTime      @updatedAt @map("updated_at") @db.DateTime(3)
  deletedAt DateTime?     @map("deleted_at") @db.DateTime(3)

  owner      User            @relation(fields: [ownerId], references: [id])
  shareTypes BookShareType[]
  photos     BookPhoto[]

  @@index([ownerId, createdAt])
  @@map("books")
}

model BookShareType {
  bookId    String    @map("book_id") @db.Char(36)
  shareType ShareType @map("share_type")

  book Book @relation(fields: [bookId], references: [id], onDelete: Cascade)

  @@id([bookId, shareType])
  @@map("book_share_types")
}

model BookPhoto {
  id        String        @id @db.Char(36)
  bookId    String        @map("book_id") @db.Char(36)
  role      BookPhotoRole
  width     Int           @db.UnsignedSmallInt
  height    Int           @db.UnsignedSmallInt
  sizeBytes Int           @map("size_bytes") @db.UnsignedInt
  createdAt DateTime      @map("created_at") @db.DateTime(3)

  book Book @relation(fields: [bookId], references: [id], onDelete: Cascade)

  @@unique([bookId, role])
  @@map("book_photos")
}

model User {
  // ...demais campos sem mudança.
  books Book[]
}
```

| Tabela | Coluna | Regra |
|---|---|---|
| `books` | `owner_id` | Usuário da sessão na criação (RN-05) |
| `books` | `title`, `author` | Sem espaços nas pontas (RN-01) |
| `books` | `condition` | RN-02 |
| `books` | `loan_days` | 15, 21 ou 30 com `LOAN`; nulo sem `LOAN` (RN-04) |
| `books` | `status` | `AVAILABLE` na criação (RN-05) |
| `books` | `deleted_at` | Nulo enquanto o livro existe (RN-21) |
| `book_share_types` | `share_type` | Uma linha por forma escolhida, de 1 a 3 por livro (RN-03) |
| `book_photos` | `id` | O `photoId` da chave no Garage (RN-10) |
| `book_photos` | `role` | Campo em que a foto chegou: `cover`, `pages` ou `detail` (RN-06) |
| `book_photos` | `width`, `height`, `size_bytes` | Medidas do WebP gravado, depois do tratamento (RN-09) |

Exemplo do livro do contrato (ids abreviados):

| Tabela | Linhas |
|---|---|
| `books` | `b-7b4e`, dono `u-1234`, Macunaíma, Mário de Andrade, `GOOD`, 21, `AVAILABLE`, `deleted_at` nulo |
| `book_share_types` | (`b-7b4e`, `LOAN`) e (`b-7b4e`, `TRADE`) |
| `book_photos` | (`p-7c01`, `b-7b4e`, `COVER`, 1200, 1600, 184320) e (`p-7c02`, `b-7b4e`, `PAGES`, 1600, 1200, 201728) |

- Um usuário tem **zero ou mais** livros. Um livro tem **de 1 a 3** formas de
  compartilhamento e **de 2 a 3** fotos, no máximo uma por papel. Os mínimos
  são garantidos pelo caso de uso, porque o banco não os expressa.
- A relação com `users` impede apagar um usuário que tem livros.
  `book_share_types` e `book_photos` são apagadas em cascata com o livro, o
  que só acontece num apagamento físico. A remoção normal é lógica (RN-21).
- `BookStatus` nasce só com `AVAILABLE` e `PAUSED`. Os outros status do
  frontend (combinado, emprestado) entram com as specs de match e empréstimo.
- `book_photos` não tem `content_type`: toda foto é WebP (RN-09).

**Migration:** `npx prisma migrate dev --name create_books`, gerada a partir do
schema, sem `db push`.

**Organização do código:**

- Backend:
  - Domínio novo `src/books`, com os casos de uso `create-book`,
    `list-my-books` e `get-book-photo`. O ADR-010 registra a criação.
  - O tratamento das fotos fica atrás de um gateway em `application`. A
    implementação com `sharp` fica em `infra`, para os casos de uso serem
    testados sem processar imagens.
  - A gravação no Garage usa o `ObjectStorageService` e o `storageKeys`, por
    um adaptador em `infra`.
  - A leitura do `multipart/form-data` usa o `FileFieldsInterceptor` do
    `@nestjs/platform-node`, que já traz o Multer. Os arquivos ficam em
    memória, com os limites da RN-07 e da RN-20 configurados no interceptor.
  - O `auth` passa a exportar o `SessionGuard`, que as rotas de `books` usam.
  - Nova dependência: `sharp`, já prevista na spec de armazenamento para a
    primeira funcionalidade que recebesse imagens.
- Frontend:
  - As chamadas e os tipos da API ficam em `features/bookshelf/api`, e os
    dados de exemplo de Ofereço, de locais e de público saem (RN-29, RN-30).
  - A redução da foto (RN-25) fica em `features/bookshelf/lib`, usando
    `createImageBitmap` e `canvas`, sem dependência nova.
  - O `apiClient` passa a aceitar `FormData` (RN-27).
