# Solicitudes de asignación de rutinas

Documentación del flujo por el que un cliente pide que se le asigne una rutina, y por el que un administrador, entrenador o jefe de sala acepta o rechaza esa solicitud.

La solicitud no crea la asignación directamente: registra una fila pendiente en `Peticion_Asignacion`. La asignación (`Rutina_Asignada`) se crea cuando un actor autorizado acepta la solicitud mediante el endpoint de asignación de rutinas.

## 1. Resumen del flujo

| Paso | Quién | Acción |
|---|---|---|
| 1 | `CLIENT` | Crea una solicitud pendiente para una rutina aprobada. |
| 2 | Todos los roles autenticados | Consultan las solicitudes visibles según su rol. |
| 3 | `ADMIN`, `TRAINER`/`HEAD_TRAINER` con permiso en todos los programas compartidos o el cliente dueño | Rechazan/cancelan la solicitud. |
| 4 | `ADMIN`, o `TRAINER`/`HEAD_TRAINER` que atiendan todos los programas compartidos | Aceptan la solicitud con `POST /api/routines/:id/assignments`. |
| 5 | — | Al aceptar se crea la asignación y se elimina la solicitud en una sola transacción. |

En esta primera versión las solicitudes creadas por el cliente son siempre de tipo `ASIGNAR`. El enum de la tabla conserva `REASIGNAR` y `DESASIGNAR` para futuras ampliaciones.

## 2. Modelo de datos

### Tabla `Peticion_Asignacion`

| Columna | Tipo | Descripción |
|---|---|---|
| `idRequest` | `SERIAL` (PK) | Identificador de la solicitud. |
| `id_cliente` | `INTEGER` (FK a `Cliente`) | Cliente que pide la asignación. |
| `id_rutina` | `INTEGER` (FK a `Rutina`) | Rutina solicitada. |
| `date` | `DATE` | Fecha en que se creó la solicitud. |
| `type` | `AssignamentType` | `ASIGNAR`, `REASIGNAR` o `DESASIGNAR`. |

Restricción única:

```
UNIQUE (id_cliente, id_rutina)
```

Esto garantiza que un cliente tenga como máximo **una solicitud pendiente** por rutina. No se mantiene histórico de solicitudes resueltas: al aceptar o rechazar, la fila se elimina.

### Enum `AssignamentType`

```prisma
enum AssignamentType {
  ASIGNAR
  REASIGNAR
  DESASIGNAR
}
```

La tabla ya existía en las migraciones de solicitudes; este flujo no requiere una migración nueva.

## 3. Roles y visibilidad

| Rol | Crear | Listar | Aceptar | Rechazar/cancelar |
|---|---|---|---|---|
| `CLIENT` | Solo para sí mismo | Solo sus solicitudes | ❌ | Solo las suyas |
| `TRAINER` | ❌ | Rutinas cuyos programas compartidos atiende por completo | Solo con solicitud pendiente y permiso en todos los programas compartidos | Solo las que puede atender por completo |
| `HEAD_TRAINER` | ❌ | Rutinas cuyos programas compartidos atiende por completo | Solo con solicitud pendiente y permiso en todos los programas compartidos | Solo las que puede atender por completo |
| `ADMIN` | ❌ | Todas | ✅ (también puede asignar directamente si hay un programa activo compartido) | Cualquiera |

Un entrenador o jefe de sala **atiende** un programa si tiene permiso de **generación** o de **validación** de rutinas sobre ese programa.

### Programas compartidos

Los programas compartidos por un cliente y una rutina son la intersección de:

- los programas en los que el cliente tiene una inscripción en estado `Activo` en `Inscripcion_Programa`;
- los programas a los que pertenece la rutina en `Rutina_Pertenece_Programa`, siempre que el programa esté activo.

Para que un cliente pueda **crear** la solicitud, esa intersección debe tener al menos un programa. Para que un `TRAINER` o `HEAD_TRAINER` pueda **aceptar o rechazar** la solicitud, debe atender **todos** los programas de la intersección, no solo uno.

## 4. Endpoints

Todas las rutas requieren `Authorization: Bearer <token>`.

### 4.1 Crear solicitud de asignación (`ASIGNAR`)

```http
POST /api/request/routine_assignment
Content-Type: application/json

{
  "clientId": 9,
  "routineId": 2
}
```

Respuesta `201`:

```json
{
  "request": {
    "id": 1,
    "clientId": 9,
    "clientName": "Light Yagami",
    "routineId": 2,
    "routineName": "Resistencia básica",
    "date": "2026-12-11T00:00:00.000Z",
    "type": "ASIGNAR"
  }
}
```

Reglas:

- Solo un `CLIENT` puede crear solicitudes y únicamente para su propio `clientId`.
- El cliente debe estar activo.
- La rutina debe existir y estar **aprobada**.
- El cliente no puede tener ya esa rutina asignada, en cualquier estado.
- La rutina debe pertenecer al menos a uno de los programas activos en los que el cliente tiene una inscripción `Activo`.
- No puede existir otra solicitud pendiente para el mismo par cliente-rutina.
- La fecha se registra automáticamente con el día actual.
- La solicitud se crea siempre con tipo `ASIGNAR`.

Errores:

| Código HTTP | Código de error | Cuándo |
|---|---|---|
| `400` | `INVALID_DATA` | Body o tipos inválidos. |
| `401` | `AUTHENTICATION_REQUIRED` / `INVALID_TOKEN` | Sin token o token inválido. |
| `403` | `INACTIVE_USER` | La cuenta del token ya no está activa. |
| `404` | `USER_DELETED` | La cuenta del token fue eliminada. |
| `403` | `ROUTINE_ASSIGNMENT_REQUEST_ACCESS_DENIED` | No es `CLIENT` o intenta crear para otro cliente. |
| `404` | `CLIENT_NOT_FOUND` | El cliente no existe o no está activo. |
| `404` | `ROUTINE_NOT_FOUND` | La rutina no existe. |
| `409` | `ROUTINE_NOT_APPROVED` | La rutina está pendiente o fue rechazada. |
| `409` | `ROUTINE_ALREADY_ASSIGNED` | El cliente ya tiene esa rutina asignada. |
| `409` | `ROUTINE_NOT_SHARED_WITH_CLIENT` | La rutina no comparte ningún programa activo con una inscripción `Activo` del cliente. |
| `409` | `ROUTINE_ASSIGNMENT_REQUEST_ALREADY_EXISTS` | Ya hay una solicitud pendiente para el par cliente-rutina. |

### 4.2 Listar rutinas solicitables

```http
GET /api/request/routine_assignment/options?clientId=9
```

Respuesta `200`:

```json
{
  "clientId": 9,
  "routines": [
    {
      "id": 2,
      "name": "Resistencia básica",
      "exercises": ["Press banca", "Sentadilla"],
      "idCreator": 7,
      "creatorName": "Anthony Stark",
      "programs": [
        { "id": 3, "name": "Fuerza total" },
        { "id": 5, "name": "Resistencia general" }
      ]
    }
  ]
}
```

Reglas:

- Solo el propio `CLIENT` puede consultarlo (`403 ROUTINE_ASSIGNMENT_REQUEST_ACCESS_DENIED` en caso contrario).
- El cliente debe existir y estar activo (`404 CLIENT_NOT_FOUND`).
- Devuelve todas las rutinas que pertenecen a al menos un programa activo en el que el cliente tiene una inscripción `Activo`.
- Cada rutina incluye `id`, `name`, los nombres de sus `exercises`, `idCreator`, `creatorName` y `programs`, un arreglo de `{ id, name }` con los programas activos que comparte con el cliente. No incluye la estructura de bloques.
- Es un listado no ordenable: no acepta `sortBy` ni `sortOrder`.

### 4.3 Listar solicitudes pendientes

```http
GET /api/request/routine_assignment?date=2026-12-11
GET /api/request/routine_assignment?search=light&type=ASIGNAR&dateFrom=2026-12-01&dateTo=2026-12-31&sortBy=routineName&sortOrder=asc
```

Respuesta `200`:

```json
{
  "requests": [
    {
      "id": 1,
      "clientId": 9,
      "clientName": "Light Yagami",
      "routineId": 2,
      "routineName": "Resistencia básica",
      "date": "2026-12-11T00:00:00.000Z",
      "type": "ASIGNAR"
    }
  ]
}
```

- `CLIENT`: solo sus solicitudes.
- `TRAINER` / `HEAD_TRAINER`: solo las solicitudes cuya intersección de programas comparten y atienden por completo.
- `ADMIN`: todas.
- `search` es opcional y busca, sin distinguir mayúsculas, en `clientName` y `routineName`.
- `type` es opcional y filtra por `ASIGNAR`, `REASIGNAR` o `DESASIGNAR`.
- `date` es opcional y usa el formato `YYYY-MM-DD`. Filtra por el día completo (UTC).
- `dateFrom` y `dateTo` son opcionales, usan `YYYY-MM-DD` y forman un rango inclusivo; se puede enviar solo uno de los dos. No se pueden combinar con `date`: enviar `date` junto a `dateFrom` o `dateTo` produce `INVALID_DATA`.
- `sortBy` es opcional y acepta `id` (identificador de la solicitud), `clientName`, `routineName`, `date` o `type`.
- `sortOrder` es opcional y acepta `asc` o `desc`. Por defecto se ordena por fecha descendente y, a igual fecha, por `idRequest` descendente.
- Errores `400 INVALID_DATA`: fecha con formato inválido, `date` combinado con `dateFrom`/`dateTo`, `dateFrom` posterior a `dateTo`, o `type`/`sortBy`/`sortOrder` fuera de los valores permitidos.

### 4.4 Rechazar o cancelar una solicitud

```http
DELETE /api/request/routine_assignment/:id
```

Respuesta `204` sin cuerpo.

- `ADMIN` puede rechazar cualquier solicitud.
- `CLIENT` solo la suya.
- `TRAINER` / `HEAD_TRAINER` solo las que puede atender por completo.
- Si la solicitud no existe o el actor no tiene alcance sobre ella, se devuelve `404 ROUTINE_ASSIGNMENT_REQUEST_NOT_FOUND`.

### 4.5 Aceptar una solicitud

La aceptación reutiliza el endpoint existente de asignación de rutinas:

```http
POST /api/routines/:id/assignments
Content-Type: application/json

{ "clientId": 9 }
```

Respuesta `201`:

```json
{
  "assignment": {
    "routineId": 2,
    "clientId": 9
  }
}
```

Reglas para `TRAINER` y `HEAD_TRAINER`:

- **La solicitud pendiente es opcional.** Si existe, se consume; si no existe, el actor puede asignar directamente siempre que cumpla el resto de las reglas.
- El actor debe tener acceso a la rutina (permiso de generación en algún programa de la rutina, o validación si es jefe de sala).
- El actor debe atender **todos** los programas compartidos por el cliente y la rutina. Si le falta alguno, se devuelve `403 ROUTINE_ASSIGNMENT_PERMISSION_DENIED`.
- Se mantienen las validaciones previas: rutina aprobada, cliente activo y sin asignación duplicada.

Reglas para `ADMIN`:

- Puede asignar directamente sin solicitud previa, pero la rutina debe compartir al menos un programa activo con una inscripción `Activo` del cliente.
- Si existe una solicitud pendiente para el par cliente-rutina, también se consume al asignar.

En todos los casos, si la asignación se crea, la solicitud pendiente se elimina en la misma transacción cuando existe.

Errores del endpoint de aceptación:

| Código HTTP | Código de error | Cuándo |
|---|---|---|
| `400` | `INVALID_DATA` | `clientId` ausente o inválido. |
| `403` | `ROUTINE_ASSIGNMENT_NOT_ALLOWED` | El actor es `CLIENT`. |
| `403` | `ROUTINE_ACCESS_DENIED` | El actor no tiene acceso a la rutina. |
| `403` | `ROUTINE_ASSIGNMENT_PERMISSION_DENIED` | No atiende todos los programas compartidos. |
| `404` | `ROUTINE_NOT_FOUND` | La rutina no existe. |
| `404` | `CLIENT_NOT_FOUND` | El cliente no existe. |
| `409` | `ROUTINE_NOT_APPROVED` | La rutina no está aprobada. |
| `409` | `CLIENT_INACTIVE` | El cliente no tiene la cuenta activa. |
| `409` | `ROUTINE_ALREADY_ASSIGNED` | El cliente ya tiene esa rutina asignada. |
| `409` | `ROUTINE_NOT_SHARED_WITH_CLIENT` | La rutina no comparte ningún programa activo con una inscripción `Activo` del cliente. |

## 5. Reglas de negocio consolidadas

1. Solo un `CLIENT` inicia solicitudes, y solo para sí mismo.
2. La rutina solicitada debe estar aprobada.
3. El cliente debe tener una inscripción `Activo` en al menos uno de los programas activos de la rutina.
4. El par cliente-rutina admite una sola solicitud pendiente.
5. Un `TRAINER` o `HEAD_TRAINER` puede aceptar una solicitud o asignar directamente, pero solo si atiende todos los programas compartidos.
6. El `ADMIN` puede asignar directamente y también aceptar solicitudes, siempre que exista un programa activo compartido con una inscripción `Activo` del cliente.
7. Aceptar consume la solicitud si existe, de forma transaccional junto con la asignación.
8. Rechazar y cancelar eliminan la fila; no se guarda histórico de solicitudes resueltas.
9. Al eliminar una rutina se eliminan sus solicitudes pendientes de asignación. Al desactivar o eliminar un cliente se eliminan todas sus solicitudes pendientes de asignación.
10. Al desactivar un programa se desasignan (estado `Inactivo`) las rutinas asignadas que solo compartían ese programa activo con el cliente: dejan de cumplir la regla de programa activo compartido. Si la rutina comparte otro programa activo con una inscripción `Activo` del cliente, la asignación se conserva.

## 6. Ubicación en el código

| Componente | Archivo |
|---|---|
| Entidad y tipos | `backend/src/domain/entities/routine-assignment-request.ts` |
| Política de solicitudes | `backend/src/domain/policies/routine-assignment-request-policy.ts` |
| Crear solicitud | `backend/src/application/use-cases/create-routine-assignment-request/` |
| Listar solicitudes | `backend/src/application/use-cases/list-routine-assignment-requests/` |
| Rechazar/cancelar | `backend/src/application/use-cases/delete-routine-assignment-request/` |
| Aceptar solicitud | `backend/src/application/use-cases/assign-routine/` |
| Transacción de aceptación | `backend/src/infrastructure/database/prisma/prisma-routine-assignment-data-source.ts` |
| Persistencia de solicitudes | `backend/src/infrastructure/database/prisma/prisma-routine-assignment-request-data-source.ts` |
| Rutas y OpenAPI | `backend/src/interfaces/http/api-routes.ts` |
| Validadores | `backend/src/interfaces/validators/routine-assignment-request-schemas.ts` |
| Errores | `backend/src/application/errors/routine-assignment-request-errors.ts` |
| Mapa de códigos HTTP | `backend/src/interfaces/http/http-responses.ts` |

## 7. Pruebas

Pruebas unitarias (no requieren base de datos ni servidor):

```bash
cd backend
npm run test:routine-assignment-request
```

Cubren:

- creación solo por `CLIENT` y solo para su propio `clientId`;
- rutina inexistente, no aprobada, ya asignada o sin programas compartidos;
- duplicado del par cliente-rutina;
- filtro por fecha convertido en rango diario;
- cancelación propia, rechazo por `ADMIN` y rechazo por entrenador solo con permiso en todos los programas compartidos;
- aceptación por entrenador con solicitud pendiente;
- rechazo de la aceptación sin solicitud;
- rechazo de la aceptación sin permiso en todos los programas compartidos;
- asignación directa del `ADMIN` si hay un programa activo compartido y rechazo si no lo hay.

Comandos de verificación del backend:

```bash
npm run typecheck
npm run build
npm run test:routine-assignment-request
```
