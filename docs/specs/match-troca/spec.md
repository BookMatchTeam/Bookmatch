# Spec: Match de troca de livros

## Motivação

A home já cria pedidos de empréstimo, mas curtir um livro só de troca não faz
nada além de passar para o próximo card (emprestimo-livro RN-02). A aba Trocas
de Matches não existe, e o modal "Deu match!" da home depende de um dado que a
API não envia (`mutualLike`). Sem isso, duas pessoas que querem trocar livros
não têm como se encontrar.

As referências visuais deste fluxo estão em `referencias/`, nesta pasta:

| Tela | Arquivo | Quem vê |
|---|---|---|
| 1 | `1-clara-arrasta-para-a-direita` | Quem curte: curte um livro de troca na home |
| 2 | `2-bia-ve-quem-curtiu` | Dona do livro: aba Trocas em Matches |
| 3 | `3-bia-arrasta-na-estante-da-clara` | Dona do livro: estante de troca de quem curtiu |
| 4 | `4-deu-match` | Dona do livro: as duas curtiram, deu match |
| 5 | `5-conversa-da-troca` | Quem curtiu: conversa aberta pelo match |

Esta spec cobre:

- a curtida de troca, criada ao curtir um livro que aceita troca, na home ou
  na estante de quem curtiu;
- o match, quando duas pessoas curtiram um livro de troca uma da outra, e a
  conversa aberta por ele;
- a aba Trocas em Matches e a estante de troca de quem curtiu;
- exemplos mocados na home e na aba Trocas, para demonstração, que dão match
  e abrem uma conversa de exemplo.

**Resultado esperado:** Clara curte na home o "Dom Casmurro" de troca da Bia.
Bia vê Clara na aba Trocas, abre a estante de troca da Clara, curte o
"Memórias póstumas" e vê a animação "Deu match!". As duas passam a ter em
Mensagens uma conversa real da troca, com os dois livros fixados no topo.

## Fora de escopo

| Item | Motivo |
|---|---|
| Concluir a troca (entrega, livro trocado, histórico) | Terá spec própria. Os livros continuam `AVAILABLE` depois do match (RN-12) |
| Curtidas enviadas de troca na aba Enviados | A aba Enviados continua só com pedidos de empréstimo |
| Desfazer uma curtida ou um match | As telas não têm essa ação |
| Curtidas em livros só de doação | Continuam só na memória da tela (emprestimo-livro RN-02) |
| Distância em km, "Perto de mim" e "Seguindo" | Esses dados não existem. O card mostra a cidade, como hoje |
| Notificação push ou por e-mail do match | O aviso é a conversa nova em Mensagens |
| Botão "Ver" do card da conversa e mais opções (⋮) | Continuam sem ação, como hoje |

## Regras de negócio

**Curtida de troca**
- **RN-01**: Curtir um livro cujas formas de compartilhamento incluem `TRADE`
  cria uma curtida de troca desse livro, feita pelo usuário da sessão. Se o
  livro também tem `LOAN`, o pedido de empréstimo continua sendo criado
  (emprestimo-livro RN-01): as duas chamadas são feitas.
- **RN-02**: Só se curte um livro com `status` `AVAILABLE` e `deleted_at`
  vazio. Um livro inexistente, pausado, removido ou emprestado é recusado com
  `404` `BOOK_NOT_AVAILABLE`.
- **RN-03**: Ninguém curte o próprio livro: `422` `CANNOT_LIKE_OWN_BOOK`.
- **RN-04**: Um livro sem `TRADE` não recebe curtida de troca: `422`
  `BOOK_NOT_FOR_TRADE`.
- **RN-05**: Cada pessoa curte um livro no máximo uma vez, qualquer que seja o
  status da curtida. A segunda é recusada com `409` `TRADE_ALREADY_LIKED`.
- **RN-06**: A curtida nasce `PENDING`. Ela passa a `MATCHED` quando entra em
  um match (RN-08) e a `DISMISSED` quando o dono do livro a dispensa (RN-17).
- **RN-07**: O feed deixa de trazer os livros que o usuário já curtiu para
  troca, em qualquer status. As demais regras do feed não mudam.

**Match**
- **RN-08**: Há match quando a pessoa A curte um livro de troca da pessoa B e
  B tem uma curtida `PENDING` em um livro de A que está `AVAILABLE`, não
  removido e com `TRADE`. Nesse momento, na mesma transação:
  - a curtida nova nasce `MATCHED`, e a curtida de B passa a `MATCHED`;
  - é criado o match, que liga as duas curtidas;
  - é criada a conversa entre A e B, com a mensagem automática de match
    (RN-14).
- **RN-09**: Quando a curtida é feita na estante de troca de quem curtiu
  (tela 3), ela responde à curtida que abriu a estante (`replyToLikeId`), e o
  match usa essa curtida. Se ela não é mais `PENDING`, não é de quem tem o
  livro curtido ou o livro dela deixou de cumprir a RN-08, a API responde
  `404` `TRADE_LIKE_NOT_FOUND` e nada é gravado.
- **RN-10**: Sem `replyToLikeId` (curtida na home), o match usa a curtida
  `PENDING` mais recente de B em um livro de A que cumpra a RN-08. Sem
  nenhuma, a curtida fica `PENDING`, sem match.
- **RN-11**: Duas curtidas simultâneas entre as mesmas duas pessoas são
  serializadas: a segunda vê a primeira e dá match.
- **RN-12**: O match não muda o status dos livros. Eles continuam no feed e nas
  estantes de troca, até a spec de conclusão da troca.

**Home**
- **RN-13**: Curtir na home um livro com `TRADE` tira o card do baralho na hora
  e envia a curtida. Depois da resposta:
  - com match, abre o modal "Deu match!" (RN-15);
  - sem match, mostra o aviso "Curtida enviada" e "<Primeiro nome do dono> vai
    ver sua estante. Se curtir um livro seu, dá match e a conversa abre." Se o
    livro também tem `LOAN`, vale o aviso do pedido de empréstimo
    (emprestimo-livro RN-11);
  - com falha, mostra "Não foi possível enviar a curtida", com a `message` da
    API (ou "Tente de novo em instantes."). Para `409` `TRADE_ALREADY_LIKED`,
    o aviso é "Você já curtiu este livro".

  O aviso some sozinho em 5 segundos. Esta regra substitui a
  emprestimo-livro RN-13 para os livros com `TRADE`.

**Modal "Deu match!"**
- **RN-14**: A mensagem automática de match (`TRADE_MATCHED`) não tem
  remetente e é a primeira da conversa. O frontend a mostra como o cartão
  verde da tela 5: título "Deu match!" e o texto "Você e <primeiro nome>
  querem trocar **<seu livro>** por **<livro da outra pessoa>**. Combinem por
  aqui onde e quando fazer a troca.", com o rodapé "Mensagem automática da
  BookMatch · <hora>".
- **RN-15**: O modal "Deu match!" (tela 4) ocupa a tela, entra com animação
  (as capas dos dois livros se aproximam e o selo de troca aparece) e mostra:
  "Troca", "Deu match!", a capa do seu livro com "Seu", a capa do outro com
  "Da <primeiro nome>"/"De <primeiro nome>", o texto "Você e <primeiro nome>
  querem trocar **<seu livro>** por **<livro da outra pessoa>**. Uma conversa
  já foi aberta para vocês combinarem." e os botões "Abrir conversa" e
  "Continuar vendo". Com `prefers-reduced-motion`, a animação não toca.
- **RN-16**: "Abrir conversa" vai para a conversa do match. "Continuar vendo"
  fecha o modal: na home, o baralho continua; na estante de troca, volta para
  a aba Trocas.

**Aba Trocas**
- **RN-17**: Matches passa a ter três abas: "Pedidos" (padrão), "Trocas" e
  "Enviados", com `?aba=trocas` na URL. A aba Trocas lista as curtidas
  `PENDING` recebidas nos livros do usuário que estão `AVAILABLE`, não
  removidos e com `TRADE`, da mais recente para a mais antiga. Cada cartão
  (tela 2) mostra o avatar de quem curtiu, a capa do livro curtido, "<Nome>
  curtiu seu <título>", o tempo da curtida (mesmo formato da
  emprestimo-livro RN-16), "N livros para troca" e os botões "Ver estante de
  <primeiro nome>" e dispensar (X). Dispensar passa a curtida a `DISMISSED`,
  e ela sai da lista. Só o dono do livro dispensa: para outra pessoa, ou para
  uma curtida que não é `PENDING`, a API responde `404`
  `TRADE_LIKE_NOT_FOUND`.
- **RN-18**: "N livros para troca" conta os livros de quem curtiu que estão
  `AVAILABLE`, não removidos, com `TRADE` e que o usuário ainda não curtiu. A
  aba Trocas mostra no badge o número de cartões, exemplos incluídos. O item
  Matches da navegação soma ao badge de pedidos o número de curtidas reais
  da aba. Sem cartões, a aba mostra "Nenhuma troca por enquanto" e "Quando
  alguém curtir um livro seu de troca, a pessoa aparece aqui."

**Estante de troca**
- **RN-19**: "Ver estante" abre a tela 3, com "Estante de <primeiro nome>",
  "Para troca · N de M livros", o aviso "<Primeiro nome> curtiu seu
  **<título>**. Arraste para a direita o livro que você quer em troca." e o
  baralho dos livros da RN-18, do mais novo para o mais antigo. Arrastar para
  a direita curte (RN-09); para a esquerda, pula. Depois do último card, a
  tela mostra "Você viu todos os livros de <primeiro nome>" e o botão "Voltar
  para Trocas".
- **RN-20**: Só o dono do livro curtido abre a estante, e só para uma curtida
  `PENDING`. Para outra pessoa, ou para uma curtida que não existe, a API
  responde `404` `TRADE_LIKE_NOT_FOUND`, e a tela mostra "Esta curtida não
  está mais disponível" com o botão "Voltar para Trocas".

**Conversa da troca**
- **RN-21**: Cada match tem exatamente uma conversa, com os dois participantes.
  Na criação, o `last_read_at` de quem completou o match é o momento do match,
  e o da outra pessoa fica vazio: a mensagem automática conta como não lida
  só para ela. As demais regras de conversa não mudam (emprestimo-livro RN-28
  e RN-30 a RN-35).
- **RN-22**: Uma conversa real de troca mostra:
  - no cabeçalho, o nome da outra pessoa e "Troca · <livro da outra pessoa>";
  - no topo, o card com as duas capas, o selo "Troca", o status "Deu match",
    o título do livro da outra pessoa e "pelo seu <seu livro>";
  - na lista, a prévia "Deu match! Diga oi para combinar." enquanto a única
    mensagem for a automática;
  - enquanto não houver mensagem de texto, os atalhos "Sugerir um local",
    "Sugerir um horário" e "Oi, <primeiro nome>!", que preenchem o campo de
    mensagem com "Podemos fazer a troca em ", "Que tal trocarmos " e "Oi,
    <primeiro nome>!".

**Exemplos mocados**
- **RN-23**: Para demonstração, a home intercala no feed real três livros de
  troca de exemplo (Marina Costa, João Pereira e Paula Reis), nas posições 1,
  4 e 7 do baralho (ou no fim, se o feed for menor). Os três já "curtiram" o
  seu "Dom Casmurro" de exemplo: curtir qualquer um abre o modal "Deu match!"
  sem chamar a API, e "Abrir conversa" cria uma conversa de exemplo com a
  mensagem automática de match (RN-14). Um exemplo curtido não volta ao feed
  até recarregar a página.
- **RN-24**: A aba Trocas mostra, antes das curtidas reais, dois exemplos:
  Clara Lima (3 livros) e Rafael Souza (2 livros), que curtiram o seu "Dom
  Casmurro" de exemplo. A estante deles usa livros de exemplo, e curtir
  qualquer livro dá match, como na RN-23. Dispensar ou dar match em um
  exemplo o tira da aba até recarregar a página. Os exemplos contam só no
  badge da aba, não no da navegação (RN-18).
- **RN-25**: Exemplos nunca chamam a API: a curtida, o match, a conversa e as
  mensagens ficam só na memória da tela, como as conversas de exemplo
  (emprestimo-livro RN-33).

## Fluxos

Nos fluxos, Bia Martins publicou "Dom Casmurro" de troca, e Clara Lima, da
mesma cidade, publicou "Memórias póstumas de Brás Cubas" de troca.

### Fluxo principal: curtir, curtir de volta e conversar

1. Clara curte na home o "Dom Casmurro" da Bia. O frontend chama
   `POST /api/trade-likes` (RN-01, RN-13).
2. A API confere o livro (RN-02 a RN-05). Bia não curtiu nada de Clara: a
   curtida fica `PENDING` (RN-06, RN-10), e a home mostra "Curtida enviada"
   (RN-13).
3. Bia abre Matches > Trocas e vê "Clara Lima curtiu seu Dom Casmurro", com "1
   livro para troca" (RN-17, RN-18).
4. Bia toca em "Ver estante de Clara" e vê o "Memórias póstumas" (RN-19).
5. Bia arrasta o card para a direita. O frontend chama `POST /api/trade-likes`
   com `replyToLikeId` (RN-09).
6. A API cria as duas curtidas `MATCHED`, o match e a conversa (RN-08, RN-21),
   e responde com o match.
7. Bia vê o modal "Deu match!" (RN-15) e toca em "Abrir conversa" (RN-16).
8. Clara abre Mensagens e vê a conversa com Bia, com a prévia "Deu match! Diga
   oi para combinar." e uma não lida (RN-21, RN-22).
9. Clara abre a conversa (tela 5), toca em "Oi, Bia!" e envia (RN-22).

2a. Bia já tinha uma curtida `PENDING` em um livro de troca de Clara: dá match
na hora, e a home de Clara abre o modal "Deu match!" (RN-08, RN-10, RN-13).

5a. Bia pula o card: o baralho passa para o próximo livro. Sem mais livros,
a tela mostra "Você viu todos os livros de Clara" (RN-19).

5b. A curtida de Clara já não está pendente: `404` `TRADE_LIKE_NOT_FOUND`, e a
tela mostra o aviso de falha (RN-09).

3a. Bia dispensa o cartão de Clara: a curtida passa a `DISMISSED` e sai da
lista (RN-17).

### Fluxo B: demonstração com exemplos

1. Uma pessoa abre a home. O primeiro card é "A hora da estrela", de troca, de
   Marina Costa (RN-23).
2. Ela curte. O modal "Deu match!" abre sem chamar a API (RN-23, RN-25).
3. "Abrir conversa" cria a conversa de exemplo com Marina e vai para ela
   (RN-16, RN-23).
4. Em Matches > Trocas, ela abre a estante de Clara Lima, curte um livro, vê o
   modal e abre a conversa de exemplo com Clara (RN-24).

## Contrato HTTP

As rotas ficam no domínio novo `trades` e exigem o cookie de sessão. As rotas
`POST` exigem também `X-BookMatch-Client: web` e o `Origin` permitido, e
respondem `403` `CSRF_CHECK_FAILED` sem eles. Toda rota responde `401`
`UNAUTHENTICATED` sem sessão válida, e as tabelas abaixo não repetem esses
erros. Os endereços de foto seguem a emprestimo-livro.

### `POST /api/trade-likes`

```json
{
  "bookId": "0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90",
  "replyToLikeId": "0193d0f1-2a3b-7c4d-8e5f-6a7b8c9d0e1f"
}
```

`replyToLikeId` é opcional. Resposta `201`:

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

`match` é `null` quando não deu match.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `bookId` ausente ou não UUID; `replyToLikeId` não UUID (DTO) |
| 404 | `BOOK_NOT_AVAILABLE` | RN-02 |
| 422 | `CANNOT_LIKE_OWN_BOOK` | RN-03 |
| 422 | `BOOK_NOT_FOR_TRADE` | RN-04 |
| 409 | `TRADE_ALREADY_LIKED` | RN-05 |
| 404 | `TRADE_LIKE_NOT_FOUND` | RN-09 |

### `GET /api/me/trade-likes/received`

Resposta `200`:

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

### `GET /api/me/trade-likes/:likeId/shelf`

Resposta `200`: `like` no formato de um item da rota anterior e `items` com
os livros da RN-18, no formato dos itens de `GET /api/books/feed`.

```json
{ "like": { "id": "…" }, "items": [{ "id": "…", "title": "…" }] }
```

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `likeId` não é UUID |
| 404 | `TRADE_LIKE_NOT_FOUND` | RN-20 |

### `POST /api/trade-likes/:likeId/dismiss`

Resposta `204`, sem corpo.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `likeId` não é UUID |
| 404 | `TRADE_LIKE_NOT_FOUND` | RN-17 |

### Rotas de conversa

`GET /api/conversations` e `GET /api/conversations/:id` passam a devolver
`type: "TRADE"` para as conversas de match. Na conversa, `trade` traz
`{ "myBook": …, "partnerBook": … }` e `loan` e `myRole` são `null`; nas de
empréstimo, `trade` é `null`. Na lista, `book` é o livro da outra pessoa. As
mensagens podem ter `kind: "TRADE_MATCHED"`, sem texto nem remetente.

### Documentação a atualizar

- `frontend/docs/contrato-api.md`: rotas de troca e mudanças nas conversas.
- Swagger: as novas rotas e os novos campos das conversas.

## Critérios de aceite

| ID | Dado | Quando | Então | Regra |
|---|---|---|---|---|
| CA-01 | Livro de troca de outra pessoa | Clara curte | Curtida `PENDING`, resposta `201` com `match: null` | RN-01, RN-06 |
| CA-02 | Livro pausado, removido ou inexistente | Clara curte | `404` `BOOK_NOT_AVAILABLE` | RN-02 |
| CA-03 | Livro da própria Clara | Clara curte | `422` `CANNOT_LIKE_OWN_BOOK` | RN-03 |
| CA-04 | Livro sem `TRADE` | Clara curte | `422` `BOOK_NOT_FOR_TRADE` | RN-04 |
| CA-05 | Curtida já feita, inclusive simultânea | Clara curte de novo | `409` `TRADE_ALREADY_LIKED` | RN-05 |
| CA-06 | Clara curtiu o livro | Clara abre o feed | O livro não aparece | RN-07 |
| CA-07 | Bia tem curtida pendente em livro de Clara | Clara curte um livro de Bia | Duas curtidas `MATCHED`, match e conversa com a mensagem `TRADE_MATCHED` | RN-08, RN-10 |
| CA-08 | `replyToLikeId` de curtida dispensada ou de outra pessoa | Bia curte | `404` `TRADE_LIKE_NOT_FOUND`, nada gravado | RN-09 |
| CA-09 | Clara e Bia curtem uma à outra ao mesmo tempo | As duas requisições chegam | Exatamente um match | RN-11 |
| CA-10 | Match criado | Feed é consultado | Os livros continuam `AVAILABLE` | RN-12 |
| CA-11 | Curtida sem match na home | A resposta chega | Aviso "Curtida enviada" por 5 segundos | RN-13 |
| CA-12 | Curtida com match na home | A resposta chega | Modal "Deu match!" com as duas capas | RN-13, RN-15 |
| CA-13 | Modal aberto | Toca em "Abrir conversa" | Vai para a conversa do match | RN-16 |
| CA-14 | Bia tem curtidas pendentes | Abre a aba Trocas | Cartões com nome, livro, tempo e contagem | RN-17, RN-18 |
| CA-15 | Cartão de Clara | Bia dispensa | A curtida passa a `DISMISSED` e sai da lista | RN-17 |
| CA-16 | Curtida de outra pessoa | Bia abre a estante ou dispensa | `404` `TRADE_LIKE_NOT_FOUND` | RN-17, RN-20 |
| CA-17 | Estante de Clara aberta | Bia curte um livro | Match com a curtida que abriu a estante | RN-09, RN-19 |
| CA-18 | Match criado por Bia | As duas abrem Mensagens | Uma não lida só para Clara; cabeçalho, card e cartão da troca | RN-14, RN-21, RN-22 |
| CA-19 | Conversa de troca sem texto | Toca em "Oi, Clara!" | O campo é preenchido | RN-22 |
| CA-20 | Feed com exemplos | Curte um exemplo | Modal sem chamar a API; "Abrir conversa" abre a conversa de exemplo | RN-23, RN-25 |
| CA-21 | Aba Trocas | Abre a estante de Clara Lima de exemplo e curte | Modal e conversa de exemplo | RN-24, RN-25 |

## Modelo de dados

Hoje existem `loan_requests`, `conversations` (com `loan_request_id`
obrigatório), `conversation_participants` e `messages`. Esta spec cria:

- `trade_likes`: `id`, `book_id`, `liker_id`, `status` (`PENDING`,
  `MATCHED`, `DISMISSED`), `matched_at`, `dismissed_at` e `created_at`.
  `(book_id, liker_id)` é único (RN-05).
- `trade_matches`: `id`, `first_like_id` (a curtida que já existia),
  `second_like_id` (a que completou o match) e `created_at`. Cada curtida
  entra em no máximo um match (as duas colunas são únicas).

E altera:

- `conversations.loan_request_id` passa a aceitar vazio, e entra
  `conversations.trade_match_id`, único e opcional. Cada conversa tem
  exatamente um dos dois.
- `messages.kind` ganha `TRADE_MATCHED`.

A migration é criada com
`npx prisma migrate dev --name match_troca` (não usar `db push`).
