# Relatório: Estados e cidades do IBGE e a cidade do usuário

- **Spec:** [spec.md](./spec.md)
- **Escopo:** backend e frontend
- **Status:** concluída. Os testes de integração e a verificação manual do frontend ainda não rodaram (veja Pendências)
- **Branch:** feat/home

## Resumo

O banco ganha `states` e `cities` com os 27 estados e 5.571 municípios do
IBGE, populados por migration. A API passa a ter `GET /api/states` e
`GET /api/cities`. O cadastro (e-mail e Google) recebe `cityId`, e as respostas
da conta trazem `city: { id, name, uf }`. No frontend, o cadastro tem um select
de estado e um campo de cidade com busca.

## Desvios da spec

Nenhum.

## Decisões fora da spec

- `INVALID_CITY` manteve o código e mudou a mensagem para "Escolha uma cidade da lista.".
- O cadastro valida nome, e-mail e senha, depois a cidade (consulta ao banco) e por último os termos.
- O shadcn gerou `combobox`, `input-group` e `textarea` em `components/ui`. O `combobox` ganhou a opção `portalContainer`, como o `select` já tinha, e um `oxlint-disable` no export do hook.
- O `apiClient` usa `cache: 'no-store'`, então o `Cache-Control` das rotas de localidades não vale no navegador. O frontend guarda estados e cidades no TanStack Query com `staleTime` infinito.
- O campo de cidade mostra só o nome, porque a UF já está no select ao lado.

## Critérios de aceite

| CA | Situação | Teste |
|---|---|---|
| CA-01 | coberto | `scripts/ibge/generate-locations-migration.spec.ts` › "grava a migration na pasta com data e hora e devolve as contagens" |
| CA-02 | coberto (integração não rodou) | mesmo arquivo › "escapa apóstrofos e barras invertidas nos nomes"; `prisma-locations.gateway.int-spec.ts` › "liga São Paulo a SP e guarda nomes com apóstrofo como o IBGE" |
| CA-03 | coberto | `generate-locations-migration.spec.ts` › "liga o município ao estado do endpoint, mesmo com microrregião nula" |
| CA-04 | coberto | mesmo arquivo › "falha com a URL e o status…", "falha com a URL quando a requisição passa do tempo limite", "não grava nada quando uma requisição falha" |
| CA-05 a CA-08 | coberto | mesmo arquivo › "exige exatamente 27 estados", "recusa um estado sem municípios", "recusa códigos repetidos", "lista todos os campos fora do formato" |
| CA-09 | coberto | mesmo arquivo › "divide os municípios em INSERTs de no máximo 500 linhas" |
| CA-10 | coberto (integração não rodou) | `prisma-locations.gateway.int-spec.ts` › "as migrations gravam os 27 estados, todos com municípios" |
| CA-11 | parcial | Só o SQL é testado (upsert, sem `DELETE`). A aplicação sobre tabelas já populadas não tem teste |
| CA-12 | sem teste | Garantido pela estrutura: só o script chama o IBGE, e os testes dele usam um `fetch` falso |
| CA-13 a CA-23 | coberto | `test/locations/locations.e2e-spec.ts`; ordenação e limite também em `search-cities.use-case.spec.ts` |
| CA-24 a CA-26 | coberto | `test/auth/sign-up.e2e-spec.ts` › "grava a cidade escolhida pelo código do IBGE", "cidade que não existe", "cidade ausente/como texto/decimal"; `google-auth.e2e-spec.ts` › "recusa %o com 422 sem criar conta"; `sign-up-flow.int-spec.ts` › "recusa uma cidade que não está em cities" |
| CA-27 | coberto | `test/auth/google-auth.e2e-spec.ts` › "conclui o cadastro e abre a sessão (CA-17)" |
| CA-28, CA-30 | coberto | `test/auth/session.e2e-spec.ts` › "traz a cidade na sessão e a encerra quando a conta é apagada" |
| CA-29 | sem teste | Os testes de integração aplicam a migration num banco vazio. A exclusão de linhas existentes não é testada |
| CA-31 a CA-36 | não verificado | O frontend não tem suíte de testes, e a tela não foi aberta no navegador |

## Para quem integra

- **Deploy:** o merge na `main` aplica `link_users_to_cities`, que **apaga todos os usuários** de produção (RN-21). Todo mundo perde a sessão e precisa se cadastrar de novo.
- **Sessão:** `SessionUser.city` passou a ser `{ id, name, uf }`. O campo `state` saiu.
- **Erros:** no cadastro, `INVALID_CITY` vai para o campo de cidade. `INVALID_STATE` não existe mais.
- **Atualizar os dados do IBGE:** rodar `npm run locations:generate-migration` dentro de `backend/` (está no README do backend).

## Pendências

- Rodar `npm run test:integration` (no CI do PR ou com o Docker local). Não rodou aqui porque o WSL estava sem Docker.
- Abrir o cadastro no navegador e conferir CA-31 a CA-36, inclusive o visual do campo de cidade nos temas claro e escuro.
- Escrever testes automáticos para CA-11 e CA-29, se a equipe quiser cobrir as migrations.
