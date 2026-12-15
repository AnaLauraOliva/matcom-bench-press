# Solicitudes de inscripción a programas

Documentación del flujo por el que un cliente pide inscribirse, reincorporarse o darse de baja de un programa de entrenamiento, y por el que un administrador acepta o rechaza esas solicitudes.

El flujo iniciado por un cliente no modifica la inscripción directamente: crea una **solicitud pendiente** en la tabla `Peticion_Inscripcion`. La inscripción (`Inscripcion_Programa`) cambia cuando un administrador acepta la solicitud (si existe) o cuando la modifica directamente con el `PATCH` administrativo (sección 5).

## 1. Resumen del flujo

| Paso | Quién | Acción |
|---|---|---|
| 1 | `CLIENT` | Crea una solicitud pendiente. |
| 2 | Todos los roles autenticados | Consultan las solicitudes visibles según su rol. |
| 3 | `ADMIN`, `TRAINER`/`HEAD_TRAINER` del programa o el cliente dueño | Aceptan (solo `ADMIN`) o rechazan/cancelan la solicitud. |
| 4 | `ADMIN` | Al aceptar, se inscribe al cliente y se elimina la solicitud si existe, todo en una sola transacción. |

Una solicitud pendiente representa una de tres operaciones:

| Tipo | Origen | Significado |
|---|---|---|
| `ASIGNAR` | `POST /api/request/training_program` | El cliente pide inscribirse por primera vez en un programa. |
| `REASIGNAR` | `PATCH /api/clients/:id/programs/:programId` con `state: "Activo"` | El cliente pide volver a un programa del que había salido. |
| `DESASIGNAR` | `PATCH /api/clients/:id/programs/:programId` con `state: "Inactivo"` | El cliente pide la baja de un programa. |

`Completado` no es una operación que pueda solicitar un cliente. Ese estado lo aplica directamente un administrador.

## 2. Modelo de datos

### Tabla `Peticion_Inscripcion`

| Columna | Tipo | Descripción |
|---|---|---|
| `idRequest` | `SERIAL` (PK) | Identificador de la solicitud. |
| `id_cliente` | `INTEGER` (FK a `Cliente`) | Cliente que pide la operación. |
| `id_programa_entrenamiento` | `INTEGER` (FK a `Programa_de_Entrenamiento`) | Programa afectado. |
| `date` | `DATE` | Fecha en que se creó la solicitud. |
| `type` | `AssignamentType` | `ASIGNAR`, `REASIGNAR` o `DESASIGNAR`. |

Restricción única:

```
UNIQUE (id_cliente, id_programa_entrenamiento)
```

Esto garantiza que un cliente tenga como máximo **una solicitud pendiente** por programa. El par cliente-programa se reutiliza al aceptar o rechazar; no se mantiene un histórico de solicitudes resueltas.

### Enum `AssignamentType`

```prisma
enum AssignamentType {
  ASIGNAR
  REASIGNAR
  DESASIGNAR
}
```

### Migraciones involucradas

| Migración | Cambio |
|---|---|
| `20261211032111_agregar_solicitudes` | Crea `Peticion_Inscripcion` (y `Peticion_Asignacion`). |
| `20261211033958_agregar_fecha` | Añade `date` a las solicitudes. |
| `20261211040350_agregar_desasignacion` | Crea el enum `AssignamentType` con `ASIGNAR` y `DESASIGNAR`. |
| `20261211041946_agregar_solicitud_de_desinscribir` | Añade `type` a `Peticion_Inscripcion`. |
| `20261211045256_agregar_reasignar` | Añade `REASIGNAR` al enum. |

## 3. Roles y visibilidad

| Rol | Crear | Listar | Aceptar | Rechazar/cancelar |
|---|---|---|---|---|
| `CLIENT` | Solo para sí mismo (`ASIGNAR`, `REASIGNAR`, `DESASIGNAR`) | Solo sus solicitudes | ❌ | Solo las suyas |
| `TRAINER` | ❌ | Solo programas que atiende | ❌ | Solo programas que atiende |
| `HEAD_TRAINER` | ❌ | Solo programas que atiende | ❌ | Solo programas que atiende |
| `ADMIN` | ❌ | Todas | ✅ | Cualquiera |

Un entrenador o jefe de sala "atiende" un programa si tiene permiso de **generación** o de **validación** de rutinas sobre ese programa.

No existe un endpoint para consultar una solicitud individual: solo se listan las solicitudes pendientes visibles para el actor.

## 4. Endpoints

Todas las rutas requieren `Authorization: Bearer <token>`.

### 4.1 Crear solicitud de inscripción (`ASIGNAR`)

```http
POST /api/request/training_program
Content-Type: application/json

{
  "clientId": 11,
  "programId": 1
}
```

Respuesta `201`:

```json
{
  "request": {
    "id": 4,
    "clientId": 11,
    "clientName": "Ace Portgas",
    "programId": 1,
    "programName": "Hipertrofia inicial",
    "date": "2026-12-11T00:00:00.000Z",
    "type": "ASIGNAR"
  }
}
```

Reglas:

- Solo un `CLIENT` puede crear solicitudes y únicamente para su propio `clientId`.
- El cliente debe estar activo.
- El programa debe existir y estar activo.
- No puede existir otra solicitud pendiente para el mismo par cliente-programa.
- La fecha se registra automáticamente con el día actual.
- La solicitud se crea siempre con tipo `ASIGNAR`.

Errores:

| Código HTTP | Código de error | Cuándo |
|---|---|---|
| `400` | `INVALID_DATA` | Body o tipos inválidos. |
| `401` | `AUTHENTICATION_REQUIRED` / `INVALID_TOKEN` | Sin token o token inválido. |
| `403` | `INACTIVE_USER` | La cuenta del token ya no está activa. |
| `404` | `USER_DELETED` | La cuenta del token fue eliminada. |
| `403` | `ENROLLMENT_REQUEST_ACCESS_DENIED` | No es `CLIENT` o intenta crear para otro cliente. |
| `404` | `CLIENT_NOT_FOUND` | El cliente no existe o no está activo. |
| `404` | `PROGRAM_NOT_FOUND` | El programa no existe. |
| `409` | `PROGRAM_INACTIVE` | El programa está inactivo. |
| `409` | `ENROLLMENT_REQUEST_ALREADY_EXISTS` | Ya existe una solicitud pendiente para ese par. |

### 4.2 Listar programas activos para la solicitud

```http
GET /api/request/training_program/options?clientId=9
```

Respuesta `200`:

```json
{
  "clientId": 9,
  "programs": [
    { "id": 1, "name": "Hipertrofia inicial" },
    { "id": 3, "name": "Movilidad y Bienestar" }
  ]
}
```

Reglas:

- Solo el propio `CLIENT` puede consultarlo (`403 ENROLLMENT_REQUEST_ACCESS_DENIED` si no es `CLIENT` o si `clientId` no es el suyo).
- El cliente debe existir y estar activo (`404 CLIENT_NOT_FOUND`).
- Devuelve todos los programas con `active = true`, con su `id` y `name`.
- Es un listado no ordenable: no acepta `sortBy` ni `sortOrder`.

### 4.3 Listar solicitudes pendientes

```http
GET /api/request/training_program
GET /api/request/training_program?date=2026-12-11
GET /api/request/training_program?search=light&type=ASIGNAR&dateFrom=2026-12-01&dateTo=2026-12-31&sortBy=clientName&sortOrder=asc
```

Respuesta `200`:

```json
{
  "requests": [
    {
      "id": 5,
      "clientId": 11,
      "clientName": "Ace Portgas",
      "programId": 3,
      "programName": "Movilidad y Bienestar",
      "date": "2026-12-11T00:00:00.000Z",
      "type": "DESASIGNAR"
    }
  ]
}
```

Reglas:

- `search` es opcional y busca, sin distinguir mayúsculas, en `clientName` y `programName`.
- `type` es opcional y filtra por `ASIGNAR`, `REASIGNAR` o `DESASIGNAR`.
- `date` es opcional y usa el formato `YYYY-MM-DD`. Filtra por el día completo, desde las `00:00:00` hasta antes de las `00:00:00` del día siguiente (UTC).
- `dateFrom` y `dateTo` son opcionales, usan `YYYY-MM-DD` y forman un rango inclusivo. Se puede enviar solo uno de los dos para dejar el rango abierto por un extremo. No se pueden combinar con `date`: enviar `date` junto a `dateFrom` o `dateTo` produce `INVALID_DATA`.
- `sortBy` es opcional y acepta `id` (identificador de la solicitud), `clientName`, `programName`, `date` o `type`.
- `sortOrder` es opcional y acepta `asc` o `desc`. Por defecto se ordena por fecha descendente y, a igual fecha, por `idRequest` descendente.
- Un `CLIENT` solo ve sus solicitudes.
- Un `TRAINER` o `HEAD_TRAINER` ve las solicitudes de los programas que atiende.
- Un `ADMIN` ve todas.

Errores: `400 INVALID_DATA` si una fecha tiene un formato inválido, si se combinan `date` y el rango `dateFrom`/`dateTo`, si `dateFrom` es posterior a `dateTo`, o si `type`, `sortBy` o `sortOrder` no pertenecen a los valores permitidos; además, los errores de sesión habituales.

### 4.4 Rechazar o cancelar una solicitud

```http
DELETE /api/request/training_program/:id
```

Respuesta `204` sin cuerpo.

Reglas:

- Un `ADMIN` puede eliminar cualquier solicitud (rechazo).
- Un `TRAINER` o `HEAD_TRAINER` solo puede eliminar solicitudes de los programas que atiende (permiso de generación o validación).
- Un `CLIENT` solo puede eliminar sus propias solicitudes (cancelación).
- La fila se elimina físicamente de `Peticion_Inscripcion`.
- Si la solicitud no existe, un cliente intenta borrar una ajena o un entrenador no atiende el programa, se devuelve `404` (no se revela su existencia).

Errores:

| Código HTTP | Código de error | Cuándo |
|---|---|---|
| `400` | `INVALID_DATA` | `:id` no es un entero positivo. |
| `404` | `ENROLLMENT_REQUEST_NOT_FOUND` | No existe, no pertenece al cliente o el entrenador no atiende el programa. |

### 4.5 Solicitar baja o reasignación (`PATCH` de la inscripción)

El cliente reutiliza el endpoint de cambio de estado de una inscripción existente:

```http
PATCH /api/clients/:id/programs/:programId
Content-Type: application/json

{ "state": "Inactivo" }
```

Mapeo:

| `state` enviado | Solicitud creada |
|---|---|
| `"Inactivo"` | `DESASIGNAR` |
| `"Activo"` | `REASIGNAR` |
| `"Completado"` | Rechazado con `422 ENROLLMENT_REQUEST_STATE_NOT_ALLOWED` |

Respuesta `200`:

```json
{
  "request": {
    "id": 5,
    "clientId": 11,
    "clientName": "Ace Portgas",
    "programId": 3,
    "programName": "Movilidad y Bienestar",
    "date": "2026-12-11T00:00:00.000Z",
    "type": "DESASIGNAR"
  }
}
```

Reglas:

- Solo un `CLIENT` puede usar el endpoint para solicitar cambios, y solo sobre su propio `clientId`.
- Debe existir la inscripción del cliente en ese programa.
- Para pedir `REASIGNAR` (`Activo`) el programa debe estar activo.
- No puede existir otra solicitud pendiente para el par cliente-programa.
- No se modifica la inscripción: solo se crea la solicitud.

Errores adicionales:

| Código HTTP | Código de error | Cuándo |
|---|---|---|
| `403` | `CLIENT_ACCESS_DENIED` | El actor no es el cliente dueño o el rol no está permitido. |
| `404` | `CLIENT_NOT_FOUND` | El cliente no existe. |
| `404` | `ENROLLMENT_NOT_FOUND` | No hay inscripción del cliente en el programa. |
| `409` | `PROGRAM_INACTIVE` | Se pide `Activo` en un programa inactivo. |
| `409` | `ENROLLMENT_REQUEST_ALREADY_EXISTS` | Ya hay una solicitud pendiente. |
| `422` | `ENROLLMENT_REQUEST_STATE_NOT_ALLOWED` | Se pide `Completado`. |

El mismo `PATCH`, usado por un `ADMIN`, sigue cambiando el estado directamente (ver sección 5).

### 4.6 Aceptar una solicitud

```http
POST /api/programs/:id/clients
Content-Type: application/json

{ "clientId": 11 }
```

Respuesta `200`:

```json
{
  "enrollment": {
    "programId": 1,
    "clientId": 11,
    "state": "Activo",
    "registrationDate": "2026-12-11T00:00:00.000Z"
  }
}
```

Reglas:

- Solo `ADMIN`.
- **La solicitud pendiente es opcional.** Si existe, se consume; si no existe, el cliente se inscribe directamente. Esto permite que el administrador use el endpoint para inscribir sin una solicitud previa.
- En una única transacción se busca la solicitud (si existe), se hace `upsert` de la inscripción y se elimina la solicitud.
- El `state` del cuerpo es opcional. Si se omite, lo decide el tipo de solicitud cuando existe:
  - `DESASIGNAR` → `Inactivo`.
  - `ASIGNAR` o `REASIGNAR` → `Activo`.
  - Sin solicitud → `Activo`.
- Si se envía `state`, ese valor prevalece sobre el tipo. Por ejemplo, es posible aceptar una solicitud `DESASIGNAR` con `state: "Completado"`.
- Si el estado final es `Activo`, se exige que el programa esté activo. Si el `state` se omite y no hay solicitud, el estado por defecto es `Activo`, por lo que también se comprueba el estado del programa.
- El cliente debe existir y estar activo.

Errores:

| Código HTTP | Código de error | Cuándo |
|---|---|---|
| `400` | `INVALID_DATA` | `clientId` ausente/inválido o `state` inválido. |
| `403` | `PROGRAM_ACCESS_DENIED` | El actor no es `ADMIN`. |
| `404` | `CLIENT_NOT_FOUND` | El cliente no existe o no está activo. |
| `409` | `PROGRAM_INACTIVE` | Se intenta dejar la inscripción en `Activo` con el programa inactivo. |

## 5. Cambio directo por parte del `ADMIN`

El `PATCH /api/clients/:id/programs/:programId` conserva su comportamiento administrativo:

- Un `ADMIN` cambia el estado de la inscripción directamente (`Activo`, `Inactivo` o `Completado`).
- **No exige una solicitud pendiente.** Ninguno de los dos caminos de administración la exige; el endpoint de aceptación (`POST /api/programs/:id/clients`) la consume si existe.
- Debe existir la inscripción (`404 ENROLLMENT_NOT_FOUND` si no).
- La baja se representa como `Inactivo`; la fila no se borra.
- Reactivar (`Activo`) exige un programa activo.
- `Completado` no es terminal: luego puede volver a `Activo`/`Inactivo`, y el cliente puede pedir `REASIGNAR`.

Comparación de caminos:

| Camino | ¿Exige solicitud pendiente? | Efecto |
|---|---|---|
| `PATCH` como `ADMIN` | ❌ No | Cambia la inscripción directamente, incluido `Completado`. |
| `PATCH` como `CLIENT` | ❌ No (la crea) | Crea una solicitud `REASIGNAR` o `DESASIGNAR`. |
| `POST /api/programs/:id/clients` | ❌ No (la consume si existe) | Inscribe/actualiza y, si había solicitud, la elimina. |

## 6. Reglas de negocio consolidadas

1. Solo un `CLIENT` inicia solicitudes, y solo para sí mismo.
2. Un programa debe estar activo para crear una solicitud `ASIGNAR` o `REASIGNAR`.
3. Un cliente debe tener una inscripción existente para pedir `REASIGNAR` o `DESASIGNAR`.
4. El par cliente-programa admite una sola solicitud pendiente.
5. Aceptar consume la solicitud si existe, de forma transaccional; si no existe, inscribe directamente al cliente.
6. Rechazar y cancelar eliminan la fila; no se guarda histórico de solicitudes resueltas.
7. Un `TRAINER` o `HEAD_TRAINER` solo puede rechazar solicitudes de los programas que atiende.
8. La inscripción no se elimina al pedir o aceptar una baja: pasa a `Inactivo`.
9. `Completado` solo lo puede fijar un administrador, ya sea con el `PATCH` directo o al aceptar una solicitud. Ningún cliente, entrenador o jefe de sala puede establecerlo.
10. Al desactivar un programa se eliminan sus solicitudes pendientes de inscripción. Al desactivar o eliminar un cliente se eliminan todas sus solicitudes pendientes de inscripción.

## 7. Detalles de implementación a tener en cuenta

- `date` se guarda como `DATE` en PostgreSQL, por eso las respuestas muestran `T00:00:00.000Z`.
- La creación de una solicitud `ASIGNAR` no comprueba si el cliente ya está inscrito; la aceptación hace `upsert`, por lo que actualizaría el estado de la inscripción existente.
- La aceptación no exige una solicitud pendiente: si no existe, crea la inscripción con estado `Activo` (o con el `state` indicado).
- Al aceptar, el `state` explícito del cuerpo tiene prioridad sobre el tipo de solicitud.
- El cliente Prisma generado está en `backend/src/infrastructure/database/generated` y no se versiona.

## 8. Ubicación en el código

| Componente | Archivo |
|---|---|
| Entidad y tipos | `backend/src/domain/entities/enrollment-request.ts` |
| Política de solicitudes | `backend/src/domain/policies/enrollment-request-policy.ts` |
| Crear solicitud | `backend/src/application/use-cases/create-enrollment-request/` |
| Listar solicitudes | `backend/src/application/use-cases/list-enrollment-requests/` |
| Rechazar/cancelar | `backend/src/application/use-cases/delete-enrollment-request/` |
| Cambio directo o solicitud desde `PATCH` | `backend/src/application/use-cases/change-enrollment-state/` |
| Aceptar solicitud | `backend/src/application/use-cases/enroll-client/` |
| Transacción de aceptación | `backend/src/infrastructure/database/prisma/prisma-program-management-data-source.ts` |
| Persistencia de solicitudes | `backend/src/infrastructure/database/prisma/prisma-enrollment-request-data-source.ts` |
| Rutas y OpenAPI | `backend/src/interfaces/http/api-routes.ts` |
| Validadores | `backend/src/interfaces/validators/enrollment-request-schemas.ts` y `client-schemas.ts` |
| Errores | `backend/src/application/errors/enrollment-request-errors.ts` |
| Mapa de códigos HTTP | `backend/src/interfaces/http/http-responses.ts` |

## 9. Pruebas

Pruebas unitarias (no requieren base de datos ni servidor):

```bash
cd backend
npm run test:enrollment-request
```

Cubren:

- creación solo por `CLIENT` y solo para su propio `clientId`;
- programa inexistente o inactivo;
- duplicado del par cliente-programa;
- filtro por fecha convertido en rango diario;
- cancelación propia, rechazo por `ADMIN`, rechazo por entrenador/jefe de sala solo en programas que atiende y `404` fuera de su alcance;
- `PATCH` de cliente que genera `DESASIGNAR`/`REASIGNAR`;
- rechazo de `Completado` para clientes;
- cambio directo del `ADMIN` sin crear solicitudes.

Comandos de verificación del backend:

```bash
npm run typecheck
npm run build
npm run test:enrollment-request
```
