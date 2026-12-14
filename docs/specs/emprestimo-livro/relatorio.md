# Relatório: Pedido e aprovação de empréstimo de livro

- **Spec:** [spec.md](./spec.md)
- **Escopo:** backend e frontend
- **Status:** concluída
- **Branch:** `feat/home`

## Resumo

Curtir um livro de empréstimo cria um pedido real. O dono consulta os perfis,
aprova uma pessoa e abre uma conversa; os demais pedidos são encerrados.
A estante mostra `Emprestado`, e as conversas reais convivem com os exemplos.

## Desvios da spec

Nenhum.

## Decisões fora da spec

Nenhuma decisão de produto adicional. A proteção das novas escritas exige
`Origin` presente, além do CSRF global, sem alterar as rotas anteriores.

## Critérios de aceite

Evidências: **U** = `backend/src/loans/application/entities/loan-request.entity.spec.ts`;
**M** = `backend/src/chat/application/entities/vo/message-text.vo.spec.ts`;
**I** = `backend/test/loans/loan-flow.int-spec.ts`;
**H** = `backend/test/loans/loans-and-chat.e2e-spec.ts`;
**B** = verificação no Chromium com API, MariaDB e Garage reais, três sessões e
falhas HTTP simuladas. Roteiro local: `/tmp/bookmatch-loans-browser.mjs`;
capturas: `/tmp/bookmatch-loans-review/`. **F** = execução das funções de tempo
com limites de minuto, hora, dia e 30 dias.

| CA | Situação | Teste ou verificação |
|---|---|---|
| CA-01 | coberto | U › nasce pendente; H › cria pedido com UUID válido |
| CA-02 | coberto | B › curtir doação mantém a contagem de pedidos |
| CA-03 | coberto | U › recusa livro pausado, emprestado ou removido; caso de uso › recusa inexistente |
| CA-04 | coberto | U › recusa o próprio livro |
| CA-05 | coberto | U › recusa livro sem empréstimo |
| CA-06 | coberto | I › duplicatas simultâneas; limite também depois de aprovado ou encerrado |
| CA-07 | coberto | I › aceita outra cidade |
| CA-08 | coberto | I › cria pedido e exclui do feed |
| CA-09 | coberto | B › prazo no card de empréstimo; doação mantém a linha da cidade |
| CA-10 | coberto | B › pedido enviado, avanço do baralho e aviso temporário |
| CA-11 | coberto | B › falha HTTP mantém o card fora e exibe a mensagem |
| CA-12 | coberto | B › duplicata mostra Você já pediu este livro |
| CA-13 | coberto | B › aba desconhecida abre Pedidos, sem Trocas |
| CA-14 | coberto | I › quatro avatares e ordem pelo pedido recente; B › cartão de pedidos |
| CA-15 | coberto | I › marca vistos; B › volta sem indicação de novos |
| CA-16 | coberto | B › estado vazio de Pedidos |
| CA-17 | coberto | B › conta nova, conta antiga, há 2 h e ontem; F › limites |
| CA-18 | coberto | B › inspeção da lista sem nota, distância ou ordenação |
| CA-19 | coberto | I › perfil público sem e-mail; B › painel com bio e sem gêneros |
| CA-20 | coberto | I › primeira leitura preservada; B › voltar sem novos |
| CA-21 | coberto | I › lista e leitura restritas ao dono; H › livro de outra pessoa |
| CA-22 | coberto | I e B › livro emprestado mostra lista vazia |
| CA-23 | coberto | B › confirmação e aviso a outros interessados; revisão do plural |
| CA-24 | coberto | B › confirmação com um único pedido omite o aviso |
| CA-25 | coberto | I › aprova em uma transação, fecha outros e inicializa conversa |
| CA-26 | coberto | I › desfaz a aprovação inteira se a criação da conversa falhar |
| CA-27 | coberto | I › estado LENT e feed; B › selo Emprestado na estante |
| CA-28 | coberto | I › recusa aprovação de outra pessoa |
| CA-29 | coberto | U › não aprova novamente nem pedido encerrado |
| CA-30 | coberto | I › recusa livro pausado na aprovação |
| CA-31 | coberto | I › permite só uma aprovação concorrente |
| CA-32 | coberto | B › confirmar navega para a conversa real |
| CA-33 | coberto | B › 409 mantém confirmação, exibe erro e refaz a lista |
| CA-34 | coberto | I › respostas de Enviados; B › aprovado e encerrado |
| CA-35 | coberto | B › estado vazio de Enviados |
| CA-36 | coberto | I › total de não vistos; B › badges da navegação e da aba |
| CA-37 | coberto | I › isola participantes; H › leituras e escritas de terceiros |
| CA-38 | coberto | I › mensagem inicial; B › textos distintos para dono e solicitante |
| CA-39 | coberto | M › recusa textos fora do limite; H › tipo e limite Unicode |
| CA-40 | coberto | M e I › trim e mil emojis; B › envio de mil emojis |
| CA-41 | coberto | I › aprovação inicializa não lidos para cada participante |
| CA-42 | coberto | I › marca leitura; B › abertura da conversa |
| CA-43 | coberto | B › lista com conversas reais e exemplos; revisão dos filtros comuns |
| CA-44 | coberto | B › envio em exemplo não grava mensagem na API |
| CA-45 | coberto | B › cabeçalho, prazo, card e mensagem automática |
| CA-46 | coberto | B › envio imediato e recebimento pela busca periódica |
| CA-47 | coberto | B › falha ao listar reais preserva exemplos e botão de nova tentativa |

## Para quem integra

A migration `20261214204110_emprestimo_livro` foi gerada pelo Prisma e validada
em bancos locais separados. As novas escritas exigem cookie, header do cliente
e `Origin` permitido. A aprovação devolve `conversationId`; `GET` de pedidos
ou conversa não altera leitura. O prazo fica fixado no pedido aprovado.

Verificações locais com Node 24: backend com lint, tipos, build, **564** testes
unitários, **230** HTTP e **82** de integração; frontend com lint, build e fluxo
no Chromium. Não foram adicionadas dependências.

## Pendências

Nenhuma de implementação. O merge depende das GitHub Actions do PR.
