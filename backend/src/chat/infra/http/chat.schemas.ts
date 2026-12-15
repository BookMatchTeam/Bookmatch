import type { ApiResponseOptions } from '@nestjs/swagger';
type SchemaObject = Extract<ApiResponseOptions, { schema: unknown }>['schema'];
export const chatSchemas: Record<string, SchemaObject> = {
  list: {
    type: 'object',
    required: ['items'],
    properties: {
      items: {
        type: 'array',
        items: {
          type: 'object',
          required: [
            'id',
            'type',
            'partner',
            'book',
            'unreadCount',
            'lastMessage',
          ],
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
            type: {
              type: 'string',
              enum: ['LOAN', 'TRADE'],
            },
            partner: {
              type: 'object',
              required: ['id', 'name', 'photoUrl'],
              properties: {
                id: {
                  type: 'string',
                  format: 'uuid',
                },
                name: {
                  type: 'string',
                },
                photoUrl: {
                  type: 'string',
                  nullable: true,
                },
              },
            },
            book: {
              type: 'object',
              required: ['id', 'title', 'coverUrl'],
              properties: {
                id: {
                  type: 'string',
                  format: 'uuid',
                },
                title: {
                  type: 'string',
                },
                coverUrl: {
                  type: 'string',
                },
              },
            },
            unreadCount: {
              type: 'integer',
            },
            lastMessage: {
              type: 'object',
              required: ['kind', 'text', 'sentAt', 'fromMe'],
              properties: {
                kind: {
                  type: 'string',
                  enum: ['TEXT', 'LOAN_APPROVED', 'TRADE_MATCHED'],
                },
                text: {
                  type: 'string',
                  nullable: true,
                },
                sentAt: {
                  type: 'string',
                  format: 'date-time',
                },
                fromMe: {
                  type: 'boolean',
                },
              },
            },
          },
        },
      },
    },
  },
  conversation: {
    type: 'object',
    required: [
      'id',
      'type',
      'myRole',
      'partner',
      'loan',
      'trade',
      'unreadCount',
      'messages',
    ],
    properties: {
      id: {
        type: 'string',
        format: 'uuid',
      },
      type: {
        type: 'string',
        enum: ['LOAN', 'TRADE'],
      },
      myRole: {
        type: 'string',
        enum: ['LENDER', 'BORROWER'],
        nullable: true,
        description: 'Só nas conversas de empréstimo; `null` nas de troca.',
      },
      partner: {
        type: 'object',
        required: ['id', 'name', 'photoUrl'],
        properties: {
          id: {
            type: 'string',
            format: 'uuid',
          },
          name: {
            type: 'string',
          },
          photoUrl: {
            type: 'string',
            nullable: true,
          },
        },
      },
      loan: {
        type: 'object',
        nullable: true,
        required: ['status', 'loanDays', 'book'],
        properties: {
          status: {
            type: 'string',
            enum: ['APPROVED'],
          },
          loanDays: {
            type: 'integer',
          },
          book: {
            type: 'object',
            required: ['id', 'title', 'coverUrl'],
            properties: {
              id: {
                type: 'string',
                format: 'uuid',
              },
              title: {
                type: 'string',
              },
              coverUrl: {
                type: 'string',
              },
            },
          },
        },
      },
      trade: {
        type: 'object',
        nullable: true,
        description: 'Só nas conversas de troca; `null` nas de empréstimo.',
        required: ['myBook', 'partnerBook'],
        properties: {
          myBook: {
            type: 'object',
            required: ['id', 'title', 'coverUrl'],
            properties: {
              id: {
                type: 'string',
                format: 'uuid',
              },
              title: {
                type: 'string',
              },
              coverUrl: {
                type: 'string',
              },
            },
          },
          partnerBook: {
            type: 'object',
            required: ['id', 'title', 'coverUrl'],
            properties: {
              id: {
                type: 'string',
                format: 'uuid',
              },
              title: {
                type: 'string',
              },
              coverUrl: {
                type: 'string',
              },
            },
          },
        },
      },
      unreadCount: {
        type: 'integer',
      },
      messages: {
        type: 'array',
        items: {
          type: 'object',
          required: ['id', 'kind', 'text', 'sentAt', 'fromMe'],
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
            kind: {
              type: 'string',
              enum: ['TEXT', 'LOAN_APPROVED', 'TRADE_MATCHED'],
            },
            text: {
              type: 'string',
              nullable: true,
            },
            sentAt: {
              type: 'string',
              format: 'date-time',
            },
            fromMe: {
              type: 'boolean',
            },
          },
        },
      },
    },
  },
  message: {
    type: 'object',
    required: ['id', 'kind', 'text', 'sentAt', 'fromMe'],
    properties: {
      id: {
        type: 'string',
        format: 'uuid',
      },
      kind: {
        type: 'string',
        enum: ['TEXT', 'LOAN_APPROVED'],
      },
      text: {
        type: 'string',
        nullable: true,
      },
      sentAt: {
        type: 'string',
        format: 'date-time',
      },
      fromMe: {
        type: 'boolean',
      },
    },
  },
};
