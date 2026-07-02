# BildyApp API

API REST de BildyApp para gestionar usuarios, compañías, clientes, proyectos y albaranes. Incluye autenticación JWT, validación con Zod, MongoDB/Mongoose, subida de archivos, generación de PDF, Swagger, Socket.IO, Docker y tests.

## Requisitos

- Node.js 22+
- npm
- MongoDB Atlas o MongoDB local/Docker

## Instalación

```bash
npm install
cp .env.example .env
```

Rellena `.env` con tus credenciales reales. No subas `.env` a GitHub.

## Ejecución

```bash
npm run dev
```

Comprobación:

```http
GET http://localhost:3000/health
```

Swagger:

```text
http://localhost:3000/api-docs
```

## Tests

```bash
npm run check
npm test
npm run test:coverage
```

## Docker

```bash
docker compose up --build
```

## Endpoints principales

- `POST /api/user/register`
- `PUT /api/user/validation`
- `POST /api/user/login`
- `PATCH /api/user/company`
- `GET /api/user`
- `POST /api/client`
- `GET /api/client`
- `POST /api/project`
- `GET /api/project`
- `POST /api/deliverynote`
- `GET /api/deliverynote`
- `GET /api/deliverynote/pdf/:id`
- `PATCH /api/deliverynote/:id/sign`
- `DELETE /api/deliverynote/:id`

## Nota de seguridad

El archivo `.env` contiene secretos reales y está excluido por `.gitignore`. Usa `.env.example` como plantilla.
