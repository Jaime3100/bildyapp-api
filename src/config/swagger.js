import swaggerJSDoc from 'swagger-jsdoc';
import { config } from './index.js';

export const swaggerSpec = swaggerJSDoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'BildyApp API',
      version: '2.0.0',
      description: 'API REST para usuarios, clientes, proyectos y albaranes.'
    },
    servers: [{ url: config.appUrl }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
      },
      schemas: {
        Address: {
          type: 'object',
          properties: {
            street: { type: 'string', example: 'Gran Vía' },
            number: { type: 'string', example: '10' },
            postal: { type: 'string', example: '28013' },
            city: { type: 'string', example: 'Madrid' },
            province: { type: 'string', example: 'Madrid' }
          }
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            email: { type: 'string', example: 'usuario@bildyapp.com' },
            name: { type: 'string' },
            lastName: { type: 'string' },
            fullName: { type: 'string' },
            role: { type: 'string', enum: ['admin', 'guest'] },
            status: { type: 'string', enum: ['pending', 'verified'] }
          }
        },
        Company: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            owner: { type: 'string' },
            name: { type: 'string' },
            cif: { type: 'string' },
            address: { $ref: '#/components/schemas/Address' },
            logo: { type: 'string' },
            isFreelance: { type: 'boolean' }
          }
        },
        Client: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            user: { type: 'string' },
            company: { type: 'string' },
            name: { type: 'string', example: 'Cliente Demo SL' },
            cif: { type: 'string', example: 'B12345678' },
            email: { type: 'string', example: 'cliente@demo.com' },
            phone: { type: 'string' },
            address: { $ref: '#/components/schemas/Address' },
            deleted: { type: 'boolean' }
          }
        },
        Project: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            client: { oneOf: [{ type: 'string' }, { $ref: '#/components/schemas/Client' }] },
            name: { type: 'string', example: 'Reforma oficina' },
            projectCode: { type: 'string', example: 'PR-001' },
            address: { $ref: '#/components/schemas/Address' },
            email: { type: 'string' },
            notes: { type: 'string' },
            active: { type: 'boolean' },
            deleted: { type: 'boolean' }
          }
        },
        DeliveryNote: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            client: { oneOf: [{ type: 'string' }, { $ref: '#/components/schemas/Client' }] },
            project: { oneOf: [{ type: 'string' }, { $ref: '#/components/schemas/Project' }] },
            format: { type: 'string', enum: ['material', 'hours'] },
            description: { type: 'string' },
            workDate: { type: 'string', format: 'date' },
            material: { type: 'string' },
            quantity: { type: 'number' },
            unit: { type: 'string' },
            hours: { type: 'number' },
            workers: { type: 'array', items: { type: 'object' } },
            signed: { type: 'boolean' },
            signatureUrl: { type: 'string' },
            pdfUrl: { type: 'string' }
          }
        },
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            error: {
              type: 'object',
              properties: {
                code: { type: 'string', example: 'BAD_REQUEST' },
                message: { type: 'string' }
              }
            }
          }
        }
      },
      responses: {
        Unauthorized: { description: 'Token ausente, inválido o expirado' },
        BadRequest: { description: 'Error de validación o solicitud incorrecta' },
        NotFound: { description: 'Recurso no encontrado' },
        Conflict: { description: 'Conflicto con datos existentes' }
      }
    },
    security: [{ bearerAuth: [] }],
    paths: {
      '/health': {
        get: {
          security: [],
          summary: 'Estado de la API',
          responses: { 200: { description: 'Estado de servidor, MongoDB, uptime y timestamp' } }
        }
      },
      '/api/user/register': {
        post: { security: [], summary: 'Registrar usuario', responses: { 201: { description: 'Usuario registrado' }, 409: { $ref: '#/components/responses/Conflict' } } },
        put: { summary: 'Actualizar datos personales', responses: { 200: { description: 'Usuario actualizado' }, 401: { $ref: '#/components/responses/Unauthorized' } } }
      },
      '/api/user/validation': { put: { summary: 'Validar email con código', responses: { 200: { description: 'Email validado' }, 429: { description: 'Intentos agotados' } } } },
      '/api/user/login': { post: { security: [], summary: 'Login de usuario', responses: { 200: { description: 'Tokens emitidos' }, 401: { $ref: '#/components/responses/Unauthorized' } } } },
      '/api/user/company': { patch: { summary: 'Onboarding de compañía', responses: { 200: { description: 'Compañía creada o asociada' } } } },
      '/api/user/logo': { patch: { summary: 'Subir logo de compañía con Multer', responses: { 200: { description: 'Logo actualizado' } } } },
      '/api/user': { get: { summary: 'Obtener usuario autenticado', responses: { 200: { description: 'Usuario con company populada' } } }, delete: { summary: 'Eliminar usuario hard o soft', responses: { 200: { description: 'Usuario eliminado' } } } },
      '/api/user/refresh': { post: { security: [], summary: 'Refrescar access token', responses: { 200: { description: 'Nuevo access token' } } } },
      '/api/user/logout': { post: { summary: 'Cerrar sesión', responses: { 200: { description: 'Refresh token invalidado' } } } },
      '/api/user/password': { put: { summary: 'Cambiar contraseña', responses: { 200: { description: 'Contraseña actualizada' } } } },
      '/api/user/invite': { post: { summary: 'Invitar compañero guest', responses: { 201: { description: 'Invitación creada' } } } },
      '/api/client': {
        get: { summary: 'Listar clientes con paginación y filtros', responses: { 200: { description: 'Listado paginado de clientes' } } },
        post: { summary: 'Crear cliente', responses: { 201: { description: 'Cliente creado' } } }
      },
      '/api/client/archived': { get: { summary: 'Listar clientes archivados', responses: { 200: { description: 'Clientes archivados' } } } },
      '/api/client/{id}': {
        get: { summary: 'Obtener cliente', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Cliente encontrado' }, 404: { $ref: '#/components/responses/NotFound' } } },
        put: { summary: 'Actualizar cliente', responses: { 200: { description: 'Cliente actualizado' } } },
        delete: { summary: 'Archivar o borrar cliente', responses: { 200: { description: 'Cliente eliminado' } } }
      },
      '/api/client/{id}/restore': { patch: { summary: 'Restaurar cliente archivado', responses: { 200: { description: 'Cliente restaurado' } } } },
      '/api/project': {
        get: { summary: 'Listar proyectos con paginación y filtros', responses: { 200: { description: 'Listado paginado de proyectos' } } },
        post: { summary: 'Crear proyecto', responses: { 201: { description: 'Proyecto creado' } } }
      },
      '/api/project/archived': { get: { summary: 'Listar proyectos archivados', responses: { 200: { description: 'Proyectos archivados' } } } },
      '/api/project/{id}': {
        get: { summary: 'Obtener proyecto', responses: { 200: { description: 'Proyecto encontrado' } } },
        put: { summary: 'Actualizar proyecto', responses: { 200: { description: 'Proyecto actualizado' } } },
        delete: { summary: 'Archivar o borrar proyecto', responses: { 200: { description: 'Proyecto eliminado' } } }
      },
      '/api/project/{id}/restore': { patch: { summary: 'Restaurar proyecto archivado', responses: { 200: { description: 'Proyecto restaurado' } } } },
      '/api/deliverynote': {
        get: { summary: 'Listar albaranes con paginación y filtros', responses: { 200: { description: 'Listado paginado de albaranes' } } },
        post: { summary: 'Crear albarán de material u horas', responses: { 201: { description: 'Albarán creado' } } }
      },
      '/api/deliverynote/{id}': {
        get: { summary: 'Obtener albarán con populate', responses: { 200: { description: 'Albarán encontrado' } } },
        delete: { summary: 'Borrar albarán no firmado', responses: { 200: { description: 'Albarán borrado' }, 409: { $ref: '#/components/responses/Conflict' } } }
      },
      '/api/deliverynote/pdf/{id}': { get: { summary: 'Descargar PDF del albarán', responses: { 200: { description: 'PDF generado' } } } },
      '/api/deliverynote/{id}/sign': { patch: { summary: 'Firmar albarán, subir firma y generar PDF', responses: { 200: { description: 'Albarán firmado' }, 409: { $ref: '#/components/responses/Conflict' } } } }
    }
  },
  apis: ['./src/routes/*.js']
});
