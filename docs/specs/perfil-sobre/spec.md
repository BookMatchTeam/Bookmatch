# Spec: Sobre mim, gêneros e pop-up de completar o perfil

## Motivação

A aba Sobre da tela Meu perfil mostra "Sobre mim" e "Gêneros que eu curto"
com dados de exemplo: nenhuma tela pergunta isso à pessoa, a API não guarda
e o banco não tem onde guardar. A foto de perfil, por sua vez, só pode ser
escolhida no pop-up obrigatório do cadastro pelo Google (foto-perfil RN-19 a
RN-22). Quem cria conta por e-mail e senha nunca tem como escolher uma foto, e
o pop-up obrigatório mistura o que é obrigatório (cidade e termos) com o que é
opcional (foto).

Esta spec cobre o backend e o frontend:

- a tabela de gêneros, com uma lista inicial, e os gêneros de cada usuário;
- o texto "Sobre mim" de cada usuário;
- um pop-up opcional, "Complete seu perfil", com foto, "Sobre mim" e
  gêneros, mostrado uma única vez a cada conta, nos dois tipos de cadastro;
- a saída da foto do pop-up obrigatório do cadastro pelo Google;
- a aba Sobre com os dados reais e textos para quando a pessoa não preencheu;
- as telas de Ajustes para trocar a foto e o nome e para editar "Sobre mim" e
  gêneros.

**Resultado esperado:** toda conta nova, pelo Google ou por e-mail, é
convidada uma vez a pôr foto, "Sobre mim" e gêneros; quem pular vê no perfil
um convite para preencher e pode fazer isso, e trocar o nome, a qualquer
momento em Ajustes.

## Fora de escopo

| Item | Motivo |
|---|---|
| Remover a foto (voltar às iniciais) | Não é necessário agora. A pessoa pode trocar a foto |
| Perfil de outra pessoa | Ainda não há tela que mostre o perfil de outro usuário |
| Gênero "favorito" com destaque | Os dados de exemplo destacam alguns gêneros. Todos os gêneros escolhidos ficam iguais |
| Gêneros nos livros e no Descobrir | A tabela de gêneros já serve para isso, mas a associação terá spec própria |
| Gêneros criados pela pessoa | A lista é fixa (RN-04) |
| Estatísticas, Quero ler, avaliações e preferências do perfil | Continuam com dados de exemplo |
| Usar a foto da conta Google | A foto do Google continua ignorada (login-google, Fora de escopo) |

## Regras de negócio

**Domínio**
- **RN-01**: "Sobre mim", gêneros e o controle do pop-up pertencem ao domínio
  `profiles` (ADR-011). "Sobre mim" e a data do pop-up são colunas de `users`,
  como a foto. Os gêneros não ficam em `users`: a relação entre usuários e
  gêneros é de muitos para muitos e fica na tabela intermediária
  `user_genres`, com uma linha por par usuário e gênero. O `profiles` é o
  único que grava essas colunas e as tabelas `genres` e `user_genres`. O
  `auth` só lê `users.profile_prompt_seen_at` para a sessão (RN-12). O nome
  continua no `auth` (RN-25).

**Gêneros**
- **RN-02**: Os gêneros ficam na tabela `genres`, com um id fixo em texto
  (slug) e o nome que aparece na tela. A lista é criada pela migration:

  | `id` | `name` |
  |---|---|
  | `autoajuda` | Autoajuda |
  | `biografias` | Biografias e memórias |
  | `classicos` | Clássicos |
  | `fantasia` | Fantasia |
  | `ficcao-cientifica` | Ficção científica |
  | `hqs-mangas` | HQs e mangás |
  | `infantojuvenil` | Infantojuvenil |
  | `nao-ficcao` | Não ficção |
  | `poesia` | Poesia |
  | `romance` | Romance |
  | `suspense-misterio` | Suspense e mistério |
  | `terror` | Terror |
- **RN-03**: A lista de gêneros e os gêneros de um usuário são sempre
  devolvidos em ordem alfabética pelo nome.
- **RN-04**: A pessoa escolhe de 0 a 5 gêneros da lista, sem repetir. Não dá
  para criar gênero novo.

**Sobre mim**
- **RN-05**: "Sobre mim" é um texto livre de até 300 caracteres, contados
  depois de tirar os espaços do começo e do fim, por ponto de código Unicode
  (como no nome: `📚` conta como um caractere). Quebras de linha são aceitas.
- **RN-06**: Um texto vazio ou só com espaços é guardado como "não
  preenchido" (`NULL`).

**Gravação**
- **RN-07**: "Sobre mim" e gêneros são gravados juntos, numa única requisição
  que substitui os dois: os gêneros enviados passam a ser exatamente os do
  usuário, e a lista vazia tira todos.
- **RN-08**: Se algum id de gênero não existir, nada é gravado.
- **RN-09**: A gravação e a leitura valem só para o usuário da sessão. Se a
  conta da sessão não existir mais, a resposta é `401` `UNAUTHENTICATED`.
- **RN-10**: As rotas de leitura e gravação exigem sessão válida. As rotas
  que gravam (`PUT` e `POST`) também exigem `X-BookMatch-Client: web` e
  `Origin` permitido (`403` `CSRF_CHECK_FAILED`).

**Pop-up "Complete seu perfil"**
- **RN-11**: O pop-up aparece uma única vez por conta: no primeiro acesso à
  área logada depois de criar a conta, pelo Google ou por e-mail. Contas
  criadas antes desta spec também o veem uma vez, no próximo acesso.
- **RN-12**: O banco guarda em `users.profile_prompt_seen_at` quando o pop-up
  foi mostrado. A sessão traz `profilePromptPending`, que é `true` enquanto
  essa coluna for `NULL`.
- **RN-13**: O pop-up conta como visto assim que abre: o frontend avisa a API
  ao mostrá-lo, e não ao fechá-lo. Se a pessoa recarregar a página com o
  pop-up aberto, ele não volta. Avisar de novo não muda a data já gravada.
- **RN-14**: O pop-up só abre com o cadastro concluído. No cadastro pelo
  Google, ele aparece depois do pop-up obrigatório.
- **RN-15**: O pop-up tem foto, "Sobre mim" e gêneros, todos opcionais. Ele
  fecha pelo botão "Agora não", pelo X, por Esc e por clique fora. Enquanto
  mostra "Salvando…", essas formas de fechamento ficam bloqueadas até o
  envio terminar; se falhar, a pessoa pode corrigir, tentar novamente ou fechar.
- **RN-16**: O botão "Salvar" só fica ativo com pelo menos uma das três
  coisas preenchida. Ao salvar, o frontend envia a foto, se houver
  (`PUT /api/me/profile-photo`, foto-perfil), e depois "Sobre mim" e gêneros,
  se houver algum dos dois (`PUT /api/me/profile`). O botão mostra
  "Salvando…" até terminar.
- **RN-17**: Se um dos envios falhar, o pop-up continua aberto, mostra a
  mensagem de erro e mantém o que foi preenchido. O que já foi salvo não é
  enviado de novo ao tentar outra vez. Fechar o pop-up depois de um erro
  descarta o que não foi salvo.
- **RN-18**: A foto do pop-up usa o tratamento de hoje: redução no navegador
  (foto-perfil RN-19) e a mensagem para foto que o navegador não lê
  (foto-perfil RN-20).

**Pop-up obrigatório do cadastro pelo Google**
- **RN-19**: O pop-up obrigatório perde a foto: fica só com o nome (quando o
  do Google não é aceito), UF, cidade e termos. O aviso de conclusão deixa de
  falar da foto. As regras RN-19 a RN-22 de foto-perfil deixam de valer para
  esse pop-up e passam a valer para o pop-up desta spec (RN-16 a RN-18).

**Tela Meu perfil, aba Sobre**
- **RN-20**: A aba Sobre mostra o "Sobre mim" e os gêneros do usuário vindos
  da API. As outras seções continuam com dados de exemplo.
- **RN-21**: Sem "Sobre mim", a seção mostra "Você ainda não contou nada
  sobre você." e o botão "Adicionar". Sem gêneros, a seção mostra "Você ainda
  não escolheu nenhum gênero." e o botão "Escolher". Preenchidas, as duas
  seções mostram o botão "Editar". Os três botões levam à tela "Sobre mim e
  gêneros" de Ajustes.

**Ajustes**
- **RN-22**: Em Ajustes, a linha "Foto e nome" abre a tela "Foto e nome", que
  mostra a foto atual (ou as iniciais) e o nome atual. A pessoa pode escolher
  outra foto, mudar o nome ou as duas coisas. "Salvar" só fica ativo com
  alguma mudança e envia primeiro a foto, se mudou
  (`PUT /api/me/profile-photo`), e depois o nome, se mudou
  (`PUT /api/me/name`). Com sucesso, volta para Ajustes. Se um envio falhar,
  a tela segue o mesmo comportamento do pop-up (RN-17).
- **RN-23**: A linha "Sobre mim e gêneros" abre a tela de edição, com o
  "Sobre mim" e os gêneros atuais. Salvar envia `PUT /api/me/profile` e volta
  ao perfil.
- **RN-24**: O campo "Sobre mim" mostra a contagem de caracteres
  (`120/300`). A lista de gêneros mostra todos os gêneros como opções de
  marcar. Com 5 marcados, os outros ficam desativados.

**Nome**
- **RN-25**: O nome pertence ao domínio `auth`, dono da conta e do
  `PersonName`, e a troca de nome é um caso de uso do `auth`. O nome segue a
  regra do cadastro: obrigatório, de 2 a 100 caracteres depois de tirar os
  espaços das pontas (criar-conta RN-01). Vale para contas criadas por e-mail
  e pelo Google.
- **RN-26**: Com o nome trocado, a API responde com os dados da sessão, e o
  frontend atualiza o cache da sessão: o cabeçalho, as iniciais do avatar e o
  perfil passam a mostrar o nome novo. Ao trocar, a API registra no log
  `account_name_changed` com o `userId`, sem o nome.

## Fluxos

### Fluxo principal: conta nova completa o perfil

1. A pessoa conclui o cadastro: pelo Google, no pop-up obrigatório já sem
   foto (RN-19), ou por e-mail, confirmando o código e entrando com a senha.
2. A sessão chega com `profilePromptPending: true` (RN-12).
3. A área logada abre o pop-up "Complete seu perfil" e envia
   `POST /api/me/profile-prompt/seen` (RN-11, RN-13, RN-14).
4. O frontend busca a lista de gêneros (`GET /api/genres`, RN-03).
5. A pessoa escolhe uma foto, escreve o "Sobre mim" e marca até 5 gêneros
   (RN-04, RN-05, RN-15, RN-18).
6. A pessoa toca em "Salvar". O frontend envia a foto e depois
   `PUT /api/me/profile` (RN-07, RN-16).
7. O pop-up fecha. O avatar mostra a foto e a aba Sobre mostra o texto e os
   gêneros (RN-20).

### Fluxo A: a pessoa pula

5a. A pessoa toca em "Agora não", no X, aperta Esc ou clica fora. O pop-up
fecha sem enviar nada além do aviso do passo 3 (RN-15). Ele não volta nos
próximos acessos (RN-11).

5b. Na aba Sobre, as seções mostram os convites "Adicionar" e "Escolher"
(RN-21).

### Fluxo B: um envio falha

6a. A foto é recusada ou a gravação de "Sobre mim" e gêneros falha: o pop-up
continua aberto com a mensagem de erro e o que foi preenchido (RN-17).

6b. A pessoa toca em "Salvar" de novo: o frontend envia só o que ainda não foi
salvo (RN-17).

### Fluxo C: o aviso de "visto" falha

3c. `POST /api/me/profile-prompt/seen` falha: o pop-up continua aberto
normalmente. Como a coluna segue `NULL`, ele pode aparecer de novo no próximo
acesso (RN-12, RN-13).

### Fluxo principal: editar depois em Ajustes

1. Na aba Sobre, a pessoa toca em "Adicionar", "Escolher" ou "Editar", ou abre
   Ajustes > "Sobre mim e gêneros" (RN-21, RN-23).
2. A tela carrega o perfil (`GET /api/me/profile`) e a lista de gêneros.
3. A pessoa edita o texto e os gêneros (RN-04, RN-05, RN-24) e salva.
4. A API grava os dois juntos (RN-07) e o app volta ao perfil, com a aba Sobre
   atualizada.

3a. Um gênero não existe mais ou o texto passa do limite: a API responde com
erro, nada é gravado (RN-08) e a tela mostra a mensagem.

### Fluxo principal: trocar a foto e o nome em Ajustes

1. Em Ajustes, a pessoa abre "Foto e nome" (RN-22).
2. Escolhe uma foto, que é reduzida no navegador (RN-18), e muda o nome.
3. A pessoa salva. O frontend envia a foto e depois o nome (RN-22).
4. A API troca a foto (foto-perfil RN-09) e o nome (RN-25), e o app volta
   para Ajustes, com o avatar e o nome novos (RN-26).

2a. A pessoa só muda o nome: o frontend envia só `PUT /api/me/name` (RN-22).

4a. O nome tem menos de 2 ou mais de 100 caracteres: `422` `INVALID_NAME`, o
nome não muda e a tela mostra o erro no campo (RN-25).

## Contrato HTTP

Rotas no domínio `profiles`, exceto `PUT /api/me/name`, do `auth`. Os erros seguem o formato único do ADR-003
(`statusCode`, `code`, `message`). O `PUT /api/me/profile-photo` não muda
(foto-perfil).

### `GET /api/genres`

Exige o cookie `bookmatch_session` (RN-10).

Resposta `200`, em ordem alfabética pelo nome (RN-03):

```json
[
  { "id": "autoajuda", "name": "Autoajuda" },
  { "id": "biografias", "name": "Biografias e memórias" }
]
```

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sem sessão ou sessão inválida (RN-10) |

### `GET /api/me/profile`

Exige o cookie `bookmatch_session` (RN-10).

Resposta `200`, com `Cache-Control: no-store`. `bio` é `null` quando não foi
preenchido (RN-06). `genres` vem em ordem alfabética pelo nome (RN-03):

```json
{
  "bio": "Leio no metrô e adoro clássicos brasileiros.",
  "genres": [
    { "id": "classicos", "name": "Clássicos" },
    { "id": "poesia", "name": "Poesia" }
  ]
}
```

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sem sessão, sessão inválida ou conta que não existe mais (RN-09, RN-10) |

### `PUT /api/me/profile`

Exige o cookie `bookmatch_session`, `X-BookMatch-Client: web` e `Origin`
permitido (RN-10). Substitui "Sobre mim" e gêneros (RN-07):

```json
{
  "bio": "Leio no metrô e adoro clássicos brasileiros.",
  "genreIds": ["classicos", "poesia"]
}
```

| Campo | Tipo | Regra |
|---|---|---|
| `bio` | texto ou `null` | Obrigatório. Até 300 caracteres depois de tirar os espaços das pontas; vazio vira `null` (RN-05, RN-06) |
| `genreIds` | lista de textos | Obrigatório. De 0 a 5 ids, sem repetir (RN-04) |

Resposta `200`, com `Cache-Control: no-store` e o mesmo corpo do
`GET /api/me/profile`.

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sem sessão, sessão inválida ou conta que não existe mais (RN-09, RN-10) |
| 403 | `CSRF_CHECK_FAILED` | Sem `X-BookMatch-Client` ou com `Origin` fora da lista (RN-10) |
| 422 | `VALIDATION_ERROR` | Campo ausente ou de tipo errado, `bio` acima de 300 caracteres, mais de 5 gêneros ou id repetido (RN-04, RN-05) |
| 422 | `GENRE_NOT_FOUND` | Algum id de gênero não existe (RN-08) |

### `POST /api/me/profile-prompt/seen`

Exige o cookie `bookmatch_session`, `X-BookMatch-Client: web` e `Origin`
permitido (RN-10). Sem corpo.

Resposta `204`. Grava `users.profile_prompt_seen_at` se ainda for `NULL`; se
já tiver data, não muda nada (RN-13).

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sem sessão, sessão inválida ou conta que não existe mais (RN-09, RN-10) |
| 403 | `CSRF_CHECK_FAILED` | Sem `X-BookMatch-Client` ou com `Origin` fora da lista (RN-10) |

### `PUT /api/me/name`

Rota do domínio `auth` (RN-25). Exige o cookie `bookmatch_session`,
`X-BookMatch-Client: web` e `Origin` permitido (RN-10).

```json
{ "name": "Ana Souza Lima" }
```

| Campo | Tipo | Regra |
|---|---|---|
| `name` | texto | Obrigatório. De 2 a 100 caracteres depois de tirar os espaços das pontas (RN-25) |

Resposta `200`, com `Cache-Control: no-store` e os dados da sessão, no mesmo
formato de `GET /api/auth/session` (RN-26).

| Status | `code` | Quando |
|---|---|---|
| 401 | `UNAUTHENTICATED` | Sem sessão, sessão inválida ou conta que não existe mais (RN-09, RN-10) |
| 403 | `CSRF_CHECK_FAILED` | Sem `X-BookMatch-Client` ou com `Origin` fora da lista (RN-10) |
| 422 | `VALIDATION_ERROR` | `name` ausente ou de tipo errado |
| 422 | `INVALID_NAME` | Nome com menos de 2 ou mais de 100 caracteres (RN-25) |

### Rotas que mudam

`GET /api/auth/session`, `POST /api/auth/sign-in` e
`POST /api/auth/google/sign-up` passam a trazer `profilePromptPending` nos
dados da conta (RN-12):

```json
{
  "id": "0193a3b2-7c4e-7a1d-9f00-2b6c1d8e4f10",
  "name": "Ana Souza",
  "email": "ana@exemplo.com",
  "city": { "id": 3550308, "name": "São Paulo", "uf": "SP" },
  "photoUrl": null,
  "profilePromptPending": true
}
```

### Documentação a atualizar

- `frontend/docs/contrato-api.md`: as três rotas novas na seção "Perfil
  (`profiles`)", a `GET /api/genres`, a `PUT /api/me/name` na seção "Sessão
  (`auth`)" e `profilePromptPending` nas respostas da sessão.
- Swagger: as rotas novas e `profilePromptPending` no `SessionResponseDto`.
- `docs/modelos-tabelas.md`: tabelas `genres` e `user_genres` e as colunas
  `bio` e `profile_prompt_seen_at` em `users`.
- `backend/docs/adr/011-dominio-profiles.md`: o `profiles` passa a gravar
  também `bio`, `profile_prompt_seen_at`, `genres` e `user_genres`, ainda em
  `users`, sem tabela própria de perfil; os gêneros usam slug como id, em vez
  de UUID v7 (ADR-002), por serem uma lista fixa criada pela migration.
- `docs/specs/foto-perfil/spec.md`: as RN-19 a RN-22 passam a apontar para
  esta spec (RN-19).

## Critérios de aceite

| ID | Dado | Quando | Então | Regra |
|---|---|---|---|---|
| CA-01 | Banco com a migration aplicada | Consulta `GET /api/genres` | `200` com os 12 gêneros da RN-02, em ordem alfabética pelo nome | RN-02, RN-03 |
| CA-02 | Usuário sem "Sobre mim" e sem gêneros | Consulta `GET /api/me/profile` | `200` com `bio: null` e `genres: []` | RN-06, RN-20 |
| CA-03 | Usuário com sessão | Envia `bio` e 3 `genreIds` válidos | `200` com o texto e os 3 gêneros em ordem alfabética; a consulta seguinte devolve o mesmo | RN-03, RN-07 |
| CA-04 | Usuário com 3 gêneros | Envia `genreIds: []` | `200` e o usuário fica sem gêneros | RN-07 |
| CA-05 | Usuário com sessão | Envia `bio` com 301 caracteres, 6 gêneros ou um id repetido | `422` `VALIDATION_ERROR` e nada muda | RN-04, RN-05 |
| CA-06 | Usuário com sessão | Envia `bio` com 300 caracteres e espaços nas pontas | `200` e o texto é gravado sem os espaços das pontas | RN-05 |
| CA-07 | Usuário com sessão | Envia `bio: "   "` | `200` com `bio: null` | RN-06 |
| CA-08 | Usuário com sessão | Envia um id de gênero que não existe | `422` `GENRE_NOT_FOUND` e nem o texto nem os gêneros mudam | RN-08 |
| CA-09 | Sessão de uma conta que não existe mais | Consulta ou grava o perfil, ou avisa que viu o pop-up | `401` `UNAUTHENTICATED` | RN-09 |
| CA-10 | Sem sessão | Chama qualquer rota desta spec | `401` `UNAUTHENTICATED` | RN-10 |
| CA-11 | Com sessão, sem `X-BookMatch-Client` | Envia `PUT /api/me/profile` ou `POST /api/me/profile-prompt/seen` | `403` `CSRF_CHECK_FAILED` | RN-10 |
| CA-12 | Conta nova, pelo Google ou por e-mail | Consulta a sessão | `profilePromptPending: true` | RN-11, RN-12 |
| CA-13 | Conta criada antes desta spec | Consulta a sessão depois da migration | `profilePromptPending: true` | RN-11 |
| CA-14 | Usuário que ainda não viu o pop-up | Envia `POST /api/me/profile-prompt/seen` duas vezes | `204` nas duas; a data gravada é a da primeira; a sessão passa a trazer `profilePromptPending: false` | RN-12, RN-13 |
| CA-15 | Frontend: sessão com `profilePromptPending: true` | A área logada aparece | O pop-up "Complete seu perfil" abre e o frontend envia o aviso de visto | RN-11, RN-13 |
| CA-16 | Frontend: cadastro pelo Google em andamento | O pop-up obrigatório aparece | Ele não tem foto; o pop-up opcional só abre depois de concluir o cadastro | RN-14, RN-19 |
| CA-17 | Frontend: pop-up opcional aberto, sem envio em andamento | A pessoa toca em "Agora não", no X, aperta Esc ou clica fora | O pop-up fecha e não volta ao recarregar a página nem ao entrar de novo | RN-11, RN-13, RN-15 |
| CA-18 | Frontend: pop-up opcional sem nada preenchido | Aparece | "Salvar" fica desativado | RN-16 |
| CA-19 | Frontend: pop-up com foto, texto e gêneros | A pessoa salva | O frontend envia a foto e depois o perfil; o pop-up fecha; o avatar mostra a foto e a aba Sobre mostra texto e gêneros | RN-16, RN-20 |
| CA-20 | Frontend: pop-up com foto e texto, e a API recusa a foto | A pessoa salva | O pop-up continua aberto com a mensagem de erro e com o que foi preenchido | RN-17 |
| CA-21 | Frontend: a foto foi salva e o perfil falhou | A pessoa salva de novo | Só `PUT /api/me/profile` é enviado | RN-17 |
| CA-22 | Frontend: 5 gêneros marcados | A lista aparece | Os outros gêneros ficam desativados | RN-04, RN-24 |
| CA-23 | Frontend: usuário sem "Sobre mim" e sem gêneros | Abre a aba Sobre | Aparecem "Você ainda não contou nada sobre você." com "Adicionar" e "Você ainda não escolheu nenhum gênero." com "Escolher" | RN-21 |
| CA-24 | Frontend: aba Sobre | A pessoa toca em "Adicionar", "Escolher" ou "Editar" | Abre a tela "Sobre mim e gêneros" de Ajustes com os dados atuais | RN-21, RN-23 |
| CA-25 | Frontend: tela "Sobre mim e gêneros" | A pessoa salva | O app volta ao perfil com a aba Sobre atualizada | RN-23 |
| CA-26 | Frontend: Ajustes | A pessoa abre "Foto e nome", escolhe uma foto e salva | O avatar passa a mostrar a foto nova | RN-22 |
| CA-27 | Frontend: campo "Sobre mim" | A pessoa digita | A contagem `n/300` acompanha o texto | RN-24 |
| CA-28 | Usuário com sessão | Envia `PUT /api/me/name` com `"  Ana Lima  "` | `200` com os dados da sessão e `name: "Ana Lima"`; o log registra `account_name_changed` sem o nome | RN-25, RN-26 |
| CA-29 | Usuário com sessão | Envia o nome `" A "` ou com 101 caracteres | `422` `INVALID_NAME` e o nome não muda | RN-25 |
| CA-30 | Conta criada pelo Google | Troca o nome | `200` e o nome novo vale nas próximas sessões | RN-25 |
| CA-31 | Frontend: tela "Foto e nome" | A pessoa só muda o nome e salva | Só `PUT /api/me/name` é enviado; o cabeçalho, as iniciais e o perfil mostram o nome novo | RN-22, RN-26 |
| CA-32 | Frontend: tela "Foto e nome" sem mudanças | Aparece | "Salvar" fica desativado | RN-22 |
| CA-33 | Frontend: pop-up mostrando "Salvando…" | A pessoa tenta fechar pelo botão, X, Esc ou clique fora | Permanece aberto até terminar; se falhar, exibe o erro e permite tentar novamente ou fechar | RN-15, RN-17 |

## Modelo de dados

**Estado atual:** `users` tem a foto (`profile_photo_id`), mas não tem
"Sobre mim" nem controle do pop-up. Não há tabela de gêneros. Os detalhes
estão em `docs/modelos-tabelas.md`.

**O que esta spec cria ou altera:**

| Tabela | Coluna | Tipo | Regra |
|---|---|---|---|
| `users` | `bio` | `VARCHAR(300)`, nula | "Sobre mim". `NULL` quando não foi preenchido (RN-05, RN-06) |
| `users` | `profile_prompt_seen_at` | `DATETIME(3)`, nula | Quando o pop-up "Complete seu perfil" foi mostrado. `NULL` enquanto não foi (RN-12, RN-13) |
| `genres` | `id` | `VARCHAR(40)`, chave | Slug fixo do gênero (RN-02) |
| `genres` | `name` | `VARCHAR(60)`, único | Nome que aparece na tela (RN-02) |
| `user_genres` | `user_id` | `CHAR(36)`, chave composta | Referência a `users.id`, apagada em cascata com o usuário |
| `user_genres` | `genre_id` | `VARCHAR(40)`, chave composta | Referência a `genres.id` (RN-04) |

- `users` não guarda gêneros. `user_genres` é a tabela intermediária da
  relação de muitos para muitos entre `users` e `genres`: cada linha liga um
  usuário a um gênero. Trocar os gêneros (RN-07) apaga as linhas do usuário e
  insere as novas, na mesma transação.
- A chave composta `(user_id, genre_id)` impede gênero repetido (RN-04). O
  limite de 5 é conferido pela aplicação.
- `user_genres.genre_id` não é apagado em cascata: um gênero em uso não pode
  ser removido de `genres`.
- A troca de nome usa a coluna `users.name`, que já existe.
- `user_genres` tem índice em `genre_id`, para a associação futura com os
  livros e o Descobrir.
- A migration cria as tabelas, as colunas e insere os 12 gêneros da RN-02.
  Ela não preenche `profile_prompt_seen_at`: as contas que já existem ficam
  com `NULL` e veem o pop-up uma vez (RN-11).

**Migration:** `npm run prisma:migrate -- --name add_profile_about_and_genres`
(não usar `db push`).
