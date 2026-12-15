# ADR-013: Domínio `chat` para conversas e mensagens

- **Status:** Proposto
- **Data:** 2026-12-14

## Contexto

A aprovação de um empréstimo precisa abrir uma conversa privada para combinar
a entrega. Conversas e mensagens possuem leitura e regras próprias, e poderão
atender outras negociações no futuro.

## Decisão

- Criar `src/chat`, com os casos de uso `list-conversations`,
  `get-conversation`, `send-message` e `mark-conversation-as-read`.
- O value object `MessageText` retira espaços nas pontas e aceita de 1 a 1000
  code points Unicode, preservando o texto interior.
- Criar `conversations`, `conversation_participants` e `messages`. Cada
  conversa corresponde a um pedido aprovado e tem exatamente dois
  participantes. A aprovação em `loans` cria as três tabelas na mesma
  transação (ADR-012), incluindo a mensagem sem remetente `LOAN_APPROVED`.
- A aplicação de `chat` não importa código interno de `loans` ou `books`.
  O adaptador Prisma lê o pedido aprovado para obter livro, prazo e papel do
  participante; as tabelas são o contrato explícito entre os domínios.
- As escritas usam a proteção CSRF global e `RequireOriginGuard`, exigindo
  o header do cliente e uma origem presente e permitida.
- Todas as operações conferem a participação. Conversa inexistente ou de
  outra pessoa produz o mesmo `CONVERSATION_NOT_FOUND`.
- O marcador `last_read_at` pertence ao participante. Mensagens próprias não
  contam como não lidas; mensagens automáticas contam. O dono inicia com o
  marcador na aprovação e quem pediu inicia sem marcador.
- `GET` nunca altera leitura. `POST .../read` e o envio de texto avançam o
  marcador sem recuá-lo. Mensagem e leitura do remetente são gravadas na mesma
  transação. A linha da conversa serializa os envios e a última mensagem
  nunca recua na lista. A trava da conversa é o primeiro comando da
  transação: com o snapshot isolation do MariaDB 11.8, travar depois de uma
  leitura comum falha (erro 1020) quando outra mensagem acabou de atualizar a
  conversa.
- A lista de conversas usa três consultas fixas: as participações do usuário,
  a última mensagem de cada conversa (pelo `last_message_at`) e a contagem de
  não lidas no banco. O histórico só é carregado ao abrir uma conversa.
- O frontend reúne as conversas reais e as de exemplo, reservando os IDs dos
  exemplos para a simulação. Mensagens e conversas novas chegam em tempo real
  pelo WebSocket do ADR-014. Uma falha ao listar as reais mantém os exemplos e
  permite tentar novamente; `401` segue o tratamento global de sessão.

## Alternativas consideradas

- **Mensagens dentro de `loans`:** acoplaria comunicação à concessão de um
  empréstimo, embora possuam ciclos de vida diferentes.
- **Guardar não lidas em um contador:** exigiria sincronizar o contador em
  cada envio e leitura. Neste volume, calcular pelos horários é suficiente.

## Consequências

A criação da conversa depende da transação de aprovação, e a unicidade de
`loan_request_id` impede uma segunda conversa do mesmo pedido. A suíte de
integração cobre acesso de terceiros, mensagens Unicode, envios simultâneos,
a lista com várias conversas e a contagem de não lidas. A entrega em tempo
real, com a dependência `ws`, está no ADR-014.
