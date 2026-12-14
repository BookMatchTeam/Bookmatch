# ADR-009: Domínio `locations` e a leitura de cidades pelo `auth`

- **Status:** Aceito
- **Data:** 2026-12-14

## Contexto

Os estados e as cidades do IBGE (ADR-008) têm vocabulário e regras próprias:
busca por nome sem diferença de acentos, ordenação das sugestões, dados que
só mudam por migration. O frontend consulta essas listas antes do login, no
cadastro.

O cadastro, que fica no domínio `auth`, precisa conferir se a cidade
escolhida existe e ler o nome e a sigla dela para as respostas da conta. O
`ARCHITECTURE.md` proíbe um domínio de importar arquivos internos de outro.

## Decisão

Criar o domínio `locations` (`src/locations`), com os casos de uso
`list-states` e `search-cities` e as rotas públicas `GET /api/states` e
`GET /api/cities`.

O `auth` não importa código de `locations`. Os casos de uso de cadastro
pedem a cidade pelo contrato `CityLookupGateway`
(`src/auth/application/gateways`), e o adaptador Prisma do `auth` lê a
tabela `cities` diretamente. A tabela é o contrato entre os dois domínios:
`users.city_id` tem chave estrangeira para `cities.id`.

## Alternativas consideradas

- **Rotas de localidades dentro do `auth`:** estados e cidades não são
  autenticação, e o filtro de descoberta também vai usá-los.
- **O `auth` chamar um serviço exportado pelo `locations`:** cria uma
  dependência de código entre domínios só para ler uma linha, sem regra de
  negócio envolvida.

## Consequências

- `locations` evolui sozinho: busca, ordenação e novas rotas não mexem no
  `auth`.
- Uma mudança no formato de `cities` exige revisar o adaptador Prisma do
  `auth`, além do `locations`.
- Outros domínios que precisarem da cidade seguem o mesmo caminho: um
  gateway próprio sobre a tabela `cities`.
