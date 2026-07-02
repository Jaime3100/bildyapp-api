# Guía de defensa del código — BildyApp API

## Idea principal del proyecto

BildyApp es una API REST multiempresa para digitalizar albaranes. El usuario se registra, valida su email, crea o se une a una compañía, crea clientes, crea proyectos asociados a clientes y finalmente genera albaranes de horas o materiales. Los albaranes pueden firmarse y descargarse en PDF.

La decisión de diseño más importante es que todos los recursos de negocio incluyen `company`. Gracias a eso, cada consulta filtra por la compañía del usuario autenticado y se evita que un usuario acceda a datos de otra empresa.

## Arquitectura MVC

El proyecto está organizado en:

```text
src/config       configuración y MongoDB
src/models       esquemas de Mongoose
src/controllers  lógica de cada endpoint
src/routes       definición de rutas Express
src/middleware   auth, validación, errores, uploads
src/validators   esquemas Zod
src/services     PDF, storage, mail, sockets, logs
src/utils        utilidades como AppError y paginación
```

Esta separación facilita defender el proyecto porque cada carpeta tiene una responsabilidad clara.

## Fragmentos clave para explicar

### 1. Entrada de la aplicación

```js
await connectDatabase();
server = http.createServer(app);
io = new Server(server, { cors: { origin: config.corsOrigin } });
initializeSocket(io);
server.listen(config.port);
```

Explicación: primero se valida la configuración, después se conecta MongoDB, se crea el servidor HTTP, se añade Socket.IO y finalmente se levanta Express. También hay `graceful shutdown` para cerrar MongoDB y Socket.IO cuando se detiene el proceso.

### 2. Middlewares globales de seguridad

```js
app.use(helmet());
app.use(cors({ origin: config.corsOrigin }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 100 }));
app.use(express.json({ limit: '2mb' }));
```

Explicación: Helmet añade cabeceras de seguridad, CORS controla el origen de las peticiones, rate limit limita abusos y Express JSON permite recibir cuerpos JSON.

### 3. Autenticación JWT

```js
const authHeader = req.headers.authorization;
if (!authHeader?.startsWith('Bearer ')) {
  return next(AppError.unauthorized('Falta la cabecera Authorization con Bearer token'));
}
const token = authHeader.split(' ')[1];
const payload = jwt.verify(token, config.jwt.accessSecret);
const user = await User.findOne({ _id: payload.sub, deleted: false });
req.user = user;
```

Explicación: todas las rutas protegidas reciben `Authorization: Bearer <token>`. Se verifica la firma JWT, se busca el usuario y se guarda en `req.user` para que los controladores sepan quién hace la petición.

### 4. Modelo User

```js
userSchema.virtual('fullName').get(function getFullName() {
  return [this.name, this.lastName].filter(Boolean).join(' ') || null;
});

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, config.bcryptSaltRounds);
  next();
});
```

Explicación: `fullName` es un virtual de Mongoose que no se guarda en base de datos, sino que se calcula. El hook `pre('save')` cifra automáticamente la contraseña antes de guardar el usuario.

### 5. Registro y tokens

```js
const accessToken = jwt.sign(
  { sub: user._id.toString(), role: user.role, status: user.status },
  config.jwt.accessSecret,
  { expiresIn: config.jwt.accessExpiresIn }
);
```

Explicación: al registrarse o iniciar sesión se emite un access token de corta duración. También se emite un refresh token, guardado en el usuario, para renovar sesión.

### 6. Compañía como límite de seguridad

```js
const client = await Client.create({
  ...req.body,
  user: req.user._id,
  company: req.user.company
});
```

Explicación: el cliente no se crea con una compañía escrita manualmente por el usuario, sino con la compañía del token. Eso evita manipulación de IDs y refuerza el aislamiento multiempresa.

### 7. Crear proyecto validando cliente

```js
const client = await Client.findOne({ _id: clientId, company, deleted: false });
if (!client) throw AppError.badRequest('El cliente indicado no existe en esta compañía');
```

Explicación: antes de crear un proyecto se comprueba que el cliente existe, no está archivado y pertenece a la misma compañía.

### 8. Crear albarán

```js
const project = await assertProjectBelongsToCompany(req.body.project, req.user.company);
const payload = {
  ...req.body,
  user: req.user._id,
  company: req.user.company,
  client: project.client._id,
  project: project._id
};
```

Explicación: el albarán siempre nace desde un proyecto válido. El cliente se obtiene desde el proyecto, no se confía en que el usuario mande un cliente cualquiera.

### 9. Firma del albarán

```js
const optimizedSignature = await sharp(req.file.buffer)
  .resize({ width: 800, withoutEnlargement: true })
  .png()
  .toBuffer();
```

Explicación: la imagen se recibe con Multer, se procesa con Sharp, se convierte a PNG y se guarda localmente o en Cloudinary. Se usa PNG porque pdfkit lo inserta correctamente en el PDF.

### 10. Regla de negocio: albarán firmado bloqueado

```js
if (deliveryNote.signed) {
  throw AppError.conflict('No se puede borrar un albarán firmado');
}
```

Explicación: no basta con hacer CRUD. La aplicación aplica una regla real de negocio: cuando un albarán se firma, queda bloqueado y no se puede borrar.

### 11. PDF

```js
doc.fontSize(20).text('BildyApp - Albarán', { align: 'center' });
doc.text(`Formato: ${note.format === 'hours' ? 'Horas' : 'Materiales'}`);
```

Explicación: pdfkit genera un documento con datos del usuario, cliente, proyecto y detalle del albarán. Si está firmado, añade la firma.

### 12. Socket.IO

```js
emitToCompany(req.user.company, 'deliverynote:new', {
  deliveryNoteId: deliveryNote._id.toString()
});
```

Explicación: los eventos se emiten a una room por compañía. Así solo los usuarios de la misma compañía reciben eventos de sus clientes, proyectos o albaranes.

## Preguntas típicas de defensa

### ¿Por qué usas JWT?

Porque la API es stateless. El servidor verifica la firma del token en cada petición y sabe qué usuario está actuando sin mantener sesión en memoria.

### ¿Por qué todos los modelos tienen company?

Para implementar multiempresa. Así filtro por `company` y evito fugas de datos entre compañías.

### ¿Por qué usas Zod?

Para validar entrada antes de llegar a la lógica de negocio. Zod permite normalizar datos, validar ObjectId y devolver errores claros.

### ¿Qué diferencia hay entre soft delete y hard delete?

Soft delete marca `deleted: true` y permite restaurar. Hard delete elimina de MongoDB. Uso soft delete para clientes y proyectos archivables.

### ¿Por qué el albarán firmado no se puede borrar?

Porque representa un documento aceptado. Si se pudiera borrar después de firmar, se rompería la trazabilidad.

### ¿Cómo demuestras que el PDF funciona si Thunder Client gratis no muestra binarios?

Thunder Client muestra que el endpoint responde 200, pero para guardar binarios uso PowerShell con `Invoke-WebRequest -OutFile albaran.pdf`.
