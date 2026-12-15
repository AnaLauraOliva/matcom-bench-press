# Documentación Backend

API REST del proyecto **matcom-bench-press**, construida con Node.js 24.21.0, Express 5 y TypeScript. Expone endpoints para la gestión de usuarios, ejercicios, rutinas, programas de entrenamiento, entrenadores, clientes, sus inscripciones y solicitudes de ajuste de rutina (ver `Docs/Documentación/Documentación Solicitudes de Ajuste.md`).

## Arquitectura

Para hacer este proyecto se decidió utilizar la arquitectura limpia siguiendo el marco teórico propuesto por Martin en su libro "Clean Architecture: A Craftsman’s Guide to Software Structure and Design", organizando el código en cuatro círculos concéntricos:

1. Domain
2. Application
3. Interfaces
4. Infrastructure

Con esta selección se pretendía lograr la separación de responsabilidades, la independencia de las reglas de negocio respecto a frameworks y tecnologías, un bajo acoplamiento entre componentes, facilidad para sustituir implementaciones externas y mayor facilidad para probar los casos de uso. Así, las reglas de negocio no dependen de Express, Prisma o PostgreSQL.

### Breve explicación de las capas

#### Domain

Su responsabilidad es representar los conceptos fundamentales del negocio y sus reglas, independientemente de la infraestructura.

#### Application

Se encarga de coordinar las operaciones del sistema y aplicar las reglas necesarias para ejecutar y aplicar las reglas necesarias para ejecutar cada caso de uso.

#### Interfaces

Adapatan los datos de entrada y salida para que los componentes externos puedan comunicarse con los casos de uso (Application).

Los controllers reciben y procesan las solicitudes, los presenters construyen las respuestas que se devolverán al cliente, los gateways implementan los contratos de acceso definidos por Application y los Data Sources definen las operaciones de acceso a los datos que necesitan los adaptadores de persistencia.

## Patrones usados hasta el momento

### Utilizados

- **Adapter**: Se usa en los adaptadores que conectan los contratos internos con tecnologías externas.
- **Template Method**: Se usa en TargetUserController, que define el procedimiento general de atención de una petición y delega un paso variable en las subclases mediante el método abstracto `run()`.
- **Data Mapper**: Se realizan transformaciones explícitas entre los registros de Prisma, los registros intermedios y las entidades que utilizan la aplicación.

## Instalación

Desde la carpeta `backend`:

```bash
npm install
```

El script `postinstall` ejecuta automáticamente `prisma generate` para crear el cliente de Prisma.

## Variables de entorno

Crea un archivo `.env` en la carpeta `backend` a partir de `backend/.env.example`:

| Variable | Descripción |
| --- | --- |
| `DATABASE_URL` | Cadena de conexión a PostgreSQL (ej. `postgresql://user:password@localhost:5432/database`). |
| `PORT` | Puerto en el que escucha la API (por defecto `3000`). |
| `FRONTEND_ORIGIN` | Origen del frontend para CORS (ej. `http://localhost:5173`). |
| `JWT_SECRET` | Secreto para firmar tokens JWT (mínimo 32 caracteres). |
| `JWT_EXPIRES_IN_SECONDS` | Tiempo de expiración del token en segundos (por defecto `3600`). |
| `BCRYPT_ROUNDS` | Rondas de bcrypt para hashear contraseñas (entre 10 y 15, por defecto `10`). |

## Cómo levantar el backend

Desde la carpeta `backend`:

```bash
npm run dev
```

El servidor escuchará en `http://localhost:3000` (o el puerto configurado en `PORT`).

Si usas los comandos globales del proyecto (`make start` en Linux o `.\dev.ps1 start` en Windows), el backend se levanta automáticamente en una terminal separada junto con la base de datos y el frontend.

## Comandos útiles

Desde la carpeta `backend`:

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Inicia el servidor en modo desarrollo con `tsx watch`. |
| `npm run build` | Compila TypeScript a JavaScript. |
| `npm run start` | Inicia el servidor en modo producción. |
| `npm run typecheck` | Verifica tipos de TypeScript sin emitir archivos. |
| `npm run prisma:generate` | Genera el cliente de Prisma a partir del schema. |
| `npm run prisma:migrate` | Aplica migraciones pendientes a la base de datos. |
| `npm run prisma:seed` | Carga los datos de ejemplo definidos en `prisma/seed.ts`. |
| `npm run prisma:studio` | Abre Prisma Studio para explorar la base de datos. |
| `npm run mongo:seed` | Carga las estructuras de rutina en MongoDB desde `backend/scripts/seed-data/routine-structures.ts`. |
| `npm run mongo:consistency` | Informa rutinas sin estructura y estructuras huérfanas, sin borrar nada. |
| `npm run mongo:consistency:fix` | Elimina de MongoDB las estructuras huérfanas. |

La consistencia entre ambas bases se comprueba al arrancar y luego cada `ROUTINE_CONSISTENCY_INTERVAL_SECONDS` segundos (600 por defecto; `0` lo desactiva). El servicio `RoutineConsistencyService` compara los identificadores de las rutinas de PostgreSQL con los `_id` de `rutina_estructura` y elimina los documentos sin rutina. Los flujos de creación y edición mantienen además sus propias compensaciones para no dejar huérfanos si falla una de las dos escrituras.

## Documentación de la API (Swagger / OpenAPI)

Con el backend en ejecución, la especificación interactiva está en:

- Swagger UI: `http://localhost:3000/api-docs`
- OpenAPI 3.1 en JSON: `http://localhost:3000/openapi.json`

La especificación describe las rutas que se montan en Express, parámetros, autenticación, cuerpos JSON, respuestas de éxito, errores y ejemplos. Los cuerpos de entrada se convierten desde los esquemas Zod que también validan las solicitudes.

### Cómo mantenerla al día

`src/interfaces/http/api-routes.ts` es la lista única de rutas de la aplicación actual. `create-express-app.ts` usa esa lista para registrar los handlers y `openapi.ts` para construir OpenAPI al iniciar el proceso. Una ruta añadida a la aplicación se declara en ese registro con su controlador, método, path, descripción y respuestas.

Al crear o modificar un endpoint:

1. Actualiza el esquema Zod de entrada en `src/interfaces/validators/` y así el formato del cuerpo se refleja automáticamente en OpenAPI.
2. Añade o modifica la entrada correspondiente en `API_ROUTES` con el controlador y la información de éxito y errores.
3. Actualiza los esquemas y ejemplos de respuesta en `openapi.ts` si cambia el JSON que presenta el controlador.
4. Reinicia el servidor y revisa `/api-docs` y `/openapi.json`.

Los cambios en las rutas montadas y los validadores de entrada se reflejan automáticamente. Las descripciones de reglas de negocio, respuestas y errores son metadatos intencionales: deben cambiarse junto con el comportamiento de los controladores y casos de uso.

### Convenciones HTTP

- Los cuerpos de solicitud y las respuestas con contenido usan `application/json`.
- Los errores usan la forma `{ "error": { "code": "...", "message": "...", "details": [...] } }`. `details` aparece en `INVALID_DATA` y contiene `field` y `message` por cada problema de validación.
- Las rutas protegidas requieren `Authorization: Bearer <token>`. El token se obtiene al iniciar sesión. El registro permite omitirlo para auto-registrar clientes; si se envía, el token debe ser válido y solo un `ADMIN` puede añadir usuarios.
- `DELETE /api/users/:id` realiza un borrado lógico: anonimiza los datos y conserva la fila para mantener relaciones. `PATCH /api/users/:id/deactivate` solo desactiva la cuenta. `PATCH /api/users/:id` actualiza la información del usuario sin cambiar su rol ni su estado. En ambos casos destructivos se eliminan las solicitudes pendientes del cliente en `Peticion_Inscripcion` y `Peticion_Asignacion`.
- Si el JSON no se puede interpretar, el backend devuelve `400 MALFORMED_JSON`. Para rutas inexistentes devuelve `404 ROUTE_NOT_FOUND`. Los fallos inesperados devuelven `500 INTERNAL_ERROR` sin exponer detalles internos.

## Consulta de rutinas por programa

`GET /api/programs/:id/routines` está disponible para todos los roles autenticados. Para un `CLIENT`, el parámetro `assignment` decide qué rutinas del programa ve:

- `assigned` (por defecto): solo las que tiene asignadas.
- `all`: todas las rutinas del programa.
- `not_assigned`: solo las que todavía no tiene asignadas.

Un cliente no puede usar `assignedClientId` para consultar las asignaciones de otro cliente; el backend siempre lo limita a su propio id. Los demás roles ven todas las rutinas del programa y `assignment` no les afecta.

## Solicitudes de inscripción a programas

El flujo de inscripción, reincorporación y baja de programas está documentado en detalle en [`Documentación Solicitudes de Inscripción.md`](./Documentación%20Solicitudes%20de%20Inscripción.md).

Resumen:

- `POST /api/request/training_program` crea una solicitud `ASIGNAR`.
- `PATCH /api/clients/:id/programs/:programId` usado por un `CLIENT` crea una solicitud `REASIGNAR` (`Activo`) o `DESASIGNAR` (`Inactivo`).
- `GET /api/request/training_program` lista las solicitudes visibles según el rol. Acepta `search` (nombre de cliente o programa), `type`, `date=YYYY-MM-DD`, rango `dateFrom`/`dateTo` y orden `sortBy`/`sortOrder`.
- `GET /api/request/training_program/options?clientId=...` devuelve `id` y `name` de todos los programas activos para que el cliente elija uno en su propia solicitud. Listado no ordenable, solo para el propio `CLIENT`.
- `DELETE /api/request/training_program/:id` rechaza (ADMIN, o TRAINER/HEAD_TRAINER del programa) o cancela (cliente dueño) una solicitud.
- `POST /api/programs/:id/clients` inscribe al cliente y elimina la solicitud si existe, todo en una transacción. La solicitud pendiente es opcional.
- Un `ADMIN` puede seguir cambiando el estado de una inscripción directamente con `PATCH`, sin solicitud previa; `Completado` solo se alcanza por esta vía o indicándolo al aceptar.
- Al desactivar un programa se eliminan sus solicitudes pendientes de inscripción y se desasignan (estado `Inactivo`) las rutinas asignadas que solo compartían ese programa activo con el cliente; al desactivar o eliminar un cliente se eliminan las suyas.

## Solicitudes de asignación de rutinas

El flujo de solicitudes de rutinas está documentado en detalle en [`Documentación Solicitudes de Rutinas.md`](./Documentación%20Solicitudes%20de%20Rutinas.md).

Resumen:

- `POST /api/request/routine_assignment` crea una solicitud `ASIGNAR` para una rutina aprobada que pertenezca a algún programa del cliente.
- `GET /api/request/routine_assignment` lista las solicitudes visibles según el rol. Acepta `search` (nombre de cliente o rutina), `type`, `date=YYYY-MM-DD`, rango `dateFrom`/`dateTo` y orden `sortBy`/`sortOrder`.
- `GET /api/request/routine_assignment/options?clientId=...` devuelve las rutinas que comparten al menos un programa activo con una inscripción `Activo` del cliente, con su `id`, `name`, nombres de `exercises`, `idCreator`, `creatorName` y `programs` (`{ id, name }`) compartidos. No incluye bloques. Listado no ordenable, solo para el propio `CLIENT`.
- `DELETE /api/request/routine_assignment/:id` rechaza (ADMIN, o TRAINER/HEAD_TRAINER que atiendan todos los programas compartidos) o cancela (cliente dueño) una solicitud.
- `POST /api/routines/:id/assignments` crea la asignación y consume la solicitud si existe. Para `TRAINER` y `HEAD_TRAINER` la solicitud es opcional, pero deben atender **todos** los programas compartidos por el cliente y la rutina. Un `ADMIN` puede asignar directamente sin solicitud.
- La asignación y el borrado de la solicitud se hacen en una única transacción.
- Al eliminar una rutina se eliminan sus solicitudes pendientes de asignación; al desactivar o eliminar un cliente se eliminan las suyas.

## Relación con el resto del proyecto

El backend expone la API que consume el frontend (ver `docs/Documentación/Documentación Frontend.md`), utiliza PostgreSQL como base de datos relacional (ver `docs/Documentación/Documentación Base de Datos.md`) y MongoDB para las estructuras variables de las rutinas (ver la sección de MongoDB en dicha documentación). Para levantar todo el proyecto de una sola vez, usa los comandos descritos en el `README.md` de la raíz (`make start` en Linux o `.\dev.ps1 start` en Windows).
