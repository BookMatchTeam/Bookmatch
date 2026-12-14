import type { ChatBook, Conversation } from './conversations.types'

/**
 * Data e hora relativas a hoje, para as conversas parecerem recentes em
 * qualquer dia: `at(1, '18:02')` é ontem às 18:02.
 */
function at(daysAgo: number, time: string) {
  const [hours, minutes] = time.split(':').map(Number)
  const date = new Date()

  date.setDate(date.getDate() - daysAgo)
  date.setHours(hours, minutes, 0, 0)

  return date.toISOString()
}

const books = {
  domCasmurro: { title: 'Dom Casmurro', photo: '/mock/books/dom-1.jpg' },
  memoriasPostumas: {
    title: 'Memórias póstumas',
    photo: '/mock/books/memorias-1.jpg',
  },
  ensaioSobreACegueira: {
    title: 'Ensaio sobre a cegueira',
    photo: '/mock/books/cegueira-1.jpg',
  },
  tortoArado: { title: 'Torto arado', photo: '/mock/books/torto-1.jpg' },
  vidasSecas: { title: 'Vidas secas', photo: '/mock/books/vidas-1.jpg' },
  quartoDeDespejo: {
    title: 'Quarto de despejo',
    photo: '/mock/books/quarto-1.jpg',
  },
  avessoDaPele: {
    title: 'O avesso da pele',
    photo: '/mock/books/avesso-1.jpg',
  },
} satisfies Record<string, ChatBook>

/**
 * Conversas de exemplo preservadas ao lado das conversas reais. Pessoas,
 * capas e mensagens seguem a referência visual de Mensagens.
 */
export function createMockConversations(): Conversation[] {
  return [
    {
      id: 'conversa-dom-casmurro',
      partner: { id: 'user-bia-martins', name: 'Bia Martins' },
      deal: {
        type: 'trade',
        status: 'Combinando a entrega',
        book: books.domCasmurro,
        offeredBook: books.memoriasPostumas,
        detail: `pelo seu ${books.memoriasPostumas.title}`,
      },
      unreadCount: 2,
      messages: [
        { id: 'dc-0', kind: 'match', sentAt: at(2, '18:00') },
        {
          id: 'dc-1',
          kind: 'text',
          text: 'Oi, Clara! Vi que você curtiu o meu Dom Casmurro.',
          sentAt: at(2, '18:02'),
          fromMe: false,
        },
        {
          id: 'dc-2',
          kind: 'text',
          text: 'Oi, Bia! Curti sim. Topa trocar pelo meu Memórias póstumas?',
          sentAt: at(2, '18:10'),
          fromMe: true,
        },
        {
          id: 'dc-3',
          kind: 'text',
          text: 'Topo! Ele está bem conservado?',
          sentAt: at(2, '18:12'),
          fromMe: false,
        },
        {
          id: 'dc-4',
          kind: 'text',
          text: 'Está ótimo, só a capa um pouco gasta.',
          sentAt: at(2, '18:15'),
          fromMe: true,
        },
        {
          id: 'dc-5',
          kind: 'text',
          text: 'Pode ser sábado às 10h na estação Fradique Coutinho?',
          sentAt: at(0, '10:42'),
          fromMe: false,
        },
      ],
    },
    {
      id: 'conversa-ensaio-sobre-a-cegueira',
      partner: { id: 'user-rafael-souza', name: 'Rafael Souza' },
      deal: {
        type: 'loan',
        status: 'Match novo',
        book: books.ensaioSobreACegueira,
        detail: 'emprestado por Rafael',
      },
      unreadCount: 1,
      messages: [{ id: 'es-0', kind: 'match', sentAt: at(0, '09:15') }],
    },
    {
      id: 'conversa-torto-arado',
      partner: { id: 'user-joao-pereira', name: 'João Pereira' },
      deal: {
        type: 'loan',
        status: 'Emprestado',
        book: books.tortoArado,
        detail: 'seu livro, com João até o dia 20',
      },
      unreadCount: 0,
      messages: [
        { id: 'ta-0', kind: 'match', sentAt: at(4, '14:20') },
        {
          id: 'ta-1',
          kind: 'text',
          text: 'Oi, Clara! Posso pegar o Torto arado emprestado?',
          sentAt: at(4, '14:25'),
          fromMe: false,
        },
        {
          id: 'ta-2',
          kind: 'text',
          text: 'Pode sim! Consegue me devolver em duas semanas?',
          sentAt: at(4, '15:03'),
          fromMe: true,
        },
        {
          id: 'ta-3',
          kind: 'text',
          text: 'Combinado! Te devolvo dia 20.',
          sentAt: at(1, '20:48'),
          fromMe: false,
        },
      ],
    },
    {
      id: 'conversa-vidas-secas',
      partner: { id: 'user-bia-martins', name: 'Bia Martins' },
      deal: {
        type: 'donation',
        status: 'Entregue',
        book: books.vidasSecas,
        detail: 'doado por você',
      },
      unreadCount: 0,
      messages: [
        { id: 'vs-0', kind: 'match', sentAt: at(5, '11:00') },
        {
          id: 'vs-1',
          kind: 'text',
          text: 'Oi, Bia! O Vidas secas é seu, posso deixar na portaria?',
          sentAt: at(5, '11:04'),
          fromMe: true,
        },
        {
          id: 'vs-2',
          kind: 'text',
          text: 'Pode! Passo aí no fim da tarde.',
          sentAt: at(5, '11:20'),
          fromMe: false,
        },
        {
          id: 'vs-3',
          kind: 'text',
          text: 'Obrigada!! Vou amar ler.',
          sentAt: at(3, '19:31'),
          fromMe: false,
        },
      ],
    },
    {
      id: 'conversa-quarto-de-despejo',
      partner: { id: 'user-paula-reis', name: 'Paula Reis' },
      deal: {
        type: 'trade',
        status: 'Combinando a troca',
        book: books.quartoDeDespejo,
        offeredBook: books.avessoDaPele,
        detail: `pelo seu ${books.avessoDaPele.title}`,
      },
      unreadCount: 0,
      messages: [
        { id: 'qd-0', kind: 'match', sentAt: at(6, '16:10') },
        {
          id: 'qd-1',
          kind: 'text',
          text: 'Oi! Seu O avesso da pele tem alguma marcação?',
          sentAt: at(6, '16:15'),
          fromMe: false,
        },
        {
          id: 'qd-2',
          kind: 'text',
          text: 'Enviei a foto da página aberta.',
          sentAt: at(5, '09:12'),
          fromMe: true,
        },
      ],
    },
  ]
}
