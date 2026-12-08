# ShipNow API

API backend para gestionar **usuarios, productos, pedidos y entregas** de una plataforma de envíos. Permite crear y actualizar pedidos y entregas (cada uno con su estado, que funciona como seguimiento del envío), asociar documentos a los usuarios y comprobantes a las entregas, generar datos simulados y consultar todo desde una documentación interactiva con Swagger.

> **Sobre los términos de la consigna:** en ShipNow los "envíos" se representan con **pedidos** (`/api/orders`) y **entregas** (`/api/deliveries`). El seguimiento ("tracking") es el estado de cada uno, que se consulta con `GET /:id` y se actualiza con `PUT /:id`. Los comprobantes se cargan en `POST /api/deliveries/:id/proof`.

## Tecnologías

- **Node.js 24** y **Express 5**
- **MongoDB** con **Mongoose**
- **Winston** (logging con rotación diaria de archivos)
- **Multer** (carga de archivos)
- **Swagger** (`swagger-jsdoc` y `swagger-ui-express`)
- **Mocha, Chai y Supertest** (tests funcionales)
- **Faker** (datos simulados) y **bcrypt** (hash de contraseñas)
- **Docker** y **Docker Compose**

## Arquitectura

El proyecto utiliza una arquitectura por capas:

- **Controllers:** gestionan las solicitudes HTTP y las respuestas.
- **Services:** contienen la lógica de negocio y las validaciones.
- **Repositories:** encapsulan las consultas a MongoDB mediante Mongoose.
- **Models:** definen los esquemas de datos.
- **Config:** centraliza y valida las variables de entorno.
- **Constants:** centraliza los valores inmutables del dominio, como estados, roles y la configuración de carga de archivos.
- **Middlewares:** logger HTTP, manejo global de errores y la configuración centralizada de Multer (`src/middlewares/uploadMiddleware.js`).

Esta separación permite mantener el código modular, facilita las pruebas y reduce el acoplamiento entre capas. Los Services aplican las reglas de negocio, mientras que los Repositories se encargan exclusivamente del acceso a los datos.

## Instalación y ejecución

1. Clonar el repositorio:

   ```bash
   git clone https://github.com/melisazatta/shipnow-app.git
   cd shipnow-app
   ```

2. Instalar las dependencias:

   ```bash
   npm install
   ```

3. Crear el archivo `.env` a partir de `.env.example` y completar las variables necesarias:

   ```env
   PORT=8080
   NODE_ENV=development
   MONGODB_URI=tu_uri_de_mongodb          # base de desarrollo, ej. .../shipnow
   MONGODB_URI_TEST=tu_uri_de_testing     # base de testing, debe terminar en _test
   JWT_SECRET=tu_secreto_jwt
   # UPLOADS_DIR=uploads                  # opcional: carpeta de archivos subidos
   ```

4. Iniciar el servidor:

   ```bash
   npm run dev
   ```

La configuración valida las variables de entorno al iniciar la aplicación. Si falta una variable crítica, el servidor muestra un error descriptivo y no arranca.

## API

Los endpoints están organizados por recursos y conectados a sus respectivos Controllers, Services y Repositories.

La API utiliza MongoDB como base de datos y Mongoose para la definición de modelos y el acceso a los datos.

### Endpoints principales

La referencia completa, con parámetros, cuerpos y respuestas, está en Swagger: `http://localhost:8080/api/docs`.

| Recurso | Endpoints |
|---|---|
| Usuarios | `GET /api/users`, `GET /api/users/:id`, `POST /api/users`, `PUT /api/users/:id`, `DELETE /api/users/:id`, `POST /api/users/:id/documents` (carga de documento) |
| Productos | `GET /api/products`, `GET /api/products/:id`, `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id` |
| Pedidos | `GET /api/orders`, `GET /api/orders/:id`, `POST /api/orders`, `PUT /api/orders/:id` (estado), `DELETE /api/orders/:id` |
| Entregas | `GET /api/deliveries`, `GET /api/deliveries/:id`, `POST /api/deliveries`, `PUT /api/deliveries/:id`, `DELETE /api/deliveries/:id`, `POST /api/deliveries/:id/proof` (carga de comprobante) |
| Mocks (no en producción) | `GET /api/mocks/users`, `/drivers`, `/orders`, `/deliveries`, `POST /api/mocks/seed` |
| Logger (no en producción) | `GET /api/loggerTest` |
| Health check | `GET /api/health` |
| Documentación | `GET /api/docs` |

Los listados (`GET` de usuarios, productos, pedidos y entregas) están paginados; ver [Performance](#performance).

### Usuarios y contraseñas

- Las contraseñas se guardan con hash **bcrypt** (costo 10): nunca en texto plano. Las respuestas de los endpoints de usuarios (listado, detalle, alta y actualización) no incluyen el campo `password`.
- `POST /api/users` crea siempre usuarios con rol `customer`.
- `PUT /api/users/:id` no permite modificar `password` ni `role`: si se envían, se ignoran.
- La API no incluye login ni autenticación (el `JWT_SECRET` queda reservado para ese fin) ni un endpoint para cambiar la contraseña.

## Mocking y datos de prueba

Router: `/api/mocks`.

Permite generar datos ficticios sin guardarlos en MongoDB y cargar datos de prueba mediante un seed.

### Endpoints disponibles

**GET - Generación de datos (sin guardar en MongoDB)**

- `GET /api/mocks/users?qty=2` — Genera usuarios.
- `GET /api/mocks/drivers?qty=2` — Genera repartidores.
- `GET /api/mocks/orders?qty=2` — Genera pedidos.
- `GET /api/mocks/deliveries?qty=2` — Genera entregas.

**POST - Carga de datos en MongoDB**

- `POST /api/mocks/seed?qty=10` — Inserta usuarios, pedidos y entregas.

El parámetro `qty` es opcional. Por defecto genera 10 registros y permite un máximo de 50.

### Características

- Usuarios con roles válidos.
- Pedidos con estados y prioridades permitidos.
- Entregas relacionadas con sus pedidos y repartidores.
- Contraseñas almacenadas con hash bcrypt.
- Los pedidos cancelados no generan entregas, por lo que la cantidad de entregas puede ser menor que la cantidad de pedidos.

### Ejemplos de uso

- "http://localhost:8080/api/mocks/users?qty=2"
- "http://localhost:8080/api/mocks/orders?qty=5"
- POST "http://localhost:8080/api/mocks/seed?qty=10"

## Carga de archivos (Multer)

Permite subir documentos de usuario y comprobantes de entrega mediante `multipart/form-data`. El archivo se guarda en el servidor y en MongoDB se registran **solo sus metadatos**, asociados a la entidad (usuario o entrega). Nunca se guarda el archivo dentro de la base.

### Endpoints

| Endpoint | Campo del archivo | Campos adicionales | Qué hace |
|---|---|---|---|
| `POST /api/users/:id/documents` | `document` | `type` (opcional): `user_document` (por defecto) o `driver_license` | Guarda el documento en `uploads/documents` y lo registra en `documents` del usuario. |
| `POST /api/deliveries/:id/proof` | `proof` | ninguno | Guarda el comprobante en `uploads/proofs` y lo registra en `proofs` de la entrega. |

Ambos devuelven la entidad actualizada: `{ status, message, payload }`.

Reglas:

- Formatos aceptados: **PDF, JPG y PNG**. Tamaño máximo: **5 MB**. Un archivo por petición.
- La licencia de conducir (`driver_license`) solo la puede subir un usuario con rol `driver`.
- Si la validación falla después de que Multer guardó el archivo, el archivo se borra del servidor: no quedan archivos huérfanos.

### Configuración de Multer

Está centralizada en `src/middlewares/uploadMiddleware.js` (los routers solo importan el uploader que necesitan) y usa los valores de `UPLOAD_CONFIG` en `src/constants/index.js`:

- **Dónde se guarda:** `<UPLOADS_DIR>/<subcarpeta>`. Por defecto `uploads/`, y `uploads/test/` durante los tests.
- **Cómo se nombra:** `<timestamp>-<número aleatorio>.<extensión>`. Nunca se usa el nombre original en disco.
- **Tipos aceptados y tamaño máximo:** `UPLOAD_CONFIG.ALLOWED_MIME_TYPES` y `UPLOAD_CONFIG.MAX_FILE_SIZE`.
- **Errores de carga:** los de Multer (tamaño, campo inesperado) y los de disco se traducen en el `errorHandler` global a errores del diccionario.

### Estructura de carpetas

```
uploads/
├── documents/   documentos y licencias de usuario
├── receipts/    comprobantes de pedidos (uploader disponible)
└── proofs/      comprobantes de entrega
```

`uploads/` está en `.gitignore`: los archivos subidos no se suben al repositorio. Las carpetas se crean solas al iniciar la aplicación.

### Metadatos que se guardan

| Campo | Descripción |
|---|---|
| `originalName` | Nombre original del archivo |
| `fileName` | Nombre generado por el servidor |
| `path` | Ruta del archivo en el servidor |
| `mimeType` | Tipo MIME |
| `size` | Tamaño en bytes |
| `type` | Tipo de documento: `user_document`, `driver_license` o `delivery_proof` |
| `uploadedAt` | Fecha de carga |

### Errores de carga de archivos

Responden con el mismo formato que el resto de la API (ver "Manejo de errores").

| Situación | Status | `name` | `code` |
|---|---|---|---|
| No se envió el archivo | 400 | `FileRequired` | 6 |
| Tipo de documento inválido | 400 | `InvalidDocumentType` | 6 |
| El campo del archivo no es el esperado (`document` / `proof`) | 400 | `UnexpectedFileField` | 6 |
| Otro error de Multer | 400 | `FileUploadError` | 6 |
| ID inválido | 400 | `InvalidId` | 2 |
| Un usuario que no es driver sube una licencia | 403 | `DocumentNotAllowed` | 6 |
| Usuario o entrega no encontrados | 404 | `UserNotFound` / `DeliveryNotFound` | 4 |
| Archivo mayor a 5 MB | 413 | `FileTooLarge` | 6 |
| Formato no permitido | 415 | `InvalidFileType` | 2 |
| Falla al guardar en disco | 500 | `FileSaveError` | 8 |

### Logging

- `info`: documento cargado, y comprobante asociado a una entrega.
- `warning`: intento de subir un tipo de archivo no permitido, y errores de carga 4xx capturados por el `errorHandler`.
- `error`: fallas al guardar el archivo (5xx).

### Cómo probarlo

Con Swagger (`/api/docs`) usando **Try it out** y eligiendo el archivo, con Postman (**Body → form-data**, el campo del archivo en tipo *File*) o con curl:

```bash
curl -X POST http://localhost:8080/api/users/<id>/documents \
  -F "document=@./dni.pdf" \
  -F "type=user_document"

curl -X POST http://localhost:8080/api/deliveries/<id>/proof \
  -F "proof=@./comprobante.pdf"
```

Ejemplo de respuesta (comprobante de entrega, abreviada):

```json
{
  "status": "success",
  "message": "Comprobante subido exitosamente",
  "payload": {
    "_id": "6aeadef9eff017f303961a4a",
    "status": "pending",
    "proofs": [
      {
        "originalName": "comprobante.pdf",
        "fileName": "1794449765149-586089037.pdf",
        "path": "uploads/proofs/1794449765149-586089037.pdf",
        "mimeType": "application/pdf",
        "size": 48213,
        "type": "delivery_proof",
        "uploadedAt": "2026-11-12T15:20:11.391Z"
      }
    ]
  }
}
```

## Manejo de errores

Los errores se detectan en los Services (con errores personalizados del diccionario en `utils/errors.js`) y la respuesta al cliente sale únicamente del middleware global `errorHandler`.

### Estructura de la respuesta de error

```json
{
  "status": "error",
  "error": {
    "name": "InvalidQuantity",
    "code": 6,
    "message": "qty debe ser mayor a 0"
  }
}
```

- `name`: identifica el error (ej. `UserNotFound`, `InvalidQuantity`).
- `code`: categoría (`1` ruta, `2` tipo inválido, `3` base de datos, `4` no encontrado, `5` ya existe, `6` propiedad inválida, `7` configuración, `8` error al guardar un archivo).
- `message`: descripción legible. El status HTTP coincide con el del diccionario.

### Cómo probar los casos inválidos

| Request | Status | `name` |
|---|---|---|
| `GET /api/mocks/users?qty=abc` | 400 | `InvalidQuantity` |
| `GET /api/mocks/users?qty=-5` | 400 | `InvalidQuantity` |
| `GET /api/mocks/users?qty=999` | 400 | `InvalidQuantity` |
| `POST /api/mocks/seed` con MongoDB caído | 500 | `DatabaseError` |
| `GET /api/users/<id inexistente>` | 404 | `UserNotFound` |
| `POST /api/products` con `price: -5` | 400 | `InvalidPrice` |
| `GET /api/ruta-inexistente` | 404 | `RouteNotFound` |

## Logging

Se usa **Winston** como logger centralizado (`src/utils/logger.js`), con rotación diaria de archivos mediante `winston-daily-rotate-file`.

### Niveles

De mayor a menor gravedad: `fatal`, `error`, `warning`, `info`, `http`, `debug`.

El logger registra el nivel configurado y todos los más graves.

### Cómo probarlo

`GET /api/loggerTest` genera un log de cada nivel (solo fuera de producción). Aparecen en la consola y se guardan en los archivos de log según su nivel.

También se registran: inicio del servidor, conexión a MongoDB, creación de usuarios y pedidos, generación de mocks, carga de archivos y errores capturados por el middleware global (4xx como `warning`, 5xx como `error`).

### Archivos de logs

- `logs/error-AAAA-MM-DD.log`: solo los niveles `error` y `fatal`.
- `logs/combined-AAAA-MM-DD.log`: toda la actividad desde el nivel configurado en `LOG_LEVEL`.
- Rotación diaria, conservando 14 días.
- `logs/` y `*.log` están en `.gitignore`: los archivos generados no se suben al repositorio.

### Según el entorno

| Entorno | Nivel por defecto | Formato de consola |
|---|---|---|
| `development` | `debug` | Texto legible con colores |
| `production` | `info` | JSON |

La variable opcional `LOG_LEVEL` fuerza un nivel y tiene prioridad sobre el entorno.

**Consola:** solo se usa en desarrollo y testing. En producción se apaga por defecto y los logs quedan en los archivos; con `LOG_TO_CONSOLE=true` se vuelve a activar (en formato JSON), algo útil en Docker para usar `docker logs` o `docker compose logs`.

## Documentación de API (Swagger)

La API cuenta con documentación interactiva mediante Swagger UI, disponible en:

`http://localhost:8080/api/docs`

Permite consultar y probar los endpoints de los módulos **Users, Products, Orders, Deliveries y Health** (y, fuera de producción, **Mocks y Logger**), incluyendo parámetros, cuerpos de petición, respuestas y errores. Los endpoints de carga de archivos están documentados como `multipart/form-data`, con el nombre del campo del archivo, los campos adicionales, los formatos aceptados, la respuesta exitosa y los errores posibles.

La documentación utiliza OpenAPI y schemas reutilizables.

## Testing

### Herramientas
- **Mocha**: organiza y ejecuta los tests.
- **Chai**: aserciones (`expect`).
- **Supertest**: peticiones HTTP contra la app Express, sin abrir un puerto
  (`app.js` está separado de `server.js`).

### Cómo ejecutar los tests
```bash
npm ci        # instala todas las dependencias, incluidas las de desarrollo (mocha, chai, supertest, cross-env)
npm test
```

Los tests necesitan las dependencias de desarrollo: si se instala solo con las de producción (`--omit=dev`, o con `NODE_ENV=production` en el entorno), `npm test` falla con `cross-env: not found`. En ese caso, usar `npm ci --include=dev`.

`npm test` fija `NODE_ENV=test`, silencia los logs y corre `tests/**/*.test.js`.

### Módulos cubiertos
| Archivo | Cubre |
|---|---|
| `tests/usersEndpoint.test.js` | Usuarios: crear, listar, buscar por ID, actualizar, eliminar |
| `tests/ordersEndpoint.test.js` | Pedidos: listar, crear, buscar por ID, actualizar estado, eliminar |
| `tests/deliveriesEndpoint.test.js` | Entregas: listar, crear, buscar por ID, actualizar, eliminar |
| `tests/mocksEndpoint.test.js` | Mocks (users, drivers, orders, deliveries) y `POST /api/mocks/seed` |
| `tests/generalEndpoint.test.js` | Logger, health check, Swagger (`/api/docs/`) y rutas inexistentes |
| `tests/pagination.test.js` | Paginación y filtros de los listados (unitarios) |
| `tests/config.test.js` | Validación de las variables de entorno al iniciar |
| `tests/internalEndpoints.test.js` | Criterio por entorno: Swagger, mocks y loggerTest |
| `tests/uploadsEndpoint.test.js` | Carga de archivos: documentos de usuario y comprobantes de entrega |

Cada recurso tiene casos exitosos y de error (datos incompletos, recurso inexistente, estado inválido, qty inválida, ruta inexistente). En los errores se valida el status HTTP y el formato { status, error: { name, code, message } } definido en src/utils/errors.js. También se verifica que Swagger documente los comportamientos probados.

Los tests de carga cubren la subida correcta (archivo guardado y solo metadatos en la base), archivo faltante, tipo de documento inválido, entidad inexistente, formato no permitido, tamaño excedido y campo inesperado. Los archivos de prueba se guardan en `uploads/test/` y se borran al terminar cada test.

### Base de datos de testing
**Sí, se requiere una base separada.** Los tests usan `MONGODB_URI_TEST`, que debe
apuntar a una base cuyo nombre termine en `_test` (por ejemplo `shipnow_test`).
Si no termina en `_test`, los tests se abortan antes de borrar nada.

Los datos se crean dentro de cada test y se limpian con hooks
(`before` / `beforeEach` / `after`), por lo que la suite es repetible.

### Variables de entorno necesarias
| Variable | Descripción |
|---|---|
| `PORT` | Puerto de la app |
| `NODE_ENV` | `development`, `test` o `production` (`npm test` fija `test` solo) |
| `JWT_SECRET` | Secreto de la app |
| `MONGODB_URI` | Base de desarrollo |
| `MONGODB_URI_TEST` | Base de testing (nombre terminado en `_test`) |
| `UPLOADS_DIR` | Opcional. Carpeta de archivos subidos (por defecto `uploads`, y `uploads/test` en los tests) |

## Producción y Docker

### Performance

**Listados paginados.** `GET /api/users`, `/api/orders`, `/api/deliveries` y `/api/products` no devuelven la colección completa. Aceptan:

| Parámetro | Descripción | Por defecto | Límites |
|---|---|---|---|
| `page` | Número de página | `1` | entero ≥ 1 |
| `limit` | Resultados por página | `20` | entero entre 1 y **100** |

Si `page` o `limit` no son válidos, responde `400 InvalidPagination`. Además de `payload` (arreglo), la respuesta incluye los datos de paginación:

```json
{ "status": "success", "payload": [], "pagination": { "total": 42, "page": 1, "limit": 20, "totalPages": 3 } }
```

Filtros disponibles (solo estos campos; cualquier otro parámetro se ignora, por lo que no se puede inyectar nada en la consulta a MongoDB):

| Recurso | Filtros |
|---|---|
| Usuarios | `role` |
| Pedidos | `status`, `priority` |
| Entregas | `status`, `priority` |
| Productos | `status` |

```bash
curl "http://localhost:8080/api/orders?page=2&limit=10&status=delivered"
```

**Carga de archivos (Multer).** Máximo **5 MB** por archivo, solo **PDF, JPG y PNG**, un archivo por petición y pocos campos de texto de 1 KB como máximo. La extensión del archivo guardado la decide el servidor según el tipo validado (no el nombre que manda el cliente) y el nombre en disco lo genera el servidor. Los errores salen por el manejador de errores centralizado y, si falla la validación, el archivo se elimina. Los archivos van a `UPLOADS_DIR`, que está fuera del repositorio (`.gitignore`) y no se sirve como contenido estático; en la base solo se guardan los metadatos.

**Otras medidas.** Los cuerpos JSON están limitados a 100 KB, los listados no se traen enteros a memoria (`skip`/`limit` se resuelven en MongoDB) y no hay operaciones sincrónicas durante los requests (el único `mkdirSync` corre una vez al iniciar, al crear la carpeta de uploads). El nivel de logs se controla con `LOG_LEVEL` y en producción es `info` por defecto.

### Variables de entorno

La configuración está en `src/config/config.js`. Se leen del archivo `.env` y de las variables del proceso (`docker run -e`, `--env-file`, el panel del hosting); si una variable ya está definida en el proceso, tiene prioridad sobre el `.env`. No hay valores sensibles en el código: el `.env.example` es la plantilla.

| Variable | Obligatoria | Descripción |
|---|---|---|
| `NODE_ENV` | Sí | `development`, `test` o `production` |
| `PORT` | Sí | Puerto de la API (entero entre 1 y 65535) |
| `MONGODB_URI` | Sí (dev y prod) | URI de MongoDB (`mongodb://` o `mongodb+srv://`) |
| `MONGODB_URI_TEST` | Sí (tests) | URI de la base de testing; el nombre debe terminar en `_test` |
| `JWT_SECRET` | Sí | Secreto de la app |
| `SHIPPING_API_KEY` | Solo en producción | Clave del servicio externo de cálculo de envío (fuera de producción usa un valor de desarrollo) |
| `LOG_LEVEL` | No | `fatal`, `error`, `warning`, `info`, `http` o `debug`. Por defecto `debug` (dev) o `info` (producción) |
| `LOG_TO_CONSOLE` | No | Logs por consola (`true`/`false`). Por defecto `true` fuera de producción y `false` en producción |
| `API_BASE_URL` | No | URL pública de la API (la usa Swagger). Por defecto `http://localhost:<PORT>` |
| `UPLOADS_DIR` | No | Carpeta de archivos subidos. Por defecto `uploads` |
| `ENABLE_DOCS` | No | Habilita Swagger (`/api/docs`). Por defecto `true` |
| `ENABLE_INTERNAL_ENDPOINTS` | No | Habilita mocks y loggerTest. Por defecto `true` fuera de producción y `false` en producción |

**Validación al iniciar:** si falta una variable obligatoria o tiene un valor inválido, la aplicación **no arranca** y termina con un mensaje claro. Por ejemplo:

```
Error: Falta la variable de entorno: JWT_SECRET
Error: PORT debe ser un número entero entre 1 y 65535 (valor recibido: "abc")
```

### Health check

`GET /api/health` está siempre disponible (también en producción), es liviano y no expone información sensible: no consulta la base de datos ni devuelve secretos, URIs ni rutas.

```json
{ "status": "ok", "environment": "production", "uptime": 1234.56, "timestamp": "2026-11-23T15:20:11.391Z" }
```

### Endpoints internos en producción

| Endpoint | Fuera de producción | En producción | Criterio |
|---|---|---|---|
| `/api/mocks/*` | Activo | **No se monta** (404) | `POST /mocks/seed` escribe datos falsos en la base real y los GET generan muchos registros con hash de contraseñas (consumo de CPU) |
| `/api/loggerTest` | Activo | **No se monta** (404) | Es público y genera logs `error` y `fatal` en cada llamada: ensucia los logs y las alertas |
| `/api/docs` (Swagger) | Activo | **Activo** (se apaga con `ENABLE_DOCS=false`) | Es solo documentación, no expone datos y se necesita para probar la API en el contenedor |
| `/api/health` | Activo | **Activo** | Lo usan Docker y el hosting para monitorear |

Mocks y loggerTest se pueden habilitar a propósito en producción con `ENABLE_INTERNAL_ENDPOINTS=true`. Si la API se expone a internet con datos reales, conviene apagar también Swagger o protegerlo.

### Correr la API localmente

```bash
npm install
cp .env.example .env     # completar los valores
npm run dev              # desarrollo, con recarga (nodemon)
npm start                # sin recarga, como en producción
```

La API queda en `http://localhost:<PORT>` (por defecto `8080`).

### Correr los tests

```bash
npm ci
npm test
```

Fija `NODE_ENV=test` y usa la base de `MONGODB_URI_TEST` (debe terminar en `_test`). Requiere las dependencias de desarrollo (ver "Testing > Cómo ejecutar los tests").

Última ejecución: 132 tests pasando, 0 fallando (5 de diciembre de 2026).

### Acceder a Swagger

`http://localhost:8080/api/docs` (o el puerto configurado). Con Docker, usando el puerto publicado: `http://localhost:8080/api/docs`.

### Docker

**Construir la imagen**

```bash
docker build -t shipnow .
```

El `Dockerfile` es **multi-stage**: la primera etapa instala las dependencias de producción (`npm ci --omit=dev`) y la etapa final, también sobre `node:24.12-alpine`, copia solo `node_modules`, `package.json` y `src/`. Crea las carpetas `logs` y `uploads` con permisos para el usuario `node` (no corre como root), expone el puerto `8080`, define un `HEALTHCHECK` que consulta `/api/health` y ejecuta `node src/server.js`.

**Ejecutar el contenedor**

Las variables **no** van dentro de la imagen: se pasan al ejecutar. Se usa el mismo archivo `.env` del proyecto (creado a partir de `.env.example`, con `SHIPPING_API_KEY` definida) y `-e NODE_ENV=production` para ejecutar en modo producción, ya que `-e` tiene prioridad sobre el archivo:

```bash
cp .env.example .env    # si todavía no existe; completar los valores
docker run -d --name shipnow -p 8080:8080 --env-file .env -e NODE_ENV=production shipnow
```

Importante: `--env-file` de Docker no interpreta comillas ni comentarios al final de la línea, por lo que los valores del `.env` deben escribirse como `CLAVE=valor`.

O pasando las variables una por una:

```bash
docker run -d --name shipnow -p 8080:8080 \
  -e NODE_ENV=production -e PORT=8080 \
  -e MONGODB_URI="mongodb+srv://..." -e JWT_SECRET="..." -e SHIPPING_API_KEY="..." \
  shipnow
```

**Puerto:** la API usa el puerto de la variable `PORT` (por defecto `8080` en la imagen). `-p <puerto-host>:<PORT>` lo publica; por ejemplo `-p 3000:8080` deja la API en `http://localhost:3000`.

**Probar que funciona**

```bash
curl http://localhost:8080/api/health               # health check
curl "http://localhost:8080/api/products?limit=5"   # endpoint principal (paginado)
# Swagger en el navegador: http://localhost:8080/api/docs
docker ps                                           # el estado pasa a "healthy"
docker logs shipnow                                 # logs de la aplicación (requiere LOG_TO_CONSOLE=true en producción)
```

Si MongoDB está en Atlas, hay que permitir la IP desde donde corre el contenedor en *Network Access*. Para probar los mocks dentro de un contenedor, agregar `-e ENABLE_INTERNAL_ENDPOINTS=true`. Para ver los logs por consola, agregar `-e LOG_TO_CONSOLE=true`.

### Docker Compose

`docker-compose.yml` levanta la **API** y una instancia de **MongoDB**. El servicio `mongo` tiene un `healthcheck` y la API declara `depends_on` con `condition: service_healthy`, por lo que **no inicia hasta que la base esté lista**.

```bash
cp .env.example .env          # completar JWT_SECRET y SHIPPING_API_KEY
docker compose up --build     # (con Docker antiguo: docker-compose up --build)
```

- La API queda en `http://localhost:8080` (health: `/api/health`, Swagger: `/api/docs`).
- Usa la base del servicio `mongo` (`mongodb://mongo:27017/shipnow`); la `MONGODB_URI` del `.env` solo se usa fuera de Docker Compose.
- Variables que se leen del `.env`: `JWT_SECRET` y `SHIPPING_API_KEY` (si faltan, `docker compose` se detiene y lo avisa). El resto se define en el propio `docker-compose.yml`: `NODE_ENV=production`, `ENABLE_INTERNAL_ENDPOINTS=false` y `LOG_TO_CONSOLE=true`.
- Hay tres volúmenes con nombre: `mongo_data` (base de datos), `uploads_data` (archivos subidos) y `logs_data` (logs). Sobreviven a `docker compose down`; para borrarlos también, `docker compose down -v`.
- Ver los logs: `docker compose logs -f api`. Detener todo: `docker compose down`.

### Logs y uploads

- **Logs:** se guardan en `logs/error-AAAA-MM-DD.log` (solo `error` y `fatal`) y `logs/combined-AAAA-MM-DD.log` (toda la actividad desde `LOG_LEVEL`), con rotación diaria y 14 días de retención. La consola se usa en desarrollo y testing; en producción está apagada salvo `LOG_TO_CONSOLE=true`. Los archivos generados no se suben al repositorio.
- **Uploads:** se guardan en `UPLOADS_DIR`. El disco de un contenedor es **efímero**: al recrearlo se pierden `logs/` y `uploads/`. Para conservarlos hay que montar volúmenes:

```bash
docker run -d --name shipnow -p 8080:8080 --env-file .env -e NODE_ENV=production \
  -v shipnow_uploads:/app/uploads -v shipnow_logs:/app/logs shipnow
```

- Con más de una instancia de la API, el disco local no alcanza para los archivos (cada instancia vería solo los suyos): habría que usar almacenamiento compartido o de objetos (S3 o similar). Como la base guarda solo metadatos, ese cambio queda aislado en `uploadMiddleware.js`.

### Archivos que no deben subirse al repositorio

Están en `.gitignore` y también en `.dockerignore`, para que no entren a la imagen:

- `node_modules/`
- `.env` (solo se versiona `.env.example`)
- `logs/` y `*.log`
- `uploads/` (archivos subidos, incluido `uploads/test/`)
- `coverage/` y archivos temporales (`*.tmp`, `.DS_Store`)
- `.git/` (solo en `.dockerignore`)