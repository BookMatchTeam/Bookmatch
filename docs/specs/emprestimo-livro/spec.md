# Spec: Pedido e aprovação de empréstimo de livro

## Motivação

A home já mostra os livros publicados por outras pessoas da cidade, mas
curtir um card não faz nada além de passar para o próximo: a curtida fica só
na memória da tela (descoberta-por-cidade RN-16). O dono de um livro não fica
sabendo que alguém quer o livro, e as duas pessoas não têm como combinar a
entrega. A tela de Mensagens existe, mas mostra só conversas de exemplo, e a
aba Matches é uma página provisória.

As referências visuais deste fluxo estão em `referencias/`, nesta pasta:

| Tela | Arquivo | Quem vê |
|---|---|---|
| 1 | `1-clara-arrasta-para-a-direita` | Quem pede: curte o livro na home |
| 2 | `2-bia-aba-pedidos` | Dono: aba Pedidos em Matches |
| 3 | `3-bia-ve-quem-pediu` | Dono: quem pediu um livro |
| 4 | `4-bia-confirma-o-emprestimo` | Dono: confirmação do empréstimo |
| 5 | `5-conversa-emprestimo-aprovado` | Quem pede: conversa aberta pela aprovação |

Esta spec cobre:

- o pedido de empréstimo, criado ao curtir na home um livro que aceita
  empréstimo;
- as abas Pedidos (pedidos recebidos) e Enviados (pedidos feitos) em Matches;
- a tela de quem pediu, com o resumo do perfil de cada pessoa;
- a aprovação, que empresta o livro e abre uma conversa entre as duas
  pessoas, com uma mensagem automática;
- conversas e mensagens reais na API, que aparecem em Mensagens junto com as
  conversas de exemplo que já existem no frontend.

**Resultado esperado:** uma pessoa curte na home um livro de empréstimo de
outra conta da mesma cidade. O dono vê o pedido em Matches, confirma o
empréstimo, e as duas pessoas passam a ter em Mensagens uma conversa real
sobre esse livro, com o aviso "Empréstimo aprovado", e podem trocar mensagens.

## Fora de escopo

| Item | Motivo |
|---|---|
| Curtidas em livros só de troca ou doação | Terão spec própria. A curtida de um livro sem `LOAN` continua só na memória da tela (RN-02) |
| Aba Trocas em Matches e o match por curtida mútua | Dependem das curtidas de troca. A aba não aparece (RN-14) |
| Recusar ou cancelar um pedido | As telas não têm essa ação. Um pedido pendente só termina aprovado ou encerrado por outra aprovação (RN-21) |
| Entrega, contagem do prazo, devolução e fim do empréstimo | Terão spec própria. O livro emprestado fica `LENT` até lá (RN-22) |
| Avaliações, nota, livros que circularam, devoluções no prazo, distância em km, selo "Melhor nota" e ordenação "Melhor avaliação" | Esses dados não existem no banco. A tela de quem pediu mostra só o que existe (RN-16) |
| Perfil público completo de outra pessoa | "Ver perfil" abre um resumo dentro da própria tela de quem pediu (RN-17) |
| Notificações push ou por e-mail | O aviso para quem pediu é o status na aba Enviados e a conversa nova em Mensagens (RN-26) |
| Paginação de pedidos, conversas e mensagens | O volume atual é pequeno. As rotas devolvem tudo |
| Atalhos "Sugerir um local", "Sugerir um horário" e "Obrigada" da conversa | Não são necessários para combinar a entrega. O campo de mensagem basta |
| Botão "Ver" do card do livro na conversa | Continua sem ação, como hoje. Depende da tela de detalhes do empréstimo |
| Trocar as conversas de exemplo pelas reais | As conversas de exemplo continuam de propósito, junto com as reais (RN-33) |
| Mais opções (⋮) na conversa | Continua sem ação, como hoje |

## Regras de negócio

**Pedido de empréstimo**
- **RN-01**: Curtir na home um livro cujas formas de compartilhamento incluem
  `LOAN` cria um pedido de empréstimo desse livro, feito pelo usuário da
  sessão. Isso vale também para um livro com `LOAN` e outras formas.
- **RN-02**: Curtir um livro sem `LOAN` continua como hoje, só na memória da
  tela, sem chamar a API (descoberta-por-cidade RN-16).
- **RN-03**: Só se pede um livro com `status` `AVAILABLE` e `deleted_at` vazio.
  Um livro inexistente, pausado, removido ou já emprestado é recusado com
  `404` `BOOK_NOT_AVAILABLE`.
- **RN-04**: Ninguém pede o próprio livro: `422` `CANNOT_REQUEST_OWN_BOOK`.
- **RN-05**: Um livro sem `LOAN` não recebe pedido: `422` `BOOK_NOT_FOR_LOAN`.
- **RN-06**: Cada pessoa faz no máximo um pedido por livro, qualquer que seja
  o status dele. Um segundo pedido é recusado com `409`
  `LOAN_ALREADY_REQUESTED`.
- **RN-07**: O pedido nasce `PENDING` e ainda não visto pelo dono
  (`seen_at` vazio).
- **RN-08**: O pedido não exige que as duas pessoas sejam da mesma cidade. A
  mesma cidade só é exigida para o livro aparecer no feed
  (descoberta-por-cidade RN-01).

**Curtir na home**
- **RN-09**: O feed deixa de trazer os livros que o usuário da sessão já pediu,
  em qualquer status. As demais regras do feed não mudam
  (descoberta-por-cidade RN-01 a RN-08).
- **RN-10**: No card de um livro com `LOAN`, a linha de motivo passa a ser
  "Emprestado por N dias", com o `loanDays` do livro, no lugar de "Na sua
  cidade". Nos demais livros, a linha continua "Na sua cidade".
- **RN-11**: Depois de curtir um livro com `LOAN`, o card sai do baralho na
  hora, e o frontend envia o pedido. Quando o pedido é aceito, a home mostra
  o aviso da tela 1: "Pedido enviado para <primeiro nome do dono>" e
  "<Primeiro nome> vê seu perfil e escolhe para quem emprestar. A resposta
  aparece em Matches, na aba Enviados." O aviso some sozinho em 5 segundos.
- **RN-12**: Se o pedido falhar, o card não volta ao baralho. A home mostra o
  aviso "Não foi possível enviar o pedido", com a `message` da API (ou "Tente
  de novo em instantes." sem resposta). Para `409` `LOAN_ALREADY_REQUESTED`, o
  aviso é "Você já pediu este livro", com a mesma linha de apoio da RN-11.
- **RN-13**: Curtir um livro com `LOAN` nunca abre o modal de match.

**Aba Pedidos (pedidos recebidos)**
- **RN-14**: A página Matches tem duas abas: "Pedidos", a padrão, e
  "Enviados". A aba fica na URL (`?aba=pedidos` ou `?aba=enviados`). Um valor
  desconhecido vale como "Pedidos". A aba Trocas não aparece.
- **RN-15**: A aba Pedidos lista os livros do usuário da sessão que têm pedidos
  `PENDING`. Cada livro é um cartão (tela 2) com:
  - a capa, o título e a linha "Empréstimo · N dias";
  - os avatares de até 4 pessoas que pediram, das mais recentes para as mais
    antigas;
  - "1 pedido" ou "N pedidos", com o número de pedidos pendentes;
  - "1 novo" ou "N novos", com o número de pedidos pendentes ainda não vistos,
    só quando esse número é maior que zero.

  Os cartões vêm do livro com o pedido pendente mais recente para o mais
  antigo. Sem nenhum pedido pendente, a aba mostra "Nenhum pedido por
  enquanto" e "Quando alguém curtir um livro seu de empréstimo, o pedido
  aparece aqui."

**Quem pediu**
- **RN-16**: Tocar em um cartão abre a tela de quem pediu (tela 3) com:
  - o topo com a capa, o título e "Empréstimo · N dias, definido no anúncio";
  - "1 pessoa pediu" ou "N pessoas pediram";
  - um cartão por pedido `PENDING`, do mais recente para o mais antigo, com a
    foto de perfil (ou o avatar de iniciais), o nome completo, a linha "Ainda
    sem avaliações", o selo "Nova" quando a conta foi criada há menos de
    30 dias, "Pediu <tempo>" e os botões "Ver perfil" e "Emprestar".

  O tempo segue o formato: "agora" (menos de 1 minuto), "há N min" (menos de
  1 hora), "há N h" (no mesmo dia de calendário), "ontem" (no dia anterior) e "há N dias"
  (antes disso).
- **RN-17**: "Ver perfil" abre um painel com a foto (ou as iniciais), o nome,
  a cidade com a UF, "Na BookMatch desde <mês> de <ano>", o "Sobre mim" e os
  gêneros favoritos. Sem "Sobre mim" nem gêneros, cada parte some do painel.
- **RN-18**: Abrir a tela de quem pediu marca como vistos os pedidos
  `PENDING` daquele livro que a tela mostrou. Um pedido que chega depois de a
  tela carregar continua novo. Um pedido marcado como visto continua visto.
- **RN-19**: Só o dono vê os pedidos de um livro. Para outra pessoa, ou para um
  livro removido, a rota responde `404` `BOOK_NOT_FOUND`. Um livro do dono sem
  pedidos pendentes, inclusive um livro já emprestado, mostra a lista vazia,
  com "Nenhum pedido pendente" e o botão "Voltar para Pedidos".

**Aprovação**
- **RN-20**: "Emprestar" abre a confirmação (tela 4), com:
  - o título "Emprestar <título> para <primeiro nome>?";
  - "Prazo de N dias a partir da entrega, como está no seu anúncio.";
  - "Abre uma conversa com <primeiro nome> para vocês combinarem onde e
    quando.";
  - quando há outros pedidos pendentes, "A outra pessoa recebe um aviso de
    que o livro já foi emprestado." ou "As outras N pessoas recebem um aviso
    de que o livro já foi emprestado.";
  - os botões "Confirmar empréstimo" e "Voltar para a lista".
- **RN-21**: Confirmar faz tudo em uma única transação:
  - o pedido passa a `APPROVED`, com `approved_at` e com o `loan_days` do
    livro naquele momento;
  - o livro passa a `LENT`;
  - os outros pedidos `PENDING` do livro passam a `CLOSED`, com `closed_at`;
  - é criada a conversa entre o dono e quem pediu, com a mensagem automática
    de empréstimo aprovado (RN-29).
- **RN-22**: Um livro `LENT` não aparece no feed (descoberta-por-cidade RN-03)
  e não recebe pedidos (RN-03). Na Estante, ele aparece com o selo
  "Emprestado". Ele fica `LENT` até a spec de devolução.
- **RN-23**: Só o dono do livro aprova. Um pedido que não existe, ou de um
  livro de outra pessoa, responde `404` `LOAN_REQUEST_NOT_FOUND`.
- **RN-24**: Só se aprova um pedido `PENDING` (`409`
  `LOAN_REQUEST_NOT_PENDING`) de um livro `AVAILABLE` e não removido (`409`
  `BOOK_NOT_AVAILABLE`). Se duas aprovações do mesmo livro chegarem ao mesmo
  tempo, só uma é aceita, e a outra recebe um desses dois erros.
- **RN-25**: Depois de confirmar, o dono vai direto para a conversa nova. Se a
  aprovação falhar, a confirmação mostra a `message` da API e continua aberta.
  Para `409`, a lista de quem pediu é buscada de novo.

**Aba Enviados (pedidos feitos)**
- **RN-26**: A aba Enviados lista os pedidos do usuário da sessão, do mais
  recente para o mais antigo. Cada um mostra a capa, o título, o nome
  completo do dono e o status:
  - `PENDING`: "Aguardando <primeiro nome do dono>";
  - `APPROVED`: "Aprovado", com o botão "Abrir conversa";
  - `CLOSED`: "Emprestado para outra pessoa".

  Essa lista e a conversa nova em Mensagens são o aviso para quem pediu. Sem
  pedidos, a aba mostra "Você ainda não pediu nenhum livro" e "Curta um livro
  de empréstimo na home para pedir."

**Badges**
- **RN-27**: A aba Pedidos e o item Matches da navegação mostram o total de
  pedidos `PENDING` não vistos de todos os livros do usuário, quando ele é
  maior que zero. O frontend busca esse total ao abrir o app, ao voltar o foco
  para a janela e a cada 60 segundos.

**Conversa**
- **RN-28**: Cada pedido aprovado tem exatamente uma conversa, com dois
  participantes: o dono do livro e quem pediu. Só os participantes leem a
  conversa ou escrevem nela. Para qualquer outra pessoa, ou para uma conversa
  que não existe, a API responde `404` `CONVERSATION_NOT_FOUND`.
- **RN-29**: A mensagem automática de empréstimo aprovado (`LOAN_APPROVED`) não
  tem remetente e é a primeira da conversa. O frontend a mostra como o cartão
  verde da tela 5, com o título "Empréstimo aprovado" e o texto:
  - para quem pediu: "<Primeiro nome do dono> aprovou seu pedido de
    **<título>**. O prazo é de N dias a partir da entrega. Combinem por aqui
    onde e quando se encontrar.";
  - para o dono: "Você aprovou o pedido de <primeiro nome de quem pediu> para
    **<título>**. O prazo é de N dias a partir da entrega. Combinem por aqui
    onde e quando se encontrar."

  O rodapé do cartão é "Mensagem automática da BookMatch · <hora>". O prazo é
  o `loan_days` gravado no pedido aprovado (RN-21).
- **RN-30**: Uma mensagem de texto tem de 1 a 1000 caracteres Unicode, depois
  de tirar os espaços do começo e do fim. Fora disso, a API responde `422`
  `INVALID_MESSAGE_TEXT`. O texto é gravado já sem esses espaços.
- **RN-31**: As mensagens não lidas de um participante são as de texto da
  outra pessoa e as automáticas criadas depois do seu `last_read_at`. Na
  aprovação, o `last_read_at` do dono é o momento da aprovação, e o de quem
  pediu fica vazio. Assim, a mensagem automática conta como não lida só para
  quem pediu.
- **RN-32**: Abrir uma conversa real marca a conversa como lida para o usuário
  da sessão (`last_read_at` passa a ser o momento atual).

**Mensagens no frontend**
- **RN-33**: A lista de Mensagens junta as conversas reais da API com as
  conversas de exemplo que já existem no frontend, todas ordenadas pela última
  mensagem. As de exemplo continuam como hoje: ficam só na memória da tela,
  com envio e leitura simulados. As reais usam só a API. A busca e os filtros
  da lista valem para as duas.
- **RN-34**: Uma conversa real de empréstimo mostra:
  - no cabeçalho, o nome do outro participante e "Empréstimo · <título>";
  - no topo, o card do livro com o selo "Empréstimo", o status "Aprovado", o
    título e "N dias a partir da entrega";
  - na lista, a prévia "Empréstimo aprovado" enquanto a única mensagem for a
    automática.
- **RN-35**: Mensagens e conversas novas chegam em tempo real por WebSocket,
  sem busca periódica e sem a pessoa precisar recarregar o app. Uma mensagem
  enviada aparece na hora para quem enviou e, na conversa aberta e na lista,
  para a outra pessoa assim que a API a grava. A conversa criada por uma
  aprovação aparece na lista dos dois. Ao conectar, ao reconectar depois de
  uma queda e ao voltar o app para o primeiro plano ou a rede, o frontend
  busca de novo as conversas, para recuperar o que chegou nesse intervalo.
- **RN-36**: Se a lista de conversas reais falhar, a tela de Mensagens mostra
  as conversas de exemplo e o aviso "Não foi possível carregar suas conversas"
  com o botão "Tentar novamente".
- **RN-37**: Para demonstração, a aba Pedidos mostra, antes dos livros reais,
  o livro de exemplo "A hora da estrela" (21 dias), pedido por Marina Costa,
  João Pereira e Paula Reis, dos quais dois são novos. A tela de quem pediu
  funciona como a real: marca como vistos, mostra o perfil e aprova. Aprovar
  um exemplo abre uma conversa de exemplo com a mensagem automática de
  aprovação, e o livro sai da aba até recarregar a página. Os novos do
  exemplo contam só no badge da aba, não no da navegação.
- **RN-38**: Para demonstração, a aba Enviados mostra, antes dos pedidos
  reais, três exemplos, um em cada estado: "Grande sertão: veredas" aguardando
  Marina, "Ensaio sobre a cegueira" aprovado por Rafael Souza, com "Abrir
  conversa" para a conversa de exemplo que já existe em Mensagens, e "O
  cortiço" emprestado para outra pessoa.
- **RN-39**: Exemplos de Pedidos e Enviados nunca chamam a API, como as
  conversas de exemplo (RN-33). Se a lista real falhar, os exemplos continuam
  na tela com o aviso "Não foi possível carregar seus pedidos" (ou "seus
  pedidos enviados") e o botão "Tentar novamente".

## Fluxos

Nos fluxos, Bia Martins publicou "Torto arado", de empréstimo por 30 dias, e
Clara Lima mora na mesma cidade. Para testar em produção, as duas são as duas
contas do mesmo dono do projeto, com a mesma cidade.

### Fluxo principal: pedir, aprovar e conversar

1. Clara abre a home. O card de "Torto arado" mostra "Emprestado por 30 dias"
   (RN-10).
2. Clara curte o card. O card sai do baralho, e o frontend chama
   `POST /api/loan-requests` (RN-01, RN-11).
3. A API confere o livro (RN-03 a RN-06), cria o pedido `PENDING` (RN-07) e
   responde `201`.
4. A home mostra "Pedido enviado para Bia" (RN-11).
5. Bia abre o app. O item Matches da navegação mostra "1" (RN-27).
6. Bia abre Matches, na aba Pedidos, e vê o cartão de "Torto arado" com
   "1 pedido" e "1 novo" (RN-14, RN-15).
7. Bia toca no cartão. A tela de quem pediu mostra Clara (RN-16), e os pedidos
   do livro passam a vistos (RN-18). O badge some na próxima busca (RN-27).
8. Bia toca em "Ver perfil" e vê o resumo do perfil de Clara (RN-17).
9. Bia toca em "Emprestar" e vê a confirmação (RN-20).
10. Bia toca em "Confirmar empréstimo". A API aprova o pedido, empresta o
    livro, encerra os outros pedidos e cria a conversa (RN-21, RN-23, RN-24).
11. Bia vai para a conversa, com o cartão "Você aprovou o pedido de Clara…"
    (RN-25, RN-29).
12. Clara abre Matches > Enviados e vê "Torto arado" como "Aprovado" (RN-26).
13. Clara abre Mensagens. A conversa com Bia está no topo, com a prévia
    "Empréstimo aprovado" e uma mensagem não lida (RN-31, RN-33, RN-34).
14. Clara abre a conversa e vê a tela 5: "Bia aprovou seu pedido de Torto
    arado…" (RN-29). A conversa passa a lida (RN-32).
15. Clara escreve uma mensagem. Ela aparece na hora (RN-30, RN-35), e Bia a
    recebe na conversa aberta em tempo real, sem recarregar (RN-35).

2a. O livro não tem `LOAN`: a curtida fica na memória da tela, sem chamar a
API (RN-02).

3a. Clara já tinha pedido o livro: `409` `LOAN_ALREADY_REQUESTED`, e a home
mostra "Você já pediu este livro" (RN-06, RN-12).

3b. O livro foi pausado, removido ou emprestado depois que o feed carregou:
`404` `BOOK_NOT_AVAILABLE`, e a home mostra o aviso de falha (RN-03, RN-12).

3c. A sessão é inválida: `401` `UNAUTHENTICATED`, e o frontend segue o
tratamento geral de sessão expirada.

10a. Outra pessoa já tinha recebido o livro, ou o pedido já não está pendente:
`409`, a confirmação mostra a `message`, e a lista de quem pediu é buscada de
novo (RN-24, RN-25).

10b. Bia toca em "Voltar para a lista": a confirmação fecha, e nada muda.

### Fluxo A: mais de uma pessoa pediu

1. Clara, Rafael e João pedem "Torto arado".
2. A aba Pedidos de Bia mostra "3 pedidos" e "3 novos", com os três avatares
   (RN-15).
3. Bia empresta para Clara. A confirmação dizia "As outras 2 pessoas recebem um
   aviso de que o livro já foi emprestado." (RN-20).
4. Os pedidos de Rafael e João passam a `CLOSED` (RN-21). Na aba Enviados dos
   dois, "Torto arado" aparece como "Emprestado para outra pessoa" (RN-26).
5. O cartão de "Torto arado" sai da aba Pedidos de Bia, porque o livro não tem
   mais pedidos pendentes (RN-15).

## Contrato HTTP

As rotas de pedido e aprovação ficam no domínio novo `loans`, e as de conversa
no domínio novo `chat`. Todas exigem o cookie de sessão. As rotas `POST`
exigem também `X-BookMatch-Client: web` e o `Origin` permitido, e respondem
`403` `CSRF_CHECK_FAILED` sem eles. Os erros seguem o formato único do ADR-003
(`statusCode`, `code`, `message`). Toda rota responde `401` `UNAUTHENTICATED`
sem sessão válida, e as tabelas abaixo não repetem esse erro.

Os endereços de foto (`coverUrl`, `photoUrl`) são relativos à raiz da API e
usam as rotas de foto que já existem: `GET /api/books/:bookId/photos/:photoId`
para a capa (`COVER`) e `GET /api/users/:userId/profile-photo/:photoId` para a
foto de perfil. `photoUrl` é `null` quando a pessoa não tem foto.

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
| 404 | `BOOK_NOT_AVAILABLE` | RN-03 |
| 422 | `CANNOT_REQUEST_OWN_BOOK` | RN-04 |
| 422 | `BOOK_NOT_FOR_LOAN` | RN-05 |
| 409 | `LOAN_ALREADY_REQUESTED` | RN-06 |

### `GET /api/me/loan-requests/received`

Resposta `200`, com os livros na ordem da RN-15:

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

`newCount` na raiz é o total de pedidos pendentes não vistos, usado nos badges
(RN-27). `latestRequesters` tem de 1 a 4 pessoas (RN-15).

### `GET /api/me/books/:bookId/loan-requests`

Resposta `200`, com os pedidos `PENDING` do mais recente para o mais antigo
(RN-16):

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

`memberSince` é o `users.created_at`, usado no selo "Nova" (RN-16) e no
painel do perfil (RN-17). `bio` é `null` quando vazia, e `genres` pode ser
vazio. A rota não traz e-mail nem outro dado da conta.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `bookId` que não é UUID |
| 404 | `BOOK_NOT_FOUND` | RN-19 |

### `POST /api/me/books/:bookId/loan-requests/seen`

```json
{ "requestIds": ["0193d0f1-2a3b-7c4d-8e5f-6a7b8c9d0e1f"] }
```

`requestIds` traz os pedidos que a tela mostrou, até 500. Marca como vistos
só os pedidos `PENDING` do livro entre eles (RN-18). Os outros IDs são
ignorados.

Resposta `204`.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `bookId` que não é UUID, ou `requestIds` ausente, que não é lista de UUIDs ou com mais de 500 itens |
| 404 | `BOOK_NOT_FOUND` | RN-19 |

### `POST /api/loan-requests/:requestId/approve`

Sem corpo.

Resposta `200`:

```json
{ "conversationId": "0193d1a0-5b6c-7d8e-9f0a-1b2c3d4e5f60" }
```

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `requestId` que não é UUID |
| 404 | `LOAN_REQUEST_NOT_FOUND` | RN-23 |
| 409 | `LOAN_REQUEST_NOT_PENDING` | RN-24 |
| 409 | `BOOK_NOT_AVAILABLE` | RN-24 |

### `GET /api/me/loan-requests/sent`

Resposta `200`, do pedido mais recente para o mais antigo (RN-26):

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

`type` é sempre `LOAN` nesta spec. `partner` é o outro participante.
`unreadCount` segue a RN-31. Em `LOAN_APPROVED`, `text` é `null` e `fromMe` é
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
frontend usa esse campo para escolher o texto da mensagem automática (RN-29).
A rota não marca a conversa como lida, porque `GET` não altera estado.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `conversationId` que não é UUID |
| 404 | `CONVERSATION_NOT_FOUND` | RN-28 |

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
| 422 | `INVALID_MESSAGE_TEXT` | RN-30 |
| 404 | `CONVERSATION_NOT_FOUND` | RN-28 |

### `POST /api/conversations/:conversationId/read`

Sem corpo. Marca a conversa como lida para o usuário da sessão (RN-32).

Resposta `204`.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `conversationId` que não é UUID |
| 404 | `CONVERSATION_NOT_FOUND` | RN-28 |

### Tempo real (`/api/realtime`)

WebSocket no mesmo servidor da API (RN-35), detalhado no ADR-014 e no
`frontend/docs/contrato-api.md`:

- o upgrade exige o cookie de sessão (`401`) e um `Origin` permitido (`403`);
- o canal só vai do servidor para o cliente. O envio continua pelo
  `POST /api/conversations/:conversationId/messages`;
- `message.created` (com a mensagem no formato de `messages` e o `fromMe` de
  quem recebe) vai para os participantes da conversa, e
  `conversation.created` vai para os dois participantes na aprovação;
- o servidor manda `ping` a cada 30 segundos e fecha com `4401` quando a
  sessão expira.

### Rotas existentes que mudam

- `GET /api/books/feed`: deixa de trazer os livros já pedidos pelo usuário da
  sessão (RN-09). O formato da resposta não muda.
- `GET /api/me/books`: `status` passa a poder ser `LENT` (RN-22).

### Documentação a atualizar

- `frontend/docs/contrato-api.md`: as seções novas "Empréstimos (`loans`)",
  "Conversas (`chat`)" e "Tempo real (WebSocket)", com as rotas acima, a exclusão no feed e o `LENT` em
  `GET /api/me/books`.
- Swagger: as rotas novas, com as tags `loans` e `chat`, e os formatos das
  respostas.
- `backend/docs/adr/012-dominio-loans.md` (novo): o domínio `loans` e as
  tabelas de outros domínios que ele lê e grava (veja "Organização do
  código").
- `backend/docs/adr/013-dominio-chat.md` (novo): o domínio `chat`, a conversa
  criada pela aprovação e a mensagem automática.
- `backend/docs/adr/010-dominio-books.md`: uma atualização com o status `LENT`,
  gravado pelo `loans`, e a leitura de `loan_requests` no feed.
- `backend/docs/adr/014-tempo-real-por-websocket.md` (novo): o WebSocket de
  conversas e mensagens (RN-35).
- `backend/docs/adr/README.md`: os ADRs 012, 013 e 014 no índice.
- `docs/modelos-tabelas.md`: as tabelas, relações e estados novos.

## Critérios de aceite

| ID | Dado | Quando | Então | Regra |
|---|---|---|---|---|
| CA-01 | Livro de Bia com `LOAN` e `TRADE`, `AVAILABLE` | Clara chama `POST /api/loan-requests` | `201` com `status` `PENDING`, e o pedido gravado com `seen_at` vazio | RN-01, RN-07 |
| CA-02 | Um card de livro só de `DONATION` na home | Clara o curte | Nenhuma chamada a `/api/loan-requests` | RN-02 |
| CA-03 | Livro `PAUSED`, removido, `LENT` ou inexistente | Clara pede o livro | `404` `BOOK_NOT_AVAILABLE` | RN-03 |
| CA-04 | Livro de Bia | Bia pede o próprio livro | `422` `CANNOT_REQUEST_OWN_BOOK` | RN-04 |
| CA-05 | Livro só de `TRADE` | Clara pede o livro | `422` `BOOK_NOT_FOR_LOAN` | RN-05 |
| CA-06 | Clara já tem um pedido do livro, `PENDING` ou `CLOSED` | Clara pede de novo | `409` `LOAN_ALREADY_REQUESTED` | RN-06 |
| CA-07 | Bia em Campinas e Clara em Sorocaba | Clara pede o livro de Bia pelo `bookId` | `201` | RN-08 |
| CA-08 | Clara pediu "Torto arado" | Clara chama o feed | "Torto arado" não aparece, e os outros livros da cidade sim | RN-09 |
| CA-09 | Um livro com `LOAN` e `loanDays` 30 e outro sem `LOAN` | Clara vê os dois cards | O primeiro mostra "Emprestado por 30 dias", e o segundo "Na sua cidade" | RN-10 |
| CA-10 | Um card de livro de empréstimo de Bia | Clara o curte e a API responde `201` | O card sai, e aparece "Pedido enviado para Bia", que some em 5 segundos, sem modal de match | RN-11, RN-13 |
| CA-11 | O pedido responde `404` `BOOK_NOT_AVAILABLE` | Clara curte o card | O card não volta, e aparece "Não foi possível enviar o pedido" com a `message` | RN-12 |
| CA-12 | O pedido responde `409` `LOAN_ALREADY_REQUESTED` | Clara curte o card | Aparece "Você já pediu este livro" | RN-12 |
| CA-13 | Matches aberta sem `aba` ou com `aba=xyz` | Bia olha a tela | A aba Pedidos está ativa, e não há aba Trocas | RN-14 |
| CA-14 | "Torto arado" com 5 pedidos pendentes, 2 não vistos, e "Vidas secas" com um pedido mais recente | Bia abre a aba Pedidos | "Vidas secas" vem primeiro. "Torto arado" mostra 4 avatares, "5 pedidos" e "2 novos" | RN-15 |
| CA-15 | Um livro com 1 pedido já visto | Bia abre a aba Pedidos | O cartão mostra "1 pedido" e não mostra "novos" | RN-15 |
| CA-16 | Nenhum pedido pendente | Bia abre a aba Pedidos | Aparece "Nenhum pedido por enquanto" | RN-15 |
| CA-17 | Pedidos de Clara (conta de 10 dias, há 2 horas) e de João (conta de 1 ano, ontem) | Bia abre a tela de quem pediu | Vem "2 pessoas pediram", Clara antes de João, Clara com o selo "Nova" e "Pediu há 2 h", João sem o selo e com "Pediu ontem", os dois com "Ainda sem avaliações" | RN-16 |
| CA-18 | A tela de quem pediu | Bia olha a tela | Não há nota, km, "livros circularam", "Melhor nota" nem ordenação | RN-16 |
| CA-19 | Clara com "Sobre mim" e sem gêneros | Bia toca em "Ver perfil" | O painel mostra a foto ou as iniciais, o nome, "Campinas, SP", "Na BookMatch desde dezembro de 2026" e o "Sobre mim", sem a parte de gêneros | RN-17 |
| CA-20 | 2 pedidos não vistos de "Torto arado" | Bia abre a tela de quem pediu e volta | A aba Pedidos não mostra "novos" para o livro, e o badge diminui em 2 | RN-18, RN-27 |
| CA-21 | Livro de Bia | Clara chama `GET /api/me/books/:bookId/loan-requests` ou o `seen` | `404` `BOOK_NOT_FOUND` | RN-19 |
| CA-22 | Livro de Bia já emprestado | Bia abre a tela de quem pediu dele | `200` com `items` vazio, e a tela mostra "Nenhum pedido pendente" | RN-19 |
| CA-23 | 3 pedidos pendentes de "Torto arado" | Bia toca em "Emprestar" no de Clara | A confirmação mostra "Emprestar Torto arado para Clara?", o prazo de 30 dias e "As outras 2 pessoas recebem um aviso…" | RN-20 |
| CA-24 | Só o pedido de Clara | Bia toca em "Emprestar" | A confirmação não tem a linha do aviso às outras pessoas | RN-20 |
| CA-25 | 3 pedidos pendentes | Bia confirma o de Clara | O de Clara fica `APPROVED` com `loan_days` 30, os outros ficam `CLOSED`, o livro fica `LENT`, e existe uma conversa com Bia e Clara e uma mensagem `LOAN_APPROVED`, tudo na mesma transação | RN-21 |
| CA-26 | Uma falha simulada ao gravar a conversa | Bia confirma | Nada muda: pedido, livro e os outros pedidos continuam como estavam | RN-21 |
| CA-27 | "Torto arado" `LENT` | Outra pessoa da cidade chama o feed, e Bia abre a Estante | O livro não está no feed e aparece na Estante com "Emprestado" | RN-22 |
| CA-28 | Pedido de um livro de Bia | Clara tenta aprovar o próprio pedido | `404` `LOAN_REQUEST_NOT_FOUND` | RN-23 |
| CA-29 | Pedido já `APPROVED` ou `CLOSED` | Bia o aprova | `409` `LOAN_REQUEST_NOT_PENDING` | RN-24 |
| CA-30 | Livro pausado depois do pedido | Bia aprova o pedido | `409` `BOOK_NOT_AVAILABLE` | RN-24 |
| CA-31 | Dois pedidos pendentes do mesmo livro | As duas aprovações chegam ao mesmo tempo | Só uma responde `200`, a outra responde `409`, e existe uma única conversa | RN-24 |
| CA-32 | A aprovação responde `200` | Bia confirma | O app abre `/mensagens/<conversationId>` | RN-25 |
| CA-33 | A aprovação responde `409` | Bia confirma | A confirmação mostra a `message` e continua aberta, e a lista de quem pediu é buscada de novo | RN-25 |
| CA-34 | Pedidos de Clara `PENDING`, `APPROVED` e `CLOSED` | Clara abre a aba Enviados | Aparecem "Aguardando Bia", "Aprovado" com "Abrir conversa" e "Emprestado para outra pessoa", do mais recente para o mais antigo | RN-26 |
| CA-35 | Clara sem pedidos | Clara abre a aba Enviados | Aparece "Você ainda não pediu nenhum livro" | RN-26 |
| CA-36 | 3 pedidos não vistos em dois livros de Bia | Bia abre o app | O item Matches e a aba Pedidos mostram "3". Com 0, não há badge | RN-27 |
| CA-37 | Uma conversa entre Bia e Clara | João chama a conversa, as mensagens ou o `read` | `404` `CONVERSATION_NOT_FOUND` | RN-28 |
| CA-38 | Conversa criada pela aprovação | Clara e Bia a abrem | A primeira mensagem é o cartão "Empréstimo aprovado". Para Clara, ele diz "Bia aprovou seu pedido de Torto arado…", e para Bia "Você aprovou o pedido de Clara para Torto arado…", os dois com "30 dias" e "Mensagem automática da BookMatch" | RN-29 |
| CA-39 | `text` só com espaços ou com 1001 caracteres | Clara envia a mensagem | `422` `INVALID_MESSAGE_TEXT` | RN-30 |
| CA-40 | `text` com "  Oi  " ou com 1000 emojis | Clara envia a mensagem | `201`, com "Oi" no primeiro caso e os 1000 emojis no segundo | RN-30 |
| CA-41 | Conversa recém-criada | Bia e Clara listam as conversas | Bia tem `unreadCount` 0, e Clara tem 1 | RN-31 |
| CA-42 | Clara com uma mensagem não lida | Clara abre a conversa | O frontend chama `read`, e a lista passa a `unreadCount` 0 | RN-32 |
| CA-43 | Uma conversa real e as de exemplo | Clara abre Mensagens | A real aparece junto com as de exemplo, na ordem da última mensagem, e a busca encontra as duas | RN-33 |
| CA-44 | Uma conversa de exemplo | Clara envia uma mensagem nela | Nenhuma chamada à API de conversas | RN-33 |
| CA-45 | Conversa real só com a mensagem automática | Clara vê a lista e abre a conversa | A prévia é "Empréstimo aprovado". O cabeçalho mostra "Bia Martins" e "Empréstimo · Torto arado", e o card mostra "Empréstimo", "Aprovado" e "30 dias a partir da entrega" | RN-34 |
| CA-46 | A conversa aberta por Bia | Clara envia uma mensagem | A mensagem aparece para Clara na hora, e para Bia em tempo real, sem recarregar | RN-35 |
| CA-47 | `GET /api/conversations` falha | Clara abre Mensagens | As conversas de exemplo aparecem, com "Não foi possível carregar suas conversas" e "Tentar novamente" | RN-36 |
| CA-48 | Bia sem pedidos reais | Abre Matches > Pedidos | "A hora da estrela" de exemplo aparece com 3 pedidos e 2 novos, e o badge da aba mostra 2; o da navegação, não | RN-37 |
| CA-49 | Pedido de exemplo aberto | Bia toca em "Emprestar" e confirma | Nenhuma chamada à API; abre a conversa de exemplo com a mensagem de aprovação, e o livro sai de Pedidos | RN-37, RN-39 |
| CA-50 | Clara em Matches > Enviados | Abre a aba | Os três exemplos aparecem antes dos reais, e "Abrir conversa" do aprovado leva à conversa de exemplo | RN-38 |
| CA-51 | `GET /api/me/loan-requests/sent` falha | Clara abre Enviados | Os exemplos aparecem com "Não foi possível carregar seus pedidos enviados" e "Tentar novamente" | RN-39 |

## Modelo de dados

**Estado atual:** existem `users`, `cities`, `books` (com `status`
`AVAILABLE` ou `PAUSED`), `book_share_types`, `book_photos`, `genres` e
`user_genres`. Não há curtidas, pedidos, conversas nem mensagens no banco. Os
detalhes estão em `docs/modelos-tabelas.md`.

**O que esta spec cria ou altera:**

| Mudança | Detalhe |
|---|---|
| `BookStatus` | Ganha `LENT` (RN-21, RN-22) |
| `LoanRequestStatus` (novo) | `PENDING`, `APPROVED`, `CLOSED` |
| `loan_requests` (nova) | Pedidos de empréstimo |
| `conversations` (nova) | Uma por pedido aprovado (RN-28) |
| `conversation_participants` (nova) | Os dois participantes e a leitura de cada um |
| `MessageKind` (novo) | `TEXT`, `LOAN_APPROVED` |
| `messages` (nova) | Mensagens de texto e automáticas |

**`loan_requests`**

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `Char(36)` | UUID v7 |
| `book_id` | FK `books` | Livro pedido |
| `requester_id` | FK `users` | Quem pediu |
| `status` | `LoanRequestStatus` | RN-07, RN-21 |
| `loan_days` | `UnsignedTinyInt`, opcional | Prazo copiado do livro na aprovação (RN-21). Vazio nos outros status |
| `seen_at` | `DateTime(3)`, opcional | Quando o dono viu o pedido (RN-18) |
| `approved_at` | `DateTime(3)`, opcional | RN-21 |
| `closed_at` | `DateTime(3)`, opcional | RN-21 |
| `created_at` | `DateTime(3)` | Ordem das listas e "Pediu há" (RN-16, RN-26) |

- Único em `(book_id, requester_id)`: garante a RN-06 também em pedidos
  simultâneos. O adaptador traduz a violação para `LOAN_ALREADY_REQUESTED`.
- Índices em `(book_id, status, created_at)`, para Pedidos e quem pediu, e
  em `(requester_id, created_at)`, para Enviados e a exclusão no feed (RN-09).

Transições do pedido:

```text
PENDING --aprovado pelo dono--> APPROVED
PENDING --outro pedido do livro aprovado--> CLOSED
```

`APPROVED` e `CLOSED` são finais nesta spec.

Transições do livro: `AVAILABLE --pedido aprovado--> LENT`. `LENT` é final
nesta spec (a devolução terá spec própria).

**`conversations`**

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `Char(36)` | UUID v7 |
| `loan_request_id` | FK `loan_requests`, único | Um pedido aprovado tem uma conversa (RN-28) |
| `last_message_at` | `DateTime(3)` | Ordem da lista de conversas. Atualizada a cada mensagem |
| `created_at` | `DateTime(3)` | Momento da aprovação |

O tipo da conversa (`LOAN`), o livro e o prazo vêm do pedido. Por isso, não
são repetidos aqui. Índice em `last_message_at` não é preciso: a lista parte
dos participantes.

**`conversation_participants`**

| Coluna | Tipo | Regra |
|---|---|---|
| `conversation_id` | FK `conversations` | Chave composta com `user_id` |
| `user_id` | FK `users` | Dono do livro ou quem pediu |
| `last_read_at` | `DateTime(3)`, opcional | RN-31, RN-32 |

Índice em `user_id`, para listar as conversas de uma pessoa. Toda conversa tem
exatamente dois participantes. O caso de uso de aprovação garante isso.

**`messages`**

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `Char(36)` | UUID v7 |
| `conversation_id` | FK `conversations` | — |
| `sender_id` | FK `users`, opcional | Vazio só em `LOAN_APPROVED` (RN-29) |
| `kind` | `MessageKind` | RN-29 |
| `body` | `VarChar(1000)`, opcional | Texto já sem espaços nas pontas (RN-30). Vazio em `LOAN_APPROVED` |
| `created_at` | `DateTime(3)` | Ordem das mensagens e não lidas (RN-31) |

Índice em `(conversation_id, created_at)`. A tabela usa `utf8mb4`, como as
demais, e o limite de 1000 é contado em caracteres Unicode (code points), como
a bio do perfil (perfil-sobre).

A migration é criada com
`npx prisma migrate dev --name emprestimo_livro` (não usar `db push`).

**Organização do código:**

- Backend:
  - Domínio novo **`loans`** (ADR-012), com os casos de uso `request-loan`,
    `list-received-loan-requests`, `list-book-loan-requests`,
    `mark-loan-requests-as-seen`, `approve-loan-request` e
    `list-sent-loan-requests`. A entidade `LoanRequest` tem as ações
    `request` (RN-03 a RN-07) e `approve` (RN-21, RN-24).
  - Domínio novo **`chat`** (ADR-013), com os casos de uso
    `list-conversations`, `get-conversation`, `send-message` e
    `mark-conversation-as-read`. O texto da mensagem é o value object
    `MessageText` (RN-30).
  - A aprovação grava, em uma transação, `loan_requests`, `books.status`,
    `conversations`, `conversation_participants` e `messages`. Isso é feito
    pelo adaptador Prisma do `approve-loan-request`. As tabelas do `chat` e a
    coluna `books.status` passam a ser contrato entre os domínios, como
    `users` já é entre `books` e `auth` (ADR-010). O `loans` não importa
    código de `chat` nem de `books`.
  - A concorrência da RN-24 é resolvida dentro da transação, com a troca do
    livro de `AVAILABLE` para `LENT` condicionada ao status atual
    (`updateMany` com `status: AVAILABLE`). Se nenhuma linha mudar, a
    aprovação falha com `BOOK_NOT_AVAILABLE`.
  - O feed (`PrismaListBookFeedGateway`) passa a excluir os livros com pedido
    do usuário da sessão em `loan_requests` (RN-09).
  - As rotas usam o `SessionGuard` exportado pelo `AuthModule`, como `books`
    e `profiles`.
  - O WebSocket (ADR-014) usa o pacote `ws` (dependência nova), ligado ao
    servidor HTTP do Nest. O `RealtimeHub` fica em `shared/infra/realtime`, e
    `send-message` e `approve-loan-request` avisam pelas portas
    `MessageSentNotifier` e `LoanApprovedNotifier`.
- Frontend:
  - O contexto `matches` ganha `api/` com as chamadas de pedido, Pedidos,
    quem pediu, `seen`, aprovação e Enviados, e as telas `matches`
    (abas Pedidos e Enviados) e `loan-requests` (quem pediu, com a
    confirmação e o painel do perfil). O `index.ts` do contexto exporta o
    hook de pedido, usado pela home, e o hook do total de não vistos, usado
    pelo badge da navegação.
  - Rota nova `paths.bookLoanRequests`: `/matches/pedidos/:bookId`.
  - A home (`discovery`) chama o hook de pedido ao curtir um livro com `LOAN`
    e mostra o aviso no mesmo padrão visual do `SignUpDoneToast`.
  - O contexto `chat` passa a juntar as conversas reais com as de exemplo em
    `conversations.api.ts`. Uma conversa é real quando seu `id` não está entre
    os de exemplo. O tipo `ChatMessage` ganha o tipo `loan-approved`, e a
    `MessageList` passa a mostrar o cartão da tela 5. O `index.ts` do `chat`
    exporta a chave das queries de conversa, para a aprovação atualizar a
    lista.
  - A Estante mostra `LENT` com o selo "Emprestado".
  - O hook `useChatRealtime`, exportado pelo `chat` e chamado no layout
    autenticado, mantém o WebSocket aberto e atualiza o cache das conversas
    com os eventos. O WebSocket nativo do navegador basta.
  - Os testes unitários do frontend usam o Vitest (dependência nova de
    desenvolvimento), rodado no CI.
  - Nenhuma dependência nova.
