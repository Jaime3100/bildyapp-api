# Memoria técnica — BildyApp API

**Autor:** Jaime Pérez  
**Proyecto:** BildyApp API  
**Tecnología principal:** Node.js, Express, MongoDB y Mongoose

## 1. Objetivo

El objetivo del proyecto es desarrollar el backend de BildyApp, una API REST para digitalizar albaranes entre clientes y proveedores. La aplicación permite gestionar usuarios, compañías, clientes, proyectos y albaranes, incluyendo autenticación JWT, generación de PDF y firma de albaranes.

La práctica final amplía la parte intermedia de usuarios y añade la lógica de clientes, proyectos y albaranes, junto con documentación Swagger, tests, Socket.IO, Docker y subida/generación de archivos.

## 2. Tecnologías utilizadas

| Tecnología | Uso en el proyecto |
|---|---|
| Node.js 22+ | Runtime de JavaScript |
| Express 5 | Framework HTTP |
| MongoDB Atlas | Base de datos en la nube |
| Mongoose | ODM para modelos y relaciones |
| Zod | Validación de entrada |
| JWT | Autenticación stateless |
| bcryptjs | Cifrado de contraseñas |
| Multer | Recepción de archivos |
| Sharp | Optimización de imágenes |
| pdfkit | Generación de PDF |
| Swagger | Documentación interactiva |
| Socket.IO | Eventos en tiempo real |
| Jest + Supertest | Tests de integración |
| Docker | Contenedorización |
| GitHub Actions | CI básico |

## 3. Arquitectura del proyecto

La API sigue una arquitectura MVC:

```text
src/config       configuración y conexión a MongoDB
src/models       modelos Mongoose
src/controllers  lógica de negocio
src/routes       rutas Express
src/middleware   autenticación, validación, errores y subida de archivos
src/validators   esquemas Zod
src/services     PDF, storage, email, sockets, Slack
src/utils        AppError y utilidades de consulta
```

Esta estructura separa responsabilidades y facilita el mantenimiento.

## 4. Modelos de datos

### User

Representa al usuario. Incluye email, contraseña cifrada, rol, estado de verificación, compañía, dirección, refresh tokens y soft delete. Tiene un virtual `fullName`.

### Company

Representa la empresa. Una compañía puede tener varios usuarios. El usuario que la crea es `owner` y tiene rol `admin`.

### Client

Representa un cliente de la compañía. Está asociado a `user` y `company`, y tiene CIF, email, teléfono, dirección y soft delete.

### Project

Representa un proyecto asociado a un cliente. Incluye `projectCode`, estado activo, notas y dirección.

### DeliveryNote

Representa un albarán. Puede ser de tipo `hours` o `material`, se asocia a usuario, compañía, cliente y proyecto. Puede firmarse y guardar `signatureUrl` y `pdfUrl`.

## 5. Seguridad y validación

La API incluye:

- Helmet para cabeceras HTTP seguras.
- Rate limiting para reducir abuso.
- Sanitización NoSQL para evitar inyección en queries.
- JWT para rutas protegidas.
- bcryptjs para contraseñas.
- Zod para validar body, params y query.
- AppError para errores controlados.

## 6. Flujo funcional probado

### Paso 1. Arranque del servidor

Comando:

```powershell
npm run dev
```

Resultado observado:

```text
Conectado a MongoDB
BildyApp API escuchando en http://localhost:3000
Swagger disponible en http://localhost:3000/api-docs
```

### Paso 2. Health check

Request:

```http
GET http://localhost:3000/health
```

Resultado:

```json
{
  "success": true,
  "status": "ok",
  "db": "connected"
}
```

Conclusión: servidor y conexión MongoDB funcionando.

### Paso 3. Registro de usuario

Request:

```http
POST http://localhost:3000/api/user/register
Content-Type: application/json
```

Body:

```json
{
  "email": "jaime.test@example.com",
  "password": "Password123"
}
```

Resultado esperado: status 201, usuario creado en `pending`, access token y refresh token.

### Paso 4. Validación del email

El código se muestra por consola si no hay SMTP configurado.

Request:

```http
PUT http://localhost:3000/api/user/validation
Authorization: Bearer <accessToken>
Content-Type: application/json
```

Body:

```json
{
  "code": "151559"
}
```

Resultado observado: `200 OK`, usuario verificado.

### Paso 5. Datos personales

Request:

```http
PUT http://localhost:3000/api/user/register
Authorization: Bearer <accessToken>
Content-Type: application/json
```

Body:

```json
{
  "name": "Jaime",
  "lastName": "Pérez",
  "nif": "12345678Z",
  "address": {
    "street": "Calle Mayor",
    "number": "10",
    "postal": "28001",
    "city": "Madrid",
    "province": "Madrid"
  }
}
```

Resultado observado: `200 OK`.

### Paso 6. Crear compañía

Request:

```http
PATCH http://localhost:3000/api/user/company
Authorization: Bearer <accessToken>
Content-Type: application/json
```

Body:

```json
{
  "name": "BildyApp Demo SL",
  "cif": "B12345678",
  "isFreelance": false,
  "address": {
    "street": "Calle Empresa",
    "number": "20",
    "postal": "28002",
    "city": "Madrid",
    "province": "Madrid"
  }
}
```

Resultado observado: `200 OK`, compañía creada y asociada al usuario.

### Paso 7. Obtener usuario con populate

Request:

```http
GET http://localhost:3000/api/user
Authorization: Bearer <accessToken>
```

Resultado observado: `200 OK`, usuario devuelto con compañía populada y `fullName`.

### Paso 8. Crear cliente

Request:

```http
POST http://localhost:3000/api/client
Authorization: Bearer <accessToken>
Content-Type: application/json
```

Body:

```json
{
  "name": "Cliente Demo SL",
  "cif": "B87654321",
  "email": "cliente@example.com",
  "phone": "600123123",
  "address": {
    "street": "Calle Cliente",
    "number": "5",
    "postal": "28003",
    "city": "Madrid",
    "province": "Madrid"
  }
}
```

Resultado observado: `201 Created`.

### Paso 9. Listar clientes

Request:

```http
GET http://localhost:3000/api/client?page=1&limit=10&sort=-createdAt
Authorization: Bearer <accessToken>
```

Resultado observado: `200 OK` con paginación.

### Paso 10. Crear proyecto

Request:

```http
POST http://localhost:3000/api/project
Authorization: Bearer <accessToken>
Content-Type: application/json
```

Body:

```json
{
  "client": "<clientId>",
  "name": "Reforma oficina",
  "projectCode": "PROY-001",
  "email": "obra@example.com",
  "notes": "Proyecto de prueba para la defensa",
  "active": true,
  "address": {
    "street": "Calle Obra",
    "number": "15",
    "postal": "28004",
    "city": "Madrid",
    "province": "Madrid"
  }
}
```

Resultado observado: `201 Created`.

### Paso 11. Crear albarán de horas

Request:

```http
POST http://localhost:3000/api/deliverynote
Authorization: Bearer <accessToken>
Content-Type: application/json
```

Body:

```json
{
  "project": "<projectId>",
  "format": "hours",
  "description": "Trabajos de instalación eléctrica",
  "workDate": "2026-07-02",
  "hours": 8,
  "workers": [
    { "name": "Operario 1", "hours": 4 },
    { "name": "Operario 2", "hours": 4 }
  ]
}
```

Resultado observado: `201 Created`.

### Paso 12. Listar albaranes

Request:

```http
GET http://localhost:3000/api/deliverynote?page=1&limit=10&sort=-workDate
Authorization: Bearer <accessToken>
```

Resultado observado: `200 OK`.

### Paso 13. Descargar PDF

Request:

```http
GET http://localhost:3000/api/deliverynote/pdf/<deliveryNoteId>
Authorization: Bearer <accessToken>
```

Resultado observado: la API devuelve `200 OK`. Thunder Client gratuito no permite ver binarios, por lo que el PDF se comprueba con PowerShell:

```powershell
Invoke-WebRequest `
  -Uri "http://localhost:3000/api/deliverynote/pdf/<deliveryNoteId>" `
  -Headers @{ Authorization = "Bearer $token" } `
  -OutFile ".\albaran.pdf"
```

### Paso 14. Firmar albarán

Thunder Client gratuito no permite enviar archivos, por lo que se usó `curl`:

```powershell
curl.exe -X PATCH "http://localhost:3000/api/deliverynote/<deliveryNoteId>/sign" `
  -H "Authorization: Bearer $token" `
  -F "signature=@requests/signature.png"
```

Resultado observado: el albarán queda con:

```json
{
  "signed": true,
  "signedAt": "2026-07-02T11:47:50.309Z",
  "signatureUrl": "/uploads/signatures/signature-<id>.webp"
}
```

Nota: se corrigió el código para que las nuevas firmas se guarden como PNG y pdfkit pueda insertarlas sin error.

### Paso 15. Comprobar albarán firmado

Request:

```http
GET http://localhost:3000/api/deliverynote/<deliveryNoteId>
Authorization: Bearer <accessToken>
```

Resultado observado: `signed: true`, datos de usuario, cliente y proyecto populados.

### Paso 16. Regla de negocio: no borrar firmado

Request:

```http
DELETE http://localhost:3000/api/deliverynote/<deliveryNoteId>
Authorization: Bearer <accessToken>
```

Resultado esperado:

```json
{
  "success": false,
  "error": {
    "code": "CONFLICT",
    "message": "No se puede borrar un albarán firmado"
  }
}
```

## 7. Documentación Swagger

La documentación está disponible en:

```text
http://localhost:3000/api-docs
```

Permite consultar y probar endpoints desde navegador.

## 8. Tests

El proyecto incluye tests con Jest, Supertest y mongodb-memory-server. Comandos:

```bash
npm run check
npm test
npm run test:coverage
```

En algunos entornos puede fallar `mongodb-memory-server` si no puede descargar el binario de MongoDB, pero en un entorno con internet o GitHub Actions debería ejecutarse correctamente.

## 9. Docker y CI/CD

Se incluye:

- `Dockerfile` para construir la API.
- `docker-compose.yml` para levantar Node y MongoDB.
- `.github/workflows/test.yml` para ejecutar check y tests en cada push.

## 10. Problemas encontrados y solución

### Problema 1. npm install fallaba

Se solucionó configurando el registro oficial de npm con `.npmrc`:

```text
registry=https://registry.npmjs.org/
```

### Problema 2. MongoDB Atlas no conectaba por DNS SRV

Se solucionó usando la Legacy URI String de Atlas (`mongodb://...`) en lugar de `mongodb+srv://...`.

### Problema 3. Thunder Client gratuito no permite binarios ni archivos

Se comprobó PDF y firma con PowerShell/curl.

### Problema 4. Firma en WebP no compatible con pdfkit

Se cambió el procesamiento de firma para guardarla como PNG.

## 11. Conclusión

El proyecto cumple el flujo principal de BildyApp: autenticación, onboarding, gestión de clientes, gestión de proyectos, creación de albaranes, generación de PDF, firma y bloqueo de albaranes firmados. Además, integra documentación, tests, WebSockets, Docker y CI/CD.
