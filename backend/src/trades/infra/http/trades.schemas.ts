import type { ApiResponseOptions } from '@nestjs/swagger';
type SchemaObject = Extract<ApiResponseOptions, { schema: unknown }>['schema'];

const uuid: SchemaObject = { type: 'string', format: 'uuid' };
const book: SchemaObject = {
  type: 'object',
  required: ['id', 'title', 'coverUrl'],
  properties: {
    id: uuid,
    title: { type: 'string' },
    coverUrl: { type: 'string' },
  },
};
const person: SchemaObject = {
  type: 'object',
  required: ['id', 'name', 'photoUrl'],
  properties: {
    id: uuid,
    name: { type: 'string' },
    photoUrl: { type: 'string', nullable: true },
  },
};
const receivedLike: SchemaObject = {
  type: 'object',
  required: ['id', 'createdAt', 'book', 'liker', 'likerTradeBookCount'],
  properties: {
    id: uuid,
    createdAt: { type: 'string', format: 'date-time' },
    book,
    liker: person,
    likerTradeBookCount: { type: 'integer' },
  },
};
const shelfBook: SchemaObject = {
  type: 'object',
  required: [
    'id',
    'title',
    'author',
    'condition',
    'shareTypes',
    'loanDays',
    'photos',
    'owner',
    'createdAt',
  ],
  properties: {
    id: uuid,
    title: { type: 'string' },
    author: { type: 'string' },
    condition: {
      type: 'string',
      enum: ['LIKE_NEW', 'GOOD', 'WORN', 'ANNOTATED'],
    },
    shareTypes: {
      type: 'array',
      items: { type: 'string', enum: ['LOAN', 'TRADE', 'DONATION'] },
    },
    loanDays: { type: 'integer', nullable: true },
    photos: {
      type: 'array',
      items: {
        type: 'object',
        required: ['id', 'role', 'width', 'height', 'url'],
        properties: {
          id: uuid,
          role: { type: 'string', enum: ['COVER', 'PAGES', 'DETAIL'] },
          width: { type: 'integer' },
          height: { type: 'integer' },
          url: { type: 'string' },
        },
      },
    },
    owner: {
      type: 'object',
      required: ['id', 'name'],
      properties: { id: uuid, name: { type: 'string' } },
    },
    createdAt: { type: 'string', format: 'date-time' },
  },
};

export const tradesSchemas: Record<string, SchemaObject> = {
  liked: {
    type: 'object',
    required: ['id', 'bookId', 'createdAt', 'match'],
    properties: {
      id: uuid,
      bookId: uuid,
      createdAt: { type: 'string', format: 'date-time' },
      match: {
        type: 'object',
        nullable: true,
        description: '`null` quando a curtida ficou pendente, sem match.',
        required: ['conversationId', 'partner', 'myBook', 'partnerBook'],
        properties: {
          conversationId: uuid,
          partner: person,
          myBook: book,
          partnerBook: book,
        },
      },
    },
  },
  received: {
    type: 'object',
    required: ['items'],
    properties: { items: { type: 'array', items: receivedLike } },
  },
  shelf: {
    type: 'object',
    required: ['like', 'items'],
    properties: {
      like: receivedLike,
      items: { type: 'array', items: shelfBook },
    },
  },
};
