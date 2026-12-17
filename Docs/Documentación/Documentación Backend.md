# Documentación Backend

API REST del proyecto **matcom-bench-press**, construida con Node.js 24.21.0, Express 5 y TypeScript. Expone endpoints para la gestión de sedes, usuarios, ejercicios, grupos musculares, programas de entrenamiento, entrenadores, clientes, inscripciones, rutinas (generación automática/manual, edición, comparación, validación y su historial), sesiones de entrenamiento, solicitudes (inscripción, creación de rutinas, asignación de rutinas y ajuste) y reportes con ordenación y exportación a PDF.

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

Se encarga de coordinar las operaciones del sistema y aplicar las reglas necesarias para ejecutar cada caso de uso.

#### Interfaces

Adaptan los datos de entrada y salida para que los componentes externos puedan comunicarse con los casos de uso (Application).

Los controllers reciben y procesan las solicitudes, los presenters construyen las respuestas que se devolverán al cliente, los validators definen los esquemas Zod de entrada, los formateadores PDF preparan la estructura de los reportes exportables, los gateways implementan los contratos de acceso definidos por Application y los Data Sources definen las operaciones de acceso a los datos que necesitan los adaptadores de persistencia.

#### Infrastructure

Contiene los detalles concretos de frameworks y servicios externos: servidor Express (`src/infrastructure/web/`), persistencia relacional con Prisma y PostgreSQL (`src/infrastructure/database/prisma/`), persistencia documental con Mongoose y MongoDB (`src/infrastructure/database/mongo/`), generación binaria de PDFs con PDFKit (`src/infrastructure/pdf/`) y tareas periódicas de reconciliación (`src/infrastructure/jobs/`). La raíz de composición vive en `src/config/`.

## Patrones usados

### Utilizados

- **Adapter**: Se usa en los gateways y adaptadores de persistencia que conectan los contratos internos con tecnologías externas (Prisma, Mongoose, bcrypt, JWT y PDFKit).
- **Template Method**: Se usa en `AuthenticatedController` y `TargetUserController`, que definen el procedimiento común de autenticación y validación inicial en `handle()` y delegan la lógica específica en las subclases mediante el método abstracto `run()`.
- **Decorator**: Se usa en `PdfExportControllerDecorator` (añade exportación a PDF con `?format=pdf` a los controladores de reporte) y en `CachedRoutineStructureGateway` (añade caché en memoria con TTL y límite de entradas sobre `IRoutineStructureGateway`).
- **Strategy**: Se usa en `IReportPdfFormatter` y sus 9 implementaciones en `src/interfaces/pdf/formatters/` (cada reporte define su estrategia de maquetación PDF), así como en los comparadores de ordenamiento en `src/domain/services/sorting.ts`.
- **Data Mapper**: Se realizan transformaciones explícitas entre los registros de Prisma o Mongoose, los registros intermedios, las entidades del dominio y los modelos de respuesta HTTP.
- **Dependency Injection / Composition Root**: `src/config/container.ts` y los módulos por funcionalidad (`*-module.ts`) ensamblan e inyectan las dependencias concretas de afuera hacia adentro.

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
| `MONGODB_URI` | Cadena de conexión a MongoDB (ej. `mongodb://user:password@localhost:27017/nombrebd?authSource=admin`). |
| `ROUTINE_CACHE_TTL_SECONDS` | Tiempo de vida en segundos de la caché en memoria de estructuras de rutina (por defecto `60`). |
| `ROUTINE_CACHE_MAX_ENTRIES` | Cantidad máxima de entradas en la caché de estructuras de rutina (por defecto `500`). |
| `ROUTINE_CONSISTENCY_INTERVAL_SECONDS` | Intervalo en segundos para la reconciliación automática entre PostgreSQL y MongoDB (por defecto `600`; `0` la desactiva). |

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
| `npm run test:backend` | Ejecuta la suite completa de pruebas del backend (unitarias aisladas y pruebas de integración que requieren PostgreSQL y MongoDB levantados y sembrados; las suites HTTP contra `http://localhost:3000` requieren además el servidor en marcha, configurable con `API_URL`). También existen scripts individuales `npm run test:<módulo>`. |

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
- `DELETE /api/routines/:id` aplica borrado físico (PostgreSQL y MongoDB) si la rutina está pendiente o rechazada (y sin asignaciones activas), pero aplica **baja lógica** (`isDeleted` / columna `eliminada`) si la rutina ya fue aprobada, vaciando su estructura en MongoDB, desactivando sus asignaciones activas y conservando sesiones e historial.
- Los endpoints de reporte marcados con `supportsPdfExport: true` aceptan `?format=pdf` (por defecto `json`) para devolver un archivo `application/pdf` con `Content-Disposition: attachment` mediante `PdfExportControllerDecorator`. Un valor de `format` distinto de `json` o `pdf` responde `400 INVALID_DATA`.
- Si el JSON no se puede interpretar, el backend devuelve `400 MALFORMED_JSON`. Para rutas inexistentes devuelve `404 ROUTE_NOT_FOUND`. Los fallos inesperados devuelven `500 INTERNAL_ERROR` sin exponer detalles internos.

## Consulta de rutinas por programa

`GET /api/programs/:id/routines` está disponible para todos los roles autenticados. Para un `CLIENT`, el parámetro `assignment` decide qué rutinas del programa ve:

- `assigned` (por defecto): solo las que tiene asignadas.
- `all`: todas las rutinas del programa.
- `not_assigned`: solo las que todavía no tiene asignadas.

Un cliente no puede usar `assignedClientId` para consultar las asignaciones de otro cliente; el backend siempre lo limita a su propio id. Los demás roles ven todas las rutinas del programa y `assignment` no les afecta.

## Solicitudes de inscripción a programas

Reglas y endpoints del flujo de inscripción, reincorporación (`REASIGNAR`) y baja (`DESASIGNAR`) en `Peticion_Inscripcion` (esquemas JSON y códigos de error detallados en `/api-docs`):

- Solo un `CLIENT` crea solicitudes (para sí mismo), con máximo **una solicitud pendiente por par cliente-programa** (`UNIQUE(id_cliente, id_programa_entrenamiento)`); al aceptar o rechazar la fila se elimina sin histórico.
- `POST /api/request/training_program` crea una solicitud `ASIGNAR` (cliente activo y programa activo).
- `PATCH /api/clients/:id/programs/:programId` usado por un `CLIENT` sobre una inscripción existente crea una solicitud `REASIGNAR` (`state: "Activo"`, exige programa activo) o `DESASIGNAR` (`state: "Inactivo"`); pedir `Completado` responde `422 ENROLLMENT_REQUEST_STATE_NOT_ALLOWED`.
- `GET /api/request/training_program` lista las solicitudes visibles según el rol (`CLIENT` las suyas; `TRAINER`/`HEAD_TRAINER` las de programas que atiende; `ADMIN` todas). Acepta `search` (nombre de cliente o programa), `type`, `date=YYYY-MM-DD`, rango `dateFrom`/`dateTo` (incompatible con `date`) y orden `sortBy`/`sortOrder`.
- `GET /api/request/training_program/options?clientId=...` devuelve `id` y `name` de todos los programas activos para que el propio `CLIENT` elija uno (listado no ordenable).
- `DELETE /api/request/training_program/:id` rechaza (`ADMIN`, o `TRAINER`/`HEAD_TRAINER` del programa) o cancela (`CLIENT` dueño) una solicitud; fuera de alcance responde `404`.
- `POST /api/programs/:id/clients` (solo `ADMIN`) inscribe o actualiza la inscripción y elimina la solicitud si existe, todo en una única transacción. La solicitud es opcional; el `state` explícito del cuerpo prevalece y, si se omite, lo decide la solicitud (`DESASIGNAR` → `Inactivo`, `ASIGNAR`/`REASIGNAR` → `Activo`) o queda `Activo` por defecto.
- Un `ADMIN` también puede cambiar el estado directamente con `PATCH /api/clients/:id/programs/:programId` sin solicitud previa; `Completado` solo lo fija `ADMIN` y no es terminal.
- Al desactivar un programa se eliminan sus solicitudes pendientes de inscripción y se desasignan (estado `Inactivo`) las rutinas asignadas que solo compartían ese programa activo con el cliente; al desactivar o eliminar un cliente se eliminan sus solicitudes pendientes.

## Solicitudes de asignación de rutinas

Reglas y endpoints del flujo por el que un cliente pide la asignación de una rutina en `Peticion_Asignacion` (esquemas JSON y errores detallados en `/api-docs`):

- Solo un `CLIENT` crea solicitudes (para sí mismo) y con máximo **una solicitud pendiente por par cliente-rutina** (`UNIQUE(id_cliente, id_rutina)`); al aceptar o rechazar la fila se elimina sin histórico.
- `POST /api/request/routine_assignment` crea una solicitud `ASIGNAR` exigiendo rutina existente, activa (`isDeleted = false`), aprobada, sin asignación previa del cliente y con al menos un **programa compartido** (programa activo donde el cliente tiene inscripción `Activo`).
- `GET /api/request/routine_assignment` lista las solicitudes visibles (`CLIENT` las suyas; `ADMIN` todas; `TRAINER`/`HEAD_TRAINER` solo aquellas donde atienden **todos** los programas compartidos entre cliente y rutina). Acepta `search` (nombre de cliente o rutina), `type`, `date=YYYY-MM-DD`, rango `dateFrom`/`dateTo` (incompatible con `date`) y orden `sortBy`/`sortOrder`.
- `GET /api/request/routine_assignment/options?clientId=...` devuelve las rutinas que comparten al menos un programa activo con una inscripción `Activo` del cliente (`id`, `name`, `exercises`, `idCreator`, `creatorName` y `programs` compartidos), sin bloques y no ordenable; solo para el propio `CLIENT`.
- `DELETE /api/request/routine_assignment/:id` rechaza (`ADMIN`, o `TRAINER`/`HEAD_TRAINER` que atiendan todos los programas compartidos) o cancela (`CLIENT` dueño) una solicitud; fuera de alcance responde `404`.
- `POST /api/routines/:id/assignments` crea la asignación y consume la solicitud si existe en una única transacción. Para `TRAINER` y `HEAD_TRAINER` la solicitud es opcional, pero deben atender **todos** los programas compartidos; un `ADMIN` puede asignar directamente si hay al menos un programa activo compartido.
- Al eliminar o dar de baja lógica una rutina se eliminan sus solicitudes pendientes de asignación; al desactivar o eliminar un cliente se eliminan las suyas.

## Matriz global de roles y permisos

En el sistema existen cuatro roles (`ADMIN`, `HEAD_TRAINER`, `TRAINER` y `CLIENT`). Para entrenadores y jefes de sala, **"atender" un programa** significa contar con permiso de generación (`Puede_Generar_Rutina`) o de validación (`Puede_Validar_Rutina`, exclusivo de `HEAD_TRAINER`) sobre ese programa:

| Módulo / Acción | `ADMIN` | `HEAD_TRAINER` | `TRAINER` | `CLIENT` |
| --- | --- | --- | --- | --- |
| Sedes y usuarios (`CRUD`, permisos, programas) | Gestión completa | Solo consulta en su alcance | Solo consulta en su alcance | Solo su perfil y consultas permitidas |
| Ejercicios (`POST` / `PATCH` / `DELETE`) | Cualquiera | Crea y edita/elimina los propios | Crea y edita/elimina los propios | Solo consulta |
| Programas (`GET /api/programs`, `/:id`, `/:id/routines`) | Todos | Programas donde genera o valida | Programas donde genera | Todos (`assignment` controla sus rutinas) |
| Rutinas (`GET /api/routines`, `/:id`) | Todas | En programas donde genera o valida | En programas donde genera | Solo las asignadas |
| Generar / crear manualmente / editar rutinas | ❌ | Si genera en **todos** los programas; editar/regenerar solo si es el creador | Si genera en **todos** los programas; editar/regenerar solo si es el creador | ❌ |
| Validar rutinas (`accept` / `reject` / pendientes) | ❌ | Si tiene permiso de validación en **todos** los programas de la rutina | ❌ | ❌ |
| Eliminar rutinas (`DELETE /api/routines/:id`) | Cualquiera | Propias o con validación en **todos** sus programas | Solo las propias | ❌ |
| Asignar rutinas (`POST /api/routines/:id/assignments`) | Cualquiera (si hay programa activo compartido) | Si atiende **todos** los programas compartidos | Si atiende **todos** los programas compartidos | ❌ |
| Sesiones (`POST` / `GET`) | Solo consulta (todas) | Solo consulta (sus programas) | Solo consulta (sus programas) | Registra y consulta solo las suyas |
| Solicitudes de ajuste (`PATCH`) | Resuelve cualquiera | Resuelve solo las dirigidas a él | Resuelve solo las dirigidas a él | Crea y cancela solo las suyas |
| Solicitudes de creación (`POST` / `PATCH`) | Acepta o cancela | Crea si valida en todos; acepta si genera en todos; cancela las propias | Acepta si genera en todos los programas | ❌ |
| Reportes (`GET /api/report/*` y PDF) | Todos los programas y clientes | Programas que atiende (y sus propias validaciones en `/validators/:id/routines`) | Programas donde genera (sin acceso a `/validators/:id/routines`) | Solo sus datos en `/report/progress`, `/report/exercise-abandonment` y `/report/routine-performance` |

## Generación, edición y validación de rutinas

- **Generación automática (`POST /api/routines`) y regeneración (`POST /api/routines/:id/regenerate`)**: solo `TRAINER` y `HEAD_TRAINER` con permiso de generación en **todos** los programas seleccionados (que deben estar activos). Admiten entre 1 y 50 ejercicios (`MIN_ROUTINE_EXERCISES`..`MAX_ROUTINE_EXERCISES`), proporciones de fuerza/cardio/flexibilidad cuya suma sea 100 o 1, intensidad objetivo (`BAJA`, `MEDIA`, `ALTA`), grupos musculares y ejercicios preferidos opcionales (`preferredExerciseIds.length <= exerciseCount`). Si falla la escritura de bloques en MongoDB, se compensa eliminando o restaurando el registro relacional.
- **Creación manual (`POST /api/routines/manual`) y edición manual (`PUT /api/routines/:id`)**: reciben la estructura explícita de bloques (`Calentamiento`, `Circuito`, `Serie`, `Descanso`) y exigen que todos los ejercicios seleccionados aparezcan en los bloques (y viceversa). Los parámetros de proporción se calculan automáticamente a partir de los ejercicios elegidos para sumar exactamente 1, y se exige una **cobertura mínima del 70 %** de los grupos musculares de cada programa seleccionado (`MIN_MANUAL_MUSCLE_COVERAGE = 0.7`, error `422 INSUFFICIENT_MUSCLE_COVERAGE`).
- **Edición, regeneración y baja**: solo el entrenador creador puede modificar o regenerar su rutina, y únicamente mientras esté pendiente o rechazada (si estaba rechazada, vuelve a quedar pendiente). Una rutina **aprobada** es inmutable: no puede editarse ni borrarse físicamente (`DELETE /api/routines/:id` aplica baja lógica con `eliminada = true`, vacía el documento de MongoDB y desactiva asignaciones activas conservando sesiones e historial).
- **Validación e historial**: solo un `HEAD_TRAINER` con permiso de validación en todos los programas de la rutina puede aprobar (`POST /api/validation/routines/:id/accept`) o rechazar (`POST /api/validation/routines/:id/reject`). Para aprobar, la rutina debe conservar su documento de estructura en MongoDB (`409 ROUTINE_STRUCTURE_NOT_FOUND` si falta). Cada transición (`Pendiente`, `Aprobada`, `Rechazada`) queda registrada en `Historial_Validacion_Rutina` (`GET /api/routines/:id/validation-history`).

## Otros flujos clave de la API

### Solicitudes de creación de rutinas

- `POST /api/request/routine_creation`: un `HEAD_TRAINER` con permiso de validación en todos los programas solicitados pide crear una nueva rutina (nace en `PENDIENTE`).
- `GET /api/request/routine_creation`: lista solicitudes con filtros (`search`, `headTrainerName`, `message`, `programName`, `state`, `date`, `dateFrom`/`dateTo`) y ordenamiento (`sortBy`/`sortOrder`).
- `PATCH /api/request/routine_creation/:id`: permite aceptar (`ACEPTADA`, para `ADMIN` o `TRAINER`/`HEAD_TRAINER` con permiso de generación en todos los programas) o cancelar (`CANCELADA`, para `ADMIN` o el `HEAD_TRAINER` creador) mientras esté `PENDIENTE`.

### Solicitudes de ajuste y sesiones de entrenamiento

- `GET /api/routines/:id/adjustment-trainers`: lista entrenadores activos elegibles para ajustar una rutina vigente (tienen permiso de generación, o de validación si son `HEAD_TRAINER`, en al menos un programa de la rutina).
- `POST /api/adjustment-requests`, `GET /api/adjustment-requests`, `GET /api/adjustment-requests/:id` y `PATCH /api/adjustment-requests/:id`: gestionan solicitudes de ajuste sobre una rutina asignada en estado `Activo`. Solo puede existir una solicitud abierta (`Pendiente` o `En revisión`) por cliente y rutina (garantizado transaccionalmente con `pg_advisory_xact_lock`). Transiciones válidas:
  - `Pendiente` → `En revisión`, `Aplicado`, `Rechazado` o `Cancelada`.
  - `En revisión` → `Aplicado`, `Rechazado` o `Cancelada` (`Aplicado`, `Rechazado` y `Cancelada` son terminales; solo el cliente dueño puede cancelar).
  - Al resolver como `Aplicado` con `newRoutineId` (rutina aprobada, activa y distinta de la original), se guarda `result` como `id_viejo->id_nuevo`, se inserta la relación en `Es_Modificacion` y se reemplaza la asignación activa del cliente en `Rutina_Asignada`.
- `POST /api/sessions`, `GET /api/sessions` y `GET /api/sessions/:id`: registran y consultan sesiones ejecutadas por clientes sobre rutinas asignadas en estado `Activo` (sin fechas futuras ni ejercicios ajenos/duplicados), calculando `completionRate` sobre `totalRoutineExercises`.

### Reportes con ordenamiento y exportación a PDF

Los siguientes 9 endpoints admiten filtros, parámetros `sortBy`/`sortOrder` según sus tablas y `?format=pdf`:

- `GET /api/routines/comparison`: compara entre 2 y 5 rutinas por grupos musculares, niveles de intensidad y cinco criterios de equilibrio (`MET` / `NOT_MET` / `NOT_EVALUABLE`).
- `GET /api/programs/:id/top-exercises`: ranking de ejercicios más utilizados de un programa (en rutinas y sesiones).
- `GET /api/validators/:id/routines`: historial de validaciones de un revisor (`Aprobada`/`Rechazada`) con resumen mensual.
- `GET /api/report/routine`: listado y resumen mensual por creador de rutinas generadas automáticamente (`automaticGeneration = true`) de un programa.
- `GET /api/report/progress`: progreso agregado (sesiones, minutos, tasa media de finalización) desglosado por programa, mes, rutina, cliente y sesiones recientes.
- `GET /api/report/exercise-abandonment`: top de ejercicios en rutinas activas que el cliente completó alguna vez (`completed = true` en `Sesion_Ejercicio`) pero no ha completado en el último mes (`period.months = 1` desde `period.cutoffDate`).
- `GET /api/report/intensity-performance`: correlación de Pearson entre intensidad de ejercicios (`BAJA=1`, `MEDIA=2`, `ALTA=3`) y tasa de completado por programa.
- `GET /api/report/adjustment-performance`: compara el desempeño de clientes que solicitaron ajustes frente al promedio general de su sede por programa.
- `GET /api/report/routine-performance`: compara tasas de finalización por rutina, nivel de intensidad y cliente (con diferencia frente al promedio de la rutina).

## Relación con el resto del proyecto

El backend expone la API que consume el frontend (ver [`Documentación Frontend.md`](./Documentación%20Frontend.md)), utiliza PostgreSQL como base de datos relacional (ver [`Documentación Base de Datos.md`](./Documentación%20Base%20de%20Datos.md)) y MongoDB para las estructuras variables de las rutinas (ver la sección de MongoDB en dicha documentación). Para levantar todo el proyecto de una sola vez, usa los comandos descritos en el `README.md` de la raíz (`make start` en Linux o `.\dev.ps1 start` en Windows).
