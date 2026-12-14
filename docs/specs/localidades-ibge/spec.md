# Spec: Estados e cidades do IBGE e a cidade do usuário

## Motivação

Hoje a cidade do usuário é texto livre (`users.city`, até 100 caracteres) e a
lista de estados existe só como constante, repetida no backend
(`BrazilianState`) e no frontend (`brazilian-states.ts`). Com texto livre,
"São Paulo", "sao paulo" e "SP capital" viram cidades diferentes. O filtro de
descoberta por mesma cidade depende de todos usarem o mesmo identificador
para a mesma cidade, e a escolha da cidade precisa ser feita numa lista, não
digitada.

Esta spec cobre:

- as tabelas `states` e `cities`, com os 27 estados e todos os municípios do
  Brasil, identificados pelos códigos do IBGE;
- um script que consulta a API de localidades do IBGE e gera a migration que
  popula essas tabelas;
- as rotas que listam os estados e buscam cidades por nome;
- a ligação de cada usuário a uma cidade (`users.city_id`), no lugar do texto;
- o campo de cidade com busca nos formulários de cadastro do frontend.

**Resultado esperado:** todo usuário tem uma cidade identificada pelo código
do IBGE, escolhida numa lista durante o cadastro, e o banco de todos os
ambientes tem os estados e municípios do IBGE sem que a API dependa do IBGE em
tempo de execução.

## Fora de escopo

| Item | Motivo |
|---|---|
| Trocar a cidade depois do cadastro (edição de perfil) | Terá spec própria, com a tela de perfil |
| Filtro de descoberta por mesma cidade | Entra com a spec de descoberta |
| Coordenadas dos municípios e distância em km | A API de localidades do IBGE não fornece coordenadas. Precisará de outra fonte |
| Regiões, mesorregiões e microrregiões | Nenhuma funcionalidade usa |
| Atualização automática e periódica | Municípios mudam raramente. O script é rodado manualmente quando necessário |
| Limite de requisições por IP nas rotas de busca | A API ainda não tem limite de requisições. Entra com a spec que criar esse mecanismo |
| Converter as cidades em texto dos usuários existentes | Só há contas de teste. Elas são apagadas (RN-21) |

## Regras de negócio

**Fonte dos dados**
- **RN-01**: Os dados vêm da API de localidades do IBGE, versão 1:
  - estados: `GET https://servicodados.ibge.gov.br/api/v1/localidades/estados`,
    usando `id`, `sigla` e `nome`;
  - municípios de um estado:
    `GET https://servicodados.ibge.gov.br/api/v1/localidades/estados/{id}/municipios`,
    usando `id` e `nome`.
- **RN-02**: Só o script de geração consulta o IBGE, e só quando alguém da
  equipe o roda manualmente. A API, os testes, o CI e o deploy nunca fazem
  requisições ao IBGE.
- **RN-03**: O estado de cada município é aquele cujo endpoint o devolveu. O
  script não lê o estado dos campos aninhados da resposta (`microrregiao`,
  `regiao-imediata`), que podem vir nulos para municípios recentes, como
  Boa Esperança do Norte (MT).

**Gravação**
- **RN-04**: Os dados entram no banco por uma migration do Prisma gerada pelo
  script, e são aplicados por `prisma migrate deploy` como qualquer outra
  migration, em todos os ambientes.
- **RN-05**: A chave primária de cada linha é o código do IBGE: 2 dígitos para
  estado e 7 dígitos para município. É uma exceção ao ADR-002 (UUID v7),
  registrada no ADR-008.
- **RN-06**: Os nomes são gravados como o IBGE os devolve, com acentos, hífens
  e apóstrofos (por exemplo, `Olho d'Água do Borges`). O script só remove
  espaços nas pontas.
- **RN-07**: A migration grava as linhas em ordem de código e em comandos
  `INSERT` de no máximo 500 linhas cada.

**Validação**
- **RN-08**: O script interrompe a execução, sai com código diferente de zero
  e não grava nenhum arquivo quando:
  - uma requisição falha, devolve status diferente de 200 ou passa de 30
    segundos;
  - a lista de estados não tem exatamente 27 itens;
  - algum estado não tem municípios;
  - um código de estado ou de município se repete;
  - um campo sai do formato: código de estado com 2 dígitos, sigla com 2
    letras maiúsculas, código de município com 7 dígitos, nome de estado com
    1 a 50 caracteres e nome de município com 1 a 100 caracteres.

  A mensagem de erro lista todos os problemas encontrados e, nas falhas de
  requisição, a URL e o status.

**Atualização**
- **RN-09**: A migration pode ser aplicada sobre tabelas já populadas: um
  código que já existe tem o nome e o estado atualizados
  (`INSERT ... ON DUPLICATE KEY UPDATE`). Uma nova execução do script gera
  uma nova migration. As já commitadas nunca são editadas.
- **RN-10**: A migration nunca apaga estados nem municípios. Um município que
  deixar de vir do IBGE continua no banco.

**Consulta**
- **RN-11**: As tabelas usam o conjunto de caracteres `utf8mb4` com a
  ordenação `utf8mb4_unicode_ci`, a mesma das tabelas existentes. Comparações
  de nome ignoram maiúsculas e acentos (`sao paulo` encontra `São Paulo`).
- **RN-12**: As rotas de localidades são públicas, porque o cadastro acontece
  antes do login. Não exigem sessão nem `X-BookMatch-Client` e só leem dados.
- **RN-13**: A lista de estados traz os 27 estados, em ordem alfabética de
  nome.
- **RN-14**: A busca de cidades exige um termo com 2 a 100 caracteres, contados
  depois de remover os espaços nas pontas. Encontra as cidades cujo nome
  contém o termo em qualquer posição (RN-11). Os caracteres `%` e `_` do termo
  são texto comum, não curingas.
- **RN-15**: A busca aceita um filtro opcional de estado, pela sigla com 2
  letras, em maiúsculas ou minúsculas. Uma sigla com formato válido que não
  existe devolve a lista vazia.
- **RN-16**: A busca devolve no máximo 20 cidades. Primeiro vêm as que começam
  com o termo e depois as que o contêm em outra posição. Dentro de cada grupo,
  a ordem é pelo nome da cidade e depois pela sigla do estado.
- **RN-17**: As respostas das rotas de localidades levam
  `Cache-Control: public, max-age=86400`. Os dados só mudam por migration, e um
  dia de cache é aceitável depois de uma atualização.

**Cidade do usuário**
- **RN-18**: Todo usuário tem uma cidade, guardada em `users.city_id`, que é
  obrigatória e referencia `cities`. As colunas de texto `city` e `state`
  deixam de existir: o estado do usuário é o da sua cidade.
- **RN-19**: O cadastro por e-mail e a conclusão do cadastro pelo Google
  recebem a cidade pelo `cityId`, um número inteiro. Um código que não existe
  em `cities` é recusado com `INVALID_CITY`. O erro `INVALID_STATE` deixa de
  existir.
- **RN-20**: As respostas com os dados da conta (login, consulta da sessão e
  conclusão do cadastro pelo Google) trazem `city: { id, name, uf }` no lugar
  dos textos `city` e `state`.
- **RN-21**: A migration que cria `users.city_id` apaga todos os usuários, com
  seus aceites de termos e códigos de verificação: hoje só existem contas de
  teste. Quem estiver logado perde a sessão: na consulta seguinte,
  `GET /api/auth/session` responde `401` e apaga o cookie, porque o usuário
  da sessão não existe mais (login RN-14).

**Campo de cidade no cadastro (frontend)**
- **RN-22**: Nos dois formulários de cadastro (por e-mail e conclusão pelo
  Google), a pessoa escolhe o estado num select, alimentado por
  `GET /api/states`, e depois a cidade num campo com busca, que consulta
  `GET /api/cities` com o termo digitado e a sigla do estado escolhido.
- **RN-23**: O campo de cidade fica desabilitado até o estado ser escolhido.
  Trocar o estado limpa a cidade escolhida.
- **RN-24**: A busca só é feita com 2 ou mais letras e depois de 300 ms sem
  digitação. Enquanto isso, o campo informa o que falta ou o que está
  acontecendo: "Digite ao menos 2 letras", "Buscando…", "Nenhuma cidade
  encontrada" ou "Não foi possível buscar as cidades".
- **RN-25**: O formulário só aceita uma cidade escolhida da lista. Texto
  digitado sem escolha mostra "Escolha uma cidade da lista." e não envia nada.
  O formulário envia só o `cityId`; o estado serve apenas para filtrar a
  busca.
- **RN-26**: A lista fixa de UFs do frontend (`brazilian-states.ts`) e os
  value objects `BrazilianState` e `City` (texto) do backend são removidos.

## Fluxos

### Fluxo principal: gerar a migration de localidades

1. Alguém da equipe roda `npm run locations:generate-migration` dentro de
   `backend/` (RN-02).
2. O script busca os estados no IBGE (RN-01).
3. Para cada estado, busca os municípios, um estado por vez (RN-01, RN-03).
4. O script valida tudo o que recebeu (RN-08).
5. O script monta o SQL (RN-05, RN-06, RN-07, RN-09) e o grava em
   `prisma/migrations/<AAAAMMDDHHMMSS>_populate_ibge_locations/migration.sql`.
   No terminal, mostra quantos estados e municípios foram gerados.
6. A pessoa aplica a migration localmente com `npm run prisma:migrate` e a
   commita.

2a. Uma requisição falha ou demora mais de 30 segundos: o script mostra a URL
e o status, sai com erro e não grava nada (RN-08).

4a. A validação encontra problemas: o script lista todos eles, sai com erro e
não grava nada (RN-08).

### Fluxo principal: subir um ambiente

1. O serviço `migrate` roda `prisma migrate deploy`, que cria as tabelas, as
   popula e liga os usuários às cidades (RN-04, RN-18, RN-21). O mesmo vale
   para o ambiente local, os testes de integração, o smoke test do CI e a
   VPS.

### Fluxo principal: escolher a cidade no cadastro

1. O formulário carrega os estados com `GET /api/states` (RN-22).
2. A pessoa escolhe o estado, e o campo de cidade é liberado (RN-23).
3. A pessoa digita parte do nome da cidade. Depois de 300 ms sem digitar, o
   frontend chama `GET /api/cities` com o termo e a sigla (RN-22, RN-24).
4. A API valida o termo e a sigla (RN-14, RN-15), busca as cidades (RN-11,
   RN-16) e responde (RN-17).
5. A pessoa escolhe uma das sugestões. O campo mostra o nome da cidade
   (RN-25).
6. Ao enviar, o formulário manda o `cityId` (RN-25). A API confere se a cidade
   existe e grava `users.city_id` (RN-18, RN-19).

2a. A pessoa troca o estado depois de escolher a cidade: a cidade é limpa
(RN-23).

3a. A pessoa digitou menos de 2 letras: nenhuma busca é feita, e o campo
mostra "Digite ao menos 2 letras" (RN-24).

4a. Nenhuma cidade corresponde: a API responde `200` com a lista vazia, e o
campo mostra "Nenhuma cidade encontrada" (RN-24).

5a. A pessoa envia sem escolher uma sugestão: o formulário mostra "Escolha uma
cidade da lista." e não envia nada (RN-25).

6a. O `cityId` não existe: a API responde `422` `INVALID_CITY`, e o erro
aparece no campo de cidade (RN-19).

### Fluxo A: atualizar as localidades

1. Quando o IBGE criar ou renomear municípios, alguém da equipe roda o script
   de novo, que gera uma nova migration.
2. A migration atualiza os nomes dos códigos existentes e insere os códigos
   novos (RN-09). Nada é apagado (RN-10).

## Contrato HTTP

As rotas novas ficam no domínio novo `locations`, com os casos de uso
`list-states` e `search-cities`. São `GET` públicas: não leem nem gravam
cookie e não exigem `X-BookMatch-Client` (RN-12). As rotas de `auth` mudam
só nos campos de cidade. Os erros seguem o formato único do ADR-003
(`statusCode`, `code`, `message`).

### `GET /api/states`

Pública.

Resposta `200`, com `Cache-Control: public, max-age=86400`:

```json
[
  { "id": 12, "uf": "AC", "name": "Acre" },
  { "id": 27, "uf": "AL", "name": "Alagoas" },
  { "id": 16, "uf": "AP", "name": "Amapá" }
]
```

A lista tem sempre os 27 estados, em ordem de nome (RN-13). A rota não tem
erros próprios.

### `GET /api/cities?search=<termo>&state=<UF>`

Pública. Parâmetros de query:

| Parâmetro | Obrigatório | Formato |
|---|---|---|
| `search` | Sim | 2 a 100 caracteres, sem contar os espaços nas pontas (RN-14) |
| `state` | Não | Sigla com 2 letras, maiúsculas ou minúsculas (RN-15) |

Exemplo: `GET /api/cities?search=camp&state=SP`

Resposta `200`, com `Cache-Control: public, max-age=86400` (trecho):

```json
[
  { "id": 3509502, "name": "Campinas", "uf": "SP" },
  { "id": 3509700, "name": "Campos do Jordão", "uf": "SP" }
]
```

No máximo 20 cidades, ordenadas pela RN-16. Sem resultados, a resposta é `200`
com `[]`.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `search` ausente, com menos de 2 ou mais de 100 caracteres (RN-14) |
| 422 | `VALIDATION_ERROR` | `state` fora do formato de 2 letras (RN-15) |

### `POST /api/auth/sign-up` (alterada)

O corpo troca `city` e `state` por `cityId` (RN-19):

```json
{
  "name": "Ana Souza",
  "email": "ana@exemplo.com",
  "password": "Senha@1234",
  "cityId": 3550308,
  "acceptedTerms": true
}
```

A resposta não muda.

| Status | `code` | Quando |
|---|---|---|
| 422 | `VALIDATION_ERROR` | `cityId` ausente ou que não é número inteiro |
| 422 | `INVALID_CITY` | `cityId` que não existe em `cities` (RN-19) |

O erro `INVALID_STATE` deixa de existir. Os demais erros não mudam.

### `POST /api/auth/google/sign-up` (alterada)

O corpo troca `city` e `state` por `cityId`, com os mesmos erros da rota
acima (RN-19):

```json
{ "name": "Ana Souza", "cityId": 3550308, "acceptedTerms": true }
```

A resposta segue o formato da conta abaixo (RN-20).

### Dados da conta nas respostas (alterados)

`POST /api/auth/sign-in`, `GET /api/auth/session` e
`POST /api/auth/google/sign-up` passam a responder (RN-20):

```json
{
  "id": "0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f10",
  "name": "Ana Souza",
  "email": "ana@exemplo.com",
  "city": { "id": 3550308, "name": "São Paulo", "uf": "SP" }
}
```

O campo `state` sai da resposta. Cookies, headers e erros não mudam.

### Documentação a atualizar

- `frontend/docs/contrato-api.md`: seção nova "Localidades (`locations`)",
  com as duas rotas, e os campos de cidade das rotas de `auth`.
- Swagger: as rotas novas, com a tag `locations`, e os DTOs de `auth`.
- `docs/modelos-tabelas.md`: tabelas `states` e `cities` e a coluna
  `users.city_id`, no diagrama, no schema e na seção de tabelas.
- `backend/README.md`: como e quando rodar `npm run locations:generate-migration`.
- `backend/docs/adr/008-localidades-com-codigos-do-ibge.md`: novo ADR com a
  exceção ao ADR-002 e a escolha de popular as tabelas por migration.
- `backend/docs/adr/009-dominio-locations.md`: novo ADR com a criação do
  domínio `locations` e a leitura de `cities` pelo domínio `auth`, exigido
  pelo `ARCHITECTURE.md`.
- `backend/docs/adr/README.md`: os dois ADRs novos no índice.

## Critérios de aceite

| ID | Dado | Quando | Então | Regra |
|---|---|---|---|---|
| CA-01 | Respostas do IBGE válidas, simuladas no teste | O script roda | A migration é gravada com todos os estados e municípios, em ordem de código | RN-01, RN-04, RN-07 |
| CA-02 | Um município chamado `Olho d'Água do Borges` | A migration é gerada e aplicada | O nome lido do banco é idêntico ao do IBGE | RN-06 |
| CA-03 | Um município cujo `microrregiao` vem nulo | O script roda | O município fica ligado ao estado cujo endpoint o devolveu | RN-03 |
| CA-04 | A requisição dos municípios de um estado falha ou passa de 30 segundos | O script roda | Sai com erro, mostra a URL e não grava arquivo | RN-08 |
| CA-05 | A lista de estados com 26 itens | O script roda | Sai com erro e não grava arquivo | RN-08 |
| CA-06 | Um estado sem municípios | O script roda | Sai com erro e não grava arquivo | RN-08 |
| CA-07 | Um código de município repetido | O script roda | Sai com erro e não grava arquivo | RN-08 |
| CA-08 | Um código, uma sigla ou um nome fora do formato | O script roda | Sai com erro, lista todos os problemas e não grava arquivo | RN-08 |
| CA-09 | Mais de 500 municípios | O SQL é montado | Nenhum `INSERT` tem mais de 500 linhas | RN-07 |
| CA-10 | Um banco com as migrations aplicadas | As tabelas são consultadas | Há 27 estados, todo estado tem pelo menos um município e São Paulo (`3550308`) está ligado a SP (`35`) | RN-04, RN-05 |
| CA-11 | Tabelas populadas, com um município de nome antigo e outro que não vem mais do IBGE | Uma nova migration gerada é aplicada | O nome antigo é atualizado, o município ausente continua no banco e os novos são inseridos | RN-09, RN-10 |
| CA-12 | A suíte de testes e o deploy | Eles rodam | Nenhuma requisição é feita ao IBGE | RN-02 |
| CA-13 | Nenhum cookie nem `X-BookMatch-Client` | Chama `GET /api/states` e `GET /api/cities?search=camp` | As duas respondem `200` | RN-12 |
| CA-14 | Tabelas populadas | Chama `GET /api/states` | `200` com 27 estados em ordem de nome, cada um com `id`, `uf` e `name`, e `Cache-Control: public, max-age=86400` | RN-13, RN-17 |
| CA-15 | Tabelas populadas | Chama `GET /api/cities?search=sao paulo` | A lista inclui `{ "id": 3550308, "name": "São Paulo", "uf": "SP" }` | RN-11, RN-14 |
| CA-16 | Tabelas populadas | Chama `GET /api/cities?search=paulo` | Cidades que começam com "Paulo" vêm antes de "São Paulo" | RN-16 |
| CA-17 | Mais de 20 cidades contêm o termo `sa` | Chama `GET /api/cities?search=sa` | A lista tem exatamente 20 cidades | RN-16 |
| CA-18 | Tabelas populadas | Chama `GET /api/cities?search=bom jesus&state=rs` | Só aparecem cidades do RS | RN-15 |
| CA-19 | Tabelas populadas | Chama `GET /api/cities?search=bom jesus&state=XX` | `200` com `[]` | RN-15 |
| CA-20 | `search` ausente, com 1 caractere (`a` ou `" a "`) ou com 101 caracteres | Chama `GET /api/cities` | `422` `VALIDATION_ERROR` | RN-14 |
| CA-21 | `state` com `S1`, `S` ou `SPA` | Chama `GET /api/cities?search=camp&state=<valor>` | `422` `VALIDATION_ERROR` | RN-15 |
| CA-22 | Tabelas populadas | Chama `GET /api/cities?search=%25%25` (o termo `%%`) | `200` com `[]` | RN-14 |
| CA-23 | Nenhuma cidade contém o termo | Chama `GET /api/cities?search=xyzw` | `200` com `[]` | RN-14 |
| CA-24 | Um `cityId` que existe | Faz o cadastro por e-mail | `201`, e o usuário é gravado com esse `city_id` | RN-18, RN-19 |
| CA-25 | O `cityId` `9999999`, que não existe | Faz o cadastro por e-mail ou pelo Google | `422` `INVALID_CITY` e nada é gravado | RN-19 |
| CA-26 | `cityId` ausente, texto (`"3550308"`) ou decimal | Faz o cadastro por e-mail ou pelo Google | `422` `VALIDATION_ERROR` | RN-19 |
| CA-27 | Um cadastro pelo Google iniciado e um `cityId` que existe | Conclui o cadastro | `200` com `city: { id, name, uf }` e sem `state` | RN-19, RN-20 |
| CA-28 | Uma conta ativa | Faz login e consulta a sessão | As duas respostas trazem `city: { id, name, uf }` e não trazem `state` | RN-20 |
| CA-29 | Um banco com usuários, aceites e códigos | A migration que cria `users.city_id` é aplicada | As três tabelas ficam vazias, `users.city_id` existe e as colunas `city` e `state` não existem | RN-18, RN-21 |
| CA-30 | O cookie de sessão de um usuário apagado | Consulta `GET /api/auth/session` | `401` `UNAUTHENTICATED`, e a resposta apaga o cookie | RN-21 |
| CA-31 | O formulário de cadastro aberto, sem estado escolhido | A pessoa olha o campo de cidade | O campo está desabilitado | RN-23 |
| CA-32 | O estado SP escolhido | A pessoa digita `camp` | Depois de 300 ms, aparecem só cidades de SP que contêm "camp" | RN-22, RN-24 |
| CA-33 | O estado SP escolhido | A pessoa digita uma letra | Nenhuma busca é feita, e o campo mostra "Digite ao menos 2 letras" | RN-24 |
| CA-34 | Uma cidade escolhida | A pessoa troca o estado | A cidade é limpa | RN-23 |
| CA-35 | Um texto digitado sem escolher sugestão | A pessoa envia o formulário | Aparece "Escolha uma cidade da lista." e nada é enviado | RN-25 |
| CA-36 | Uma cidade escolhida | A pessoa envia o formulário | O corpo enviado tem `cityId` e não tem `city` nem `state` | RN-25 |

## Modelo de dados

**Estado atual:** existem as tabelas `users`, `terms_acceptances` e
`verification_codes`. Os detalhes estão em `docs/modelos-tabelas.md`. A
cidade do usuário é texto (`users.city`, `users.state`), e não há tabela de
estados nem de cidades.

**O que esta spec cria ou altera:**

```prisma
model State {
  id     Int    @id @db.UnsignedTinyInt
  uf     String @unique @db.Char(2)
  name   String @db.VarChar(50)
  cities City[]

  @@map("states")
}

model City {
  id      Int    @id @db.UnsignedInt
  name    String @db.VarChar(100)
  stateId Int    @map("state_id") @db.UnsignedTinyInt

  state State  @relation(fields: [stateId], references: [id])
  users User[]

  @@index([stateId, name])
  @@map("cities")
}

model User {
  // ...demais campos sem mudança; saem `city` e `state`.
  cityId Int  @map("city_id") @db.UnsignedInt
  city   City @relation(fields: [cityId], references: [id])
}
```

| Tabela | Coluna | Regra |
|---|---|---|
| `states` | `id` | Código do IBGE com 2 dígitos (RN-05) |
| `states` | `uf` | Sigla em maiúsculas, única (RN-08) |
| `cities` | `id` | Código do IBGE com 7 dígitos (RN-05) |
| `cities` | `name` | Nome como o IBGE devolve (RN-06) |
| `cities` | `state_id` | Estado cujo endpoint devolveu o município (RN-03) |
| `users` | `city_id` | Cidade do usuário, obrigatória (RN-18) |

- Um estado tem **um ou mais** municípios, e um município tem **zero ou mais**
  usuários. As relações impedem apagar um estado com municípios ou um
  município com usuários.
- O índice `(state_id, name)` atende a busca com filtro de estado. A busca
  sem estado percorre a tabela inteira, o que é aceitável com cerca de 5.570
  linhas.
- `states` e `cities` não têm `created_at` nem `updated_at`: são dados de
  referência, e o histórico de mudanças fica nas migrations.

**Migrations, nesta ordem:**

1. `create_ibge_locations`: cria `states` e `cities`, a partir do schema
   (`npx prisma migrate dev --name create_ibge_locations`, sem `db push`).
2. `populate_ibge_locations`: gerada pelo script (Fluxo principal: gerar a
   migration de localidades).
3. `link_users_to_cities`: apaga códigos, aceites e usuários (RN-21), remove
   `users.city` e `users.state` e cria `users.city_id` com a chave
   estrangeira (RN-18). É escrita à mão, porque o Prisma não gera o `DELETE`.

**Organização do código:**

- As rotas ficam no domínio novo `src/locations`, com os casos de uso
  `list-states` e `search-cities`, um gateway na camada `application` e a
  implementação Prisma em `infra`, como manda o `ARCHITECTURE.md`. O filtro
  por nome usa SQL parametrizado, com os curingas do `LIKE` escapados
  (RN-14). A ordenação e o limite da RN-16 ficam no caso de uso
  `search-cities`, para serem testados sem banco.
- O domínio `auth` não importa código de `locations`. Os casos de uso de
  cadastro pedem a cidade pelo próprio gateway (`findCityById`), e o
  adaptador Prisma de `auth` lê a tabela `cities`. Essa colaboração é
  registrada no ADR-009.
- O script fica em `backend/scripts/ibge/` e roda direto com o Node, que já
  executa TypeScript nas versões exigidas pelo projeto. A montagem do SQL fica
  separada das requisições, para ser testada sem rede. O Vitest passa a
  incluir `scripts/**/*.spec.ts`, o lint passa a cobrir `scripts/` e o teste
  de integração das tabelas fica em `test/`.
- O `resetDatabase` dos testes de integração preserva `states` e `cities`,
  que são populadas pelas migrations e não pelos testes.
- No frontend, as chamadas de estados e cidades ficam em `features/auth/api`
  e os campos de estado e cidade num componente de `features/auth/components`,
  porque as duas telas de cadastro os usam. O campo de cidade usa o
  `Combobox` do Base UI, já instalado, pelo `FormField`.
- Nenhuma dependência nova.
