import type { ApiResponseOptions } from '@nestjs/swagger';
type SchemaObject = Extract<ApiResponseOptions, { schema: unknown }>['schema'];
export const loansSchemas: Record<string, SchemaObject> = {
  requested: {
    type: 'object',
    required: ['id', 'bookId', 'status', 'createdAt'],
    properties: {
      id: {
        type: 'string',
        format: 'uuid',
      },
      bookId: {
        type: 'string',
        format: 'uuid',
      },
      status: {
        type: 'string',
        enum: ['PENDING'],
      },
      createdAt: {
        type: 'string',
        format: 'date-time',
      },
    },
  },
  received: {
    type: 'object',
    required: ['newCount', 'items'],
    properties: {
      newCount: {
        type: 'integer',
      },
      items: {
        type: 'array',
        items: {
          type: 'object',
          required: ['book', 'pendingCount', 'newCount', 'latestRequesters'],
          properties: {
            book: {
              type: 'object',
              required: ['id', 'title', 'loanDays', 'coverUrl'],
              properties: {
                id: {
                  type: 'string',
                  format: 'uuid',
                },
                title: {
                  type: 'string',
                },
                loanDays: {
                  type: 'integer',
                  nullable: true,
                },
                coverUrl: {
                  type: 'string',
                },
              },
            },
            pendingCount: {
              type: 'integer',
            },
            newCount: {
              type: 'integer',
            },
            latestRequesters: {
              type: 'array',
              items: {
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
            },
          },
        },
      },
    },
  },
  bookRequests: {
    type: 'object',
    required: ['book', 'items'],
    properties: {
      book: {
        type: 'object',
        required: ['id', 'title', 'loanDays', 'coverUrl'],
        properties: {
          id: {
            type: 'string',
            format: 'uuid',
          },
          title: {
            type: 'string',
          },
          loanDays: {
            type: 'integer',
            nullable: true,
          },
          coverUrl: {
            type: 'string',
          },
        },
      },
      items: {
        type: 'array',
        items: {
          type: 'object',
          required: ['id', 'createdAt', 'seen', 'requester'],
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
            seen: {
              type: 'boolean',
            },
            requester: {
              type: 'object',
              required: [
                'id',
                'name',
                'photoUrl',
                'memberSince',
                'city',
                'bio',
                'genres',
              ],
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
                memberSince: {
                  type: 'string',
                  format: 'date-time',
                },
                city: {
                  type: 'object',
                  required: ['name', 'uf'],
                  properties: {
                    name: {
                      type: 'string',
                    },
                    uf: {
                      type: 'string',
                    },
                  },
                },
                bio: {
                  type: 'string',
                  nullable: true,
                },
                genres: {
                  type: 'array',
                  items: {
                    type: 'object',
                    required: ['id', 'name'],
                    properties: {
                      id: {
                        type: 'string',
                      },
                      name: {
                        type: 'string',
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  approved: {
    type: 'object',
    required: ['conversationId'],
    properties: {
      conversationId: {
        type: 'string',
        format: 'uuid',
      },
    },
  },
  sent: {
    type: 'object',
    required: ['items'],
    properties: {
      items: {
        type: 'array',
        items: {
          type: 'object',
          required: [
            'id',
            'status',
            'createdAt',
            'book',
            'owner',
            'conversationId',
          ],
          properties: {
            id: {
              type: 'string',
              format: 'uuid',
            },
            status: {
              type: 'string',
              enum: ['PENDING', 'APPROVED', 'CLOSED'],
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
            },
            book: {
              type: 'object',
              required: ['id', 'title', 'loanDays', 'coverUrl'],
              properties: {
                id: {
                  type: 'string',
                  format: 'uuid',
                },
                title: {
                  type: 'string',
                },
                loanDays: {
                  type: 'integer',
                  nullable: true,
                },
                coverUrl: {
                  type: 'string',
                },
              },
            },
            owner: {
              type: 'object',
              required: ['id', 'name'],
              properties: {
                id: {
                  type: 'string',
                  format: 'uuid',
                },
                name: {
                  type: 'string',
                },
              },
            },
            conversationId: {
              type: 'string',
              format: 'uuid',
              nullable: true,
            },
          },
        },
      },
    },
  },
};
