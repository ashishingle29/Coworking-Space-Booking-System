const swaggerJsDoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Co-working Space Desk & Room Booking System API',
      version: '1.0.0',
      description: 'Interactive API documentation for authentication, space CRUD, concurrency-safe bookings, and maintenance blocks.',
    },
    servers: [
      {
        url: 'http://localhost:5000',
        description: 'Development Server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT access token obtained from /auth/login',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
    paths: {
      '/auth/register': {
        post: {
          summary: 'Register a new member or admin user',
          tags: ['Authentication'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name', 'email', 'password'],
                  properties: {
                    name: { type: 'string', example: 'Jane Doe' },
                    email: { type: 'string', example: 'jane@example.com' },
                    password: { type: 'string', example: 'Password123!' },
                    role: { type: 'string', enum: ['member', 'admin'], default: 'member' },
                  },
                },
              },
            },
          },
          responses: {
            201: { description: 'User registered successfully' },
            400: { description: 'Validation error or email already exists' },
          },
        },
      },
      '/auth/login': {
        post: {
          summary: 'Authenticate user & issue Access + Refresh tokens',
          tags: ['Authentication'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email', 'password'],
                  properties: {
                    email: { type: 'string', example: 'jane@example.com' },
                    password: { type: 'string', example: 'Password123!' },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: 'Login successful with accessToken & refreshToken' },
            401: { description: 'Invalid email or password' },
          },
        },
      },
      '/auth/refresh': {
        post: {
          summary: 'Refresh expired access token',
          tags: ['Authentication'],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['refreshToken'],
                  properties: {
                    refreshToken: { type: 'string' },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: 'New access token issued' },
            401: { description: 'Invalid or revoked refresh token' },
          },
        },
      },
      '/auth/logout': {
        post: {
          summary: 'Revoke refresh token & logout',
          tags: ['Authentication'],
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: 'Logged out successfully' },
          },
        },
      },
      '/spaces': {
        get: {
          summary: 'List spaces with filters, search, and pagination',
          tags: ['Spaces'],
          parameters: [
            { in: 'query', name: 'search', schema: { type: 'string' }, description: 'Search space name or type' },
            { in: 'query', name: 'type', schema: { type: 'string', enum: ['desk', 'room'] } },
            { in: 'query', name: 'capacity', schema: { type: 'integer' } },
            { in: 'query', name: 'date', schema: { type: 'string' }, description: 'Check availability on date (YYYY-MM-DD)' },
            { in: 'query', name: 'page', schema: { type: 'integer', default: 1 } },
            { in: 'query', name: 'limit', schema: { type: 'integer', default: 10 } },
          ],
          responses: {
            200: { description: 'List of spaces with pagination metadata' },
          },
        },
        post: {
          summary: 'Create space (Admin)',
          tags: ['Spaces'],
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name', 'type', 'capacity'],
                  properties: {
                    name: { type: 'string', example: 'Quiet Pod Alpha' },
                    type: { type: 'string', enum: ['desk', 'room'], example: 'desk' },
                    capacity: { type: 'integer', example: 1 },
                    amenities: { type: 'array', items: { type: 'string' }, example: ['Standing Desk', 'Monitors'] },
                  },
                },
              },
            },
          },
          responses: {
            201: { description: 'Space created successfully' },
            403: { description: 'Admin permission required' },
          },
        },
      },
      '/spaces/{id}': {
        get: {
          summary: 'Get single space details',
          tags: ['Spaces'],
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
          responses: {
            200: { description: 'Space details' },
            404: { description: 'Space not found' },
          },
        },
        put: {
          summary: 'Update space details (Admin)',
          tags: ['Spaces'],
          security: [{ bearerAuth: [] }],
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
          requestBody: {
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    type: { type: 'string', enum: ['desk', 'room'] },
                    capacity: { type: 'integer' },
                    amenities: { type: 'array', items: { type: 'string' } },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: 'Space updated successfully' },
          },
        },
        delete: {
          summary: 'Delete space & cascade cancel future bookings (Admin)',
          tags: ['Spaces'],
          security: [{ bearerAuth: [] }],
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
          responses: {
            200: { description: 'Space deleted successfully' },
          },
        },
      },
      '/spaces/{id}/availability': {
        get: {
          summary: 'Get space schedule grid (bookings & maintenance) for date',
          tags: ['Spaces'],
          parameters: [
            { in: 'path', name: 'id', required: true, schema: { type: 'string' } },
            { in: 'query', name: 'date', required: true, schema: { type: 'string' }, example: '2026-08-01' },
          ],
          responses: {
            200: { description: 'Bookings and maintenance blocks for specified date' },
          },
        },
      },
      '/bookings': {
        post: {
          summary: 'Create booking (Member - Transactional Concurrency Protected)',
          tags: ['Bookings'],
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['spaceId', 'date', 'startTime', 'endTime'],
                  properties: {
                    spaceId: { type: 'string' },
                    date: { type: 'string', example: '2026-08-01' },
                    startTime: { type: 'string', example: '10:00' },
                    endTime: { type: 'string', example: '11:00' },
                  },
                },
              },
            },
          },
          responses: {
            201: { description: 'Booking created with status pending' },
            409: { description: 'Conflict: Slot overlaps with existing booking or maintenance' },
          },
        },
        get: {
          summary: 'List all bookings queue (Admin)',
          tags: ['Bookings'],
          security: [{ bearerAuth: [] }],
          parameters: [
            { in: 'query', name: 'status', schema: { type: 'string', enum: ['pending', 'approved', 'rejected', 'cancelled'] } },
            { in: 'query', name: 'spaceId', schema: { type: 'string' } },
            { in: 'query', name: 'date', schema: { type: 'string' } },
          ],
          responses: {
            200: { description: 'List of all bookings sorted by createdAt descending' },
          },
        },
      },
      '/bookings/me': {
        get: {
          summary: 'Get current user bookings',
          tags: ['Bookings'],
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: 'List of own bookings' },
          },
        },
      },
      '/bookings/{id}/cancel': {
        patch: {
          summary: 'Cancel own future booking (Member)',
          tags: ['Bookings'],
          security: [{ bearerAuth: [] }],
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
          responses: {
            200: { description: 'Booking cancelled successfully' },
            400: { description: 'Only future bookings can be cancelled' },
          },
        },
      },
      '/bookings/{id}/approve': {
        patch: {
          summary: 'Approve booking & auto-reject overlapping pending requests (Admin)',
          tags: ['Bookings'],
          security: [{ bearerAuth: [] }],
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
          responses: {
            200: { description: 'Booking approved and overlapping pending requests auto-rejected' },
          },
        },
      },
      '/bookings/{id}/reject': {
        patch: {
          summary: 'Reject booking (Admin)',
          tags: ['Bookings'],
          security: [{ bearerAuth: [] }],
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
          responses: {
            200: { description: 'Booking rejected' },
          },
        },
      },
      '/maintenance': {
        get: {
          summary: 'List maintenance blocks',
          tags: ['Maintenance'],
          security: [{ bearerAuth: [] }],
          responses: {
            200: { description: 'List of maintenance schedules' },
          },
        },
        post: {
          summary: 'Create maintenance block (Admin)',
          tags: ['Maintenance'],
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['spaceId', 'startDatetime', 'endDatetime'],
                  properties: {
                    spaceId: { type: 'string' },
                    startDatetime: { type: 'string', example: '2026-08-01T14:00' },
                    endDatetime: { type: 'string', example: '2026-08-01T16:00' },
                    reason: { type: 'string', example: 'Routine Maintenance' },
                  },
                },
              },
            },
          },
          responses: {
            201: { description: 'Maintenance block created & pending bookings auto-rejected' },
            409: { description: 'Cannot schedule maintenance over approved booking' },
          },
        },
      },
      '/maintenance/{id}': {
        delete: {
          summary: 'Delete maintenance block (Admin)',
          tags: ['Maintenance'],
          security: [{ bearerAuth: [] }],
          parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
          responses: {
            200: { description: 'Maintenance block deleted' },
          },
        },
      },
    },
  },
  apis: [],
};

const swaggerSpec = swaggerJsDoc(options);

const setupSwagger = (app) => {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  console.log('📖 Swagger UI interactive docs available at http://localhost:5000/api-docs');
};

module.exports = setupSwagger;
