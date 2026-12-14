# ADR-008: Estados e cidades com os códigos do IBGE, populados por migration

- **Status:** Aceito
- **Data:** 2026-12-14

## Contexto

O filtro de descoberta compara a cidade das pessoas. Com a cidade em texto
livre, "São Paulo", "sao paulo" e "SP capital" viram cidades diferentes. A
cidade precisa ser escolhida numa lista e identificada sempre pelo mesmo
valor.

O IBGE publica os 27 estados e os cerca de 5.570 municípios na API de
localidades, cada um com um código estável. Esses dados mudam raramente: um
município novo surge a cada vários anos.

O ADR-002 define que os identificadores são UUID v7 gerados pela aplicação.

## Decisão

As tabelas `states` e `cities` usam o código do IBGE como chave primária: 2
dígitos para estado e 7 para município. É uma exceção ao ADR-002, que vale só
para estes dados de referência.

Os dados entram no banco por uma migration do Prisma, gerada pelo script
`scripts/ibge/generate-locations-migration.ts` a partir da API do IBGE e
commitada no repositório. Ela é aplicada pelo `prisma migrate deploy`, como
qualquer migration, em todos os ambientes. Para atualizar, gera-se uma
migration nova, que atualiza nomes e insere municípios, sem apagar nenhum.

## Alternativas consideradas

- **UUID v7 com uma coluna para o código do IBGE:** segue o ADR-002, mas
  cria um segundo identificador para o mesmo município, e toda referência
  externa usaria o código do IBGE de qualquer forma.
- **Seed separado do deploy:** exigiria um passo novo no CD e na imagem
  `migrate`, que hoje só aplica migrations.
- **Consultar a API do IBGE em tempo de execução:** o cadastro dependeria da
  disponibilidade de um serviço externo sem garantia, e a API não busca
  municípios por nome.
- **Lista fixa no código (JSON):** repetiria a duplicação que já existia
  com as UFs entre backend e frontend, e o filtro por cidade não teria
  chave estrangeira nem índice.

## Consequências

- O código da cidade é o mesmo no banco, na API e no frontend, e pode ser
  cruzado com outras bases do IBGE.
- O banco de todos os ambientes, inclusive o de testes de integração, já
  nasce com os estados e municípios. O `resetDatabase` preserva essas
  tabelas.
- A migration de dados tem cerca de 190 KB. Cada atualização acrescenta uma
  migration nova, que nunca edita as anteriores.
- Coordenadas e distância em km precisarão de outra fonte, porque a API de
  localidades não as fornece.
