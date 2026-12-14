# Spec: Livros da mesma cidade na home

## Motivação

O cadastro de livro grava os livros de cada pessoa, mas eles só aparecem na
estante do próprio dono. A home (tela Descobrir) tem o baralho de cards com
curtir e pular, mas mostra dados de exemplo: livros fixos, um grupo de
leitura, um match simulado, abas e um filtro de distância em km que não
correspondem a nada no banco.

Desde a spec de localidades, todo usuário tem uma cidade do IBGE
(`users.city_id`), o que permite dizer com segurança quem está na mesma
cidade. Ainda não há coordenadas, então "perto" quer dizer "na mesma cidade".

Esta spec cobre:

- a rota que lista, em páginas, os livros disponíveis de outras pessoas da
  cidade do usuário da sessão;
- a troca dos dados de exemplo da home por essa rota, com um feed único.

Curtir, pular, salvar e desfazer continuam funcionando na tela como hoje, mas
nada é enviado à API: a interação com os livros terá spec própria.

**Resultado esperado:** quem abre a home vê, nos cards, os livros publicados
por outras pessoas da sua cidade, do mais novo para o mais antigo, com as
fotos reais, e os próprios livros aparecem para as outras pessoas da sua
cidade.

## Fora de escopo

| Item | Motivo |
|---|---|
| Gravar curtidas, pulos e livros salvos | Terá spec própria, com match. Nesta spec eles existem só na memória da tela (RN-16) |
| Match e conversa a partir do card | Dependem das curtidas gravadas. O modal de match não abre, porque nenhum livro traz `mutualLike` (RN-17) |
| Distância em km, bairro e filtro de distância | Não há coordenadas nem bairro. O filtro sai (RN-12) |
| Abas "Perto de mim" e "Seguindo" | Seguir pessoas não existe, e "perto" é a própria cidade. A home tem um feed único (RN-12) |
| Grupos de leitura no feed | Não há grupos no banco. O card de grupo de exemplo sai (RN-13) |
| Recomendação por gosto ("Para você") | Exige histórico de curtidas. A ordem é a de publicação (RN-04) |
| Esconder livros já vistos, curtidos ou pulados | Depende de gravar a interação. Ao recarregar, o feed recomeça do mais novo |
| Ver livros de outras cidades ou trocar a cidade | A troca de cidade entra com a edição de perfil (localidades-ibge, fora de escopo) |
| Atualizar o feed sozinho quando alguém publica | Um livro novo aparece na próxima vez que o feed for carregado |

## Regras de negócio

**Quem aparece no feed**
- **RN-01**: O feed do usuário da sessão traz os livros cujo dono tem a mesma
  cidade que ele (`users.city_id` igual). Como a cidade do IBGE pertence a um
  único estado, mesma cidade quer dizer mesma cidade e mesmo estado: Bom Jesus
  (RS) e Bom Jesus (PI) são cidades diferentes.
- **RN-02**: Os livros do próprio usuário da sessão nunca aparecem no seu feed.
- **RN-03**: Só aparecem livros com `status` `AVAILABLE` e `deleted_at` vazio.
  Livros `PAUSED` ou removidos (cadastro-livro RN-21) ficam de fora.
- **RN-04**: A cidade usada é a que está gravada em `users.city_id` no momento
  da consulta, e não a que estava no cookie de sessão.

**Ordem e páginas**
- **RN-05**: O feed vem do livro mais novo para o mais antigo (`created_at`
  decrescente). Livros com o mesmo `created_at` são desempatados pelo `id`,
  também decrescente.
- **RN-06**: Cada página tem no máximo 10 livros. O tamanho é fixo: a rota não
  aceita outro valor.
- **RN-07**: As páginas seguintes são pedidas com o cursor que a página
  anterior devolveu (`nextCursor`). O cursor aponta para o último livro da
  página: a página seguinte começa logo depois dele, na ordem da RN-05. Assim,
  um livro publicado enquanto a pessoa rola não repete nem desloca os livros
  das páginas seguintes.
- **RN-08**: `nextCursor` é `null` quando não há mais livros depois da página.
  O cursor é um texto opaco para o frontend, que só o repete na próxima
  chamada. Um cursor que a API não consegue ler é recusado com `422`
  `VALIDATION_ERROR`.

**Dados de cada livro**
- **RN-09**: Cada livro do feed traz título, autor, conservação, formas de
  compartilhamento, prazo de empréstimo, fotos e data de publicação, nos mesmos
  formatos de `GET /api/me/books` (cadastro-livro RN-15), mais o dono com `id`
  e `name`. O `name` é o nome completo, como gravado no cadastro.
- **RN-10**: O feed não traz `status` (é sempre `AVAILABLE`, RN-03), nem
  e-mail, cidade ou qualquer outro dado da conta do dono.
- **RN-11**: As fotos são entregues pela rota de foto que já existe
  (cadastro-livro RN-16 a RN-18), que aceita qualquer usuário com sessão.

**Home no frontend**
- **RN-12**: A home tem um feed único, vindo de `GET /api/books/feed`. As abas
  "Para você", "Perto de mim" e "Seguindo", o botão de filtros do cabeçalho e
  os parâmetros `aba` e `distancia` da URL saem.
- **RN-13**: Os dados de exemplo da descoberta (`discovery.mock-data.ts`, com
  livros, grupo, match e donos seguidos) e o atraso simulado saem. O feed só
  tem livros. As imagens de `public/mock/books` continuam, porque a Estante
  ainda as usa.
- **RN-14**: O card de um livro mostra:
  - as fotos na ordem `COVER`, `PAGES`, `DETAIL`, com o endereço montado por
    `buildApiUrl`, como na Estante;
  - um selo por forma de compartilhamento, na ordem `LOAN`, `TRADE`,
    `DONATION` ("Empréstimo", "Troca", "Doação");
  - a linha de motivo "Na sua cidade";
  - título, autor e o nome completo do dono, com o avatar de iniciais;
  - a linha de local com o nome da cidade da sessão e a conservação, em
    minúsculas, com os mesmos rótulos do cadastro (por exemplo,
    "Campinas · como novo").

  A cor de fundo do card alterna entre `mint` e `cream` pela posição no feed.
- **RN-15**: O frontend pede a página seguinte quando faltam 3 cards ou menos
  para o fim do que já foi carregado, e só se `nextCursor` não for `null`.
  Os livros novos entram no fim do baralho, sem mudar o card atual.
- **RN-16**: Curtir, pular, desfazer o pulo, salvar e "Ver de novo do começo"
  continuam como hoje, só na memória da tela. Nada é enviado à API, e tudo se
  perde ao recarregar a página.
- **RN-17**: Curtir nunca abre o modal de match, porque o feed não traz
  `mutualLike`.

**Estados da home**
- **RN-18**: Enquanto a primeira página carrega, a home mostra o esqueleto do
  card, como hoje.
- **RN-19**: Se a primeira página falhar, a home mostra "Não foi possível
  carregar os livros", a `message` da API (ou "Tente de novo em instantes."
  sem resposta) e o botão "Tentar novamente".
- **RN-20**: Se a cidade não tiver nenhum livro de outras pessoas, a home
  mostra "Ainda não há livros em <Cidade>" e "Quando alguém da sua cidade
  publicar um livro, ele aparece aqui.", sem botões.
- **RN-21**: Quando a pessoa passa pelo último card e não há mais páginas, a
  home mostra "Você viu todos os livros de <Cidade>", "Volte mais tarde para
  ver os livros novos." e o botão "Ver de novo do começo".
- **RN-22**: Se uma página seguinte falhar, os cards já carregados continuam.
  Ao passar pelo último card, em vez do fim do feed, a home mostra "Não foi
  possível carregar mais livros" e o botão "Tentar novamente", que pede a
  mesma página de novo.

## Fluxos

### Fluxo principal: ver os livros da cidade

1. A pessoa abre a home.
2. O frontend mostra o esqueleto do card (RN-18) e chama
   `GET /api/books/feed` sem cursor.
3. A API confere a sessão, lê a cidade atual do usuário (RN-04) e busca os
   livros disponíveis de outras pessoas dessa cidade (RN-01 a RN-03), do mais
   novo para o mais antigo, no máximo 10 (RN-05, RN-06).
4. A API responde `200` com os livros e o `nextCursor` (RN-07 a RN-10).
5. A home mostra o primeiro card, com a capa carregada pela rota de foto
   (RN-11, RN-14).
6. A pessoa curte ou pula o card. O próximo card aparece, e nada é enviado à
   API (RN-16, RN-17).
7. Quando faltam 3 cards para o fim do que foi carregado, o frontend chama
   `GET /api/books/feed?cursor=<nextCursor>`, e os livros novos entram no fim
   do baralho (RN-15).
8. Ao passar pelo último card da última página, a home mostra o fim do feed
   (RN-21).

3a. A sessão é inválida: `401` `UNAUTHENTICATED`, e o frontend segue o
tratamento geral de sessão expirada.

4a. Não há livros de outras pessoas na cidade: `200` com `items` vazio e
`nextCursor` `null`, e a home mostra o estado vazio (RN-20).

5a. A primeira página falhou: a home mostra o erro com "Tentar novamente"
(RN-19).

7a. A página seguinte falhou: os cards carregados continuam, e ao fim deles a
home mostra o erro com "Tentar novamente" (RN-22).

8a. A pessoa toca em "Ver de novo do começo": o baralho volta ao primeiro card
já carregado, sem nova chamada à API (RN-16, RN-21).

### Fluxo A: meu livro aparece para outra pessoa

1. Ana, de Campinas (SP), publica um livro (spec cadastro-livro).
2. Bruno, também de Campinas (SP), abre a home: o livro de Ana é o primeiro
   card, se for o mais recente da cidade (RN-01, RN-05).
3. Carla, de Campinas do Sul (RS), e a própria Ana abrem a home: o livro não
   aparece para nenhuma das duas (RN-01, RN-02).

## Contrato HTTP

A rota fica no domínio `books`, como o caso de uso `list-book-feed`. Os erros
seguem o formato único do ADR-003 (`statusCode`, `code`, `message`).

### `GET /api/books/feed?cursor=<cursor>`

Exige o cookie de sessão. Por ser `GET`, não exige `X-BookMatch-Client`.

| Parâmetro | Obrigatório | Formato |
|---|---|---|
| `cursor` | Não | O `nextCursor` de uma resposta anterior. Sem ele, a rota devolve a primeira página (RN-07) |

Resposta `200`:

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
        },
        {
          "id": "0193c1a2-7c02-7e33-9c21-2b3c4d5e6f70",
          "role": "PAGES",
          "width": 1600,
          "height": 1200,
          "url": "/api/books/0193c1a2-7b4e-7c10-9a2f-5d8e1f3b6a90/photos/0193c1a2-7c02-7e33-9c21-2b3c4d5e6f70"
        }
      ],
      "owner": {
        "id": "0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f10",
        "name": "Ana Souza"
      },
      "createdAt": "2026-12-14T15:30:00.000Z"
    }
  ],
  "nextCursor": "MjAyNi0xMi0xNFQxNTozMDowMC4wMDBafDAxOTNjMWEy"
}
```

`items` tem de 0 a 10 livros (RN-06). `shareTypes`, `loanDays` e `photos`
seguem as regras de `GET /api/me/books`. `nextCursor` é `null` na última
página (RN-08).

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sem sessão válida |
| 422 | `VALIDATION_ERROR` | `cursor` vazio ou que a API não consegue ler (RN-08) |

### Documentação a atualizar

- `frontend/docs/contrato-api.md`: a rota nova na seção "Livros (`books`)".
- Swagger: a rota nova, com a tag `books`, e o formato da resposta.
- `backend/docs/adr/010-dominio-books.md`: uma atualização registrando o caso
  de uso `list-book-feed` e a leitura de `users.city_id` e `users.name` pelo
  adaptador Prisma de `books`, como o `auth` faz com `cities` (ADR-009). A
  tabela `users` é o contrato entre os dois domínios.

## Critérios de aceite

| ID | Dado | Quando | Então | Regra |
|---|---|---|---|---|
| CA-01 | Ana e Bruno em Campinas (SP), Ana com um livro `AVAILABLE` | Bruno chama `GET /api/books/feed` | `200` com o livro de Ana, com `owner` `{ id, name: "Ana Souza" }` | RN-01, RN-09 |
| CA-02 | Ana em Bom Jesus (RS) com um livro e Bruno em Bom Jesus (PI) | Bruno chama o feed | O livro de Ana não aparece | RN-01 |
| CA-03 | Ana com dois livros, sozinha na cidade | Ana chama o feed | `200` com `items` vazio e `nextCursor` `null` | RN-02 |
| CA-04 | Ana com um livro `PAUSED` e outro com `deleted_at` preenchido, Bruno na mesma cidade | Bruno chama o feed | Nenhum dos dois aparece | RN-03 |
| CA-05 | Bruno em Campinas no cookie de sessão, mas com `users.city_id` trocado para Sorocaba no banco | Bruno chama o feed | Vêm os livros de Sorocaba | RN-04 |
| CA-06 | Três livros de outras pessoas, publicados em momentos diferentes | Bruno chama o feed | Vêm do mais novo para o mais antigo | RN-05 |
| CA-07 | Dois livros com o mesmo `created_at` | Bruno chama o feed | O de `id` maior vem primeiro | RN-05 |
| CA-08 | 23 livros na cidade | Bruno percorre as páginas pelo `nextCursor` | Recebe 10, 10 e 3 livros, sem repetição, e a terceira página traz `nextCursor` `null` | RN-06, RN-07, RN-08 |
| CA-09 | 10 livros exatos na cidade | Bruno chama o feed | `items` com 10 livros e `nextCursor` `null` | RN-08 |
| CA-10 | A primeira página lida e um livro novo publicado em seguida | Bruno pede a segunda página com o cursor | A segunda página não traz o livro novo nem repete livros da primeira | RN-07 |
| CA-11 | `cursor` vazio ou `abc` | Bruno chama o feed | `422` `VALIDATION_ERROR` | RN-08 |
| CA-12 | Um livro no feed | Bruno lê a resposta | O livro não tem `status`, e o `owner` só tem `id` e `name` | RN-10 |
| CA-13 | Sem cookie de sessão | Chama `GET /api/books/feed` | `401` `UNAUTHENTICATED` | — |
| CA-14 | Um livro do feed | Bruno abre a foto pelo `url` | `200` com o WebP | RN-11 |
| CA-15 | A home aberta | A pessoa olha a tela | Não há abas, botão de filtros nem `aba` ou `distancia` na URL | RN-12 |
| CA-16 | O código do frontend | Procura `discovery.mock-data` e o card de grupo de exemplo | Não existem, e `public/mock/books` continua | RN-13 |
| CA-17 | Um livro com `LOAN` e `DONATION`, conservação `LIKE_NEW`, de Ana Souza, em Campinas | A pessoa vê o card | Há as fotos reais, os selos "Empréstimo" e "Doação", "Na sua cidade", o título, o autor, "Ana Souza" e "Campinas · como novo" | RN-14 |
| CA-18 | Uma página de 10 livros com `nextCursor` | A pessoa chega ao 7º card | O frontend pede a página seguinte, e o card atual não muda | RN-15 |
| CA-19 | Uma página com `nextCursor` `null` | A pessoa percorre os cards | Nenhuma nova chamada ao feed é feita | RN-15 |
| CA-20 | Um card na tela | A pessoa curte, pula, desfaz e salva | Os cards respondem como hoje, nenhuma requisição é feita além do feed e das fotos, e o modal de match não abre | RN-16, RN-17 |
| CA-21 | Curtidas e salvos feitos | A pessoa recarrega a página | O feed recomeça do mais novo, sem nada salvo | RN-16 |
| CA-22 | A primeira página demorando | A pessoa abre a home | Aparece o esqueleto do card | RN-18 |
| CA-23 | A primeira página falha | A pessoa abre a home | Aparece "Não foi possível carregar os livros" com "Tentar novamente", que refaz a chamada | RN-19 |
| CA-24 | Nenhum livro de outras pessoas em Campinas | A pessoa abre a home | Aparece "Ainda não há livros em Campinas", sem botões | RN-20 |
| CA-25 | O último card da última página | A pessoa o pula | Aparece "Você viu todos os livros de Campinas" e "Ver de novo do começo", que volta ao primeiro card sem chamar a API | RN-21 |
| CA-26 | A segunda página falhou | A pessoa passa pelo último card da primeira | Aparece "Não foi possível carregar mais livros"; "Tentar novamente" pede a mesma página, e os livros novos aparecem | RN-22 |

## Modelo de dados

**Estado atual:** existem `users` (com `city_id`), `states`, `cities`, `books`,
`book_share_types` e `book_photos`. Os detalhes estão em
`docs/modelos-tabelas.md`.

**O que esta spec cria ou altera:** nada. Não há tabela, coluna nem
migration nova.

A consulta do feed usa as tabelas assim:

| Tabela | Coluna | Uso |
|---|---|---|
| `users` | `city_id` | Cidade do usuário da sessão e dos donos dos livros (RN-01, RN-04) |
| `users` | `name` | Nome do dono no card (RN-09) |
| `books` | `owner_id` | Exclui os livros do usuário da sessão (RN-02) |
| `books` | `status`, `deleted_at` | Só `AVAILABLE` e não removidos (RN-03) |
| `books` | `created_at`, `id` | Ordem e cursor (RN-05, RN-07) |

- A busca parte dos usuários da cidade (`users.city_id`, que já tem índice
  pela chave estrangeira) e chega aos livros pelo índice
  `books(owner_id, created_at)`. Com o volume atual, não é preciso índice novo.
- O cursor codifica o `created_at` e o `id` do último livro da página
  (base64url). A página seguinte pede os livros com `(created_at, id)` menor
  que o do cursor.

**Organização do código:**

- Backend:
  - Caso de uso `list-book-feed` no domínio `books`, com gateway próprio na
    `application` e implementação Prisma em `infra`, como manda o
    `ARCHITECTURE.md`. Ler e montar o cursor fica no caso de uso, para ser
    testado sem banco.
  - A resposta reaproveita o formato de livro e de foto de `book-response.ts`,
    sem `status` e com `owner`.
  - Nenhuma dependência nova.
- Frontend:
  - A chamada e os tipos ficam em `features/discovery/discovery`, com
    `useInfiniteQuery` do TanStack Query.
  - `use-discovery-filters.ts` e `discovery-filters.tsx` saem, e o cabeçalho
    da rota de descoberta fica sem `headerActions`.
  - O tipo do item do feed deixa de ter grupo, bairro e distância. O
    `mutualLike` continua opcional no tipo, para a spec de match.
  - Nenhuma dependência nova.
