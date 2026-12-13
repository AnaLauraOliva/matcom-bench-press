# Avance del backend frente a los requisitos

Documento de seguimiento del backend de **matcom-bench-press** contrastado con los requerimientos funcionales (RF), no funcionales (RNF) y restricciones de integridad del informe `4_SQLote.pdf`, y con la problemática descrita en `4_Gestión_para_la_generación_automática_de_planes_de_entrenamiento.txt`.

> **Estado analizado:** rama `develop`, commit `fd5aa5c` (12 de diciembre de 2026). Incluye el reporte de rutinas generadas automáticamente integrado desde `feat/reporte-rutinas-automáticas`.
>
> **Alcance:** se evalúa el backend. Cuando un requisito depende de la interfaz de usuario se indica expresamente; el frontend solo se usa como evidencia cuando el RF lo exige (tablas, gráficos, PDF, cierre de sesión).
>
> **Fuentes consultadas:** `4_SQLote.pdf`, `4_Gestión_para_la_generación_automática_de_planes_de_entrenamiento.txt`, `backend/prisma/schema.prisma`, `backend/src/interfaces/http/api-routes.ts`, los casos de uso de `backend/src/application/use-cases/`, los servicios de dominio y la documentación existente en `Docs/Documentación/`.

## Leyenda

| Estado | Significado |
|---|---|
| ✅ | Implementado y verificable en el backend actual. |
| 🟡 | Implementado parcialmente: existe una base funcional, pero falta una parte del requisito. |
| ❌ | No implementado en el backend. |
| ⚪ | Corresponde principalmente al frontend o a un proceso externo al backend. |

## 1. Resumen ejecutivo

- La API monta **62 rutas** agrupadas en autenticación, sedes, usuarios, ejercicios, rutinas, programas, clientes, validación, reportes, solicitudes de inscripción, solicitudes de asignación, solicitudes de ajuste y sesiones.
- El núcleo del problema está cubierto: usuarios y roles, programas, banco de ejercicios, generación automática con parámetros, validación por jefe de sala, asignación de rutinas, sesiones, ajustes y comparación de rutinas.
- La mayor brecha está en los **reportes y análisis agregados** (RF-21, RF-23, RF-25, RF-27 y RF-29). Los datos necesarios existen en PostgreSQL, pero faltan endpoints que los agreguen y los presenten. Ya cuentan con un reporte dedicado RF-22, RF-28 (abandono de ejercicios) y el reporte de progreso de clientes.
- Otra brecha importante es la **capa visual**: gráficos, exportación a PDF, ordenamiento de todas las columnas y el panel del cliente aún no están completos en el frontend (RF-30, RF-31, RF-32 y parte de RF-16).
- Existen funcionalidades adicionales ya implementadas que no aparecen de forma explícita en la tabla de RF del PDF: solicitudes de inscripción a programas, solicitudes de asignación de rutinas, historial de validación, consistencia PostgreSQL–MongoDB y borrado lógico de usuarios.

Conteo sobre los 33 RF:

| Estado | Cantidad | RF |
|---|---:|---|
| ✅ Implementado | 24 | RF-01 a RF-12, RF-14 a RF-18, RF-19, RF-20, RF-22, RF-24, RF-26, RF-28 y RF-33 |
| 🟡 Parcial | 5 | RF-13, RF-21, RF-25, RF-30 y RF-32 |
| ❌ Pendiente | 4 | RF-23, RF-27, RF-29 y RF-31 |

> RF-30, RF-31 y RF-33 se refieren a la interfaz o al cierre de sesión; se incluyen en el conteo para no perder de vista el sistema completo, aunque el backend no sea su responsable principal.

## 2. Requerimientos funcionales

### 2.1 Usuarios, roles, entrenadores y clientes

| ID | Requisito | Estado | Evidencia y observaciones |
|---|---|---|---|
| RF-01 | Autenticación mediante credenciales. | ✅ | `POST /api/auth/login` valida email/contraseña con bcrypt, rechaza usuarios inactivos y emite un JWT con `idUser` y `role`. |
| RF-02 | Restringir funcionalidades según el rol (Administrador, Entrenador, Jefe de Sala, Cliente). | ✅ | Middleware de autenticación + políticas de dominio por caso de uso (`ProgramAccessPolicy`, `RoutineAccessPolicy`, `ClientAccessPolicy`, `SessionPolicy`, etc.). El registro también aplica una matriz de quién puede crear cada rol. |
| RF-03 | Gestionar entrenadores: identificador, nombre, especialidad y programas autorizados para generar o validar. | ✅ | `POST /api/auth/register` (ADMIN/HEAD_TRAINER según la matriz), `GET /api/trainers`, `GET /api/trainers/:id/programs`, `PATCH /api/users/:id` para datos y especialidad, y `PATCH /api/programs/:id/trainers/:trainerId` para fijar permisos de generación/validación. |
| RF-04 | Gestionar clientes: identificador, nombre, edad, sede y programas inscritos. | ✅ | Registro de `CLIENT` con edad, género y sede; `GET /api/clients` con filtros por sede, programa, estado de inscripción, edad y género; `GET /api/clients/:id/programs`; `PATCH /api/clients/:id/programs/:programId` para el estado de inscripción. |

### 2.2 Programas, ejercicios y clasificación

| ID | Requisito | Estado | Evidencia y observaciones |
|---|---|---|---|
| RF-05 | Gestionar programas: identificador, nombre, objetivo y grupos musculares a cubrir. | ✅ | `POST /api/programs`, `PATCH /api/programs/:id`, `GET /api/programs` y `GET /api/programs/:id`. Los grupos musculares se guardan en `Programa_Cubre_Grupo`. No hay borrado físico: se desactiva el programa para conservar el histórico. |
| RF-06 | Consultar el banco de ejercicios y permitir a los entrenadores registrar ejercicios. | ✅ | `GET /api/exercises` para todos los roles autenticados y `POST /api/exercises` para entrenadores/jefes de sala (el administrador también puede gestionar). |
| RF-07 | Clasificar ejercicios por grupo muscular, tipo e intensidad. | ✅ | El cuerpo de creación/edición acepta `types` (fuerza, cardio, flexibilidad), `muscleGroupIds` e `intensity` (baja, media, alta). Se persiste en `Clasificacion_por_Tipo`, `Clasificacion_por_Grupo_Muscular` y `Ejercicio.intensidad`. |
| RF-08 | Impedir ejercicios duplicados. | ✅ | `Ejercicio.nombre` y `Ejercicio.descripcion` son `UNIQUE`; además se comprueba `findByName` antes de crear/editar y se traduce el error Prisma `P2002` a un error de duplicado. |

### 2.3 Generación, parámetros, consulta y validación de rutinas

| ID | Requisito | Estado | Evidencia y observaciones |
|---|---|---|---|
| RF-09 | Generar rutinas automáticamente a partir de ejercicios seleccionados. | ✅ | `POST /api/routines`. El `RoutineGenerator` selecciona ejercicios del banco, permite preseleccionar algunos y persiste la rutina en PostgreSQL y su estructura de bloques en MongoDB. También existe generación manual (`POST /api/routines/manual`). |
| RF-10 | Generar considerando intensidad, tipo, distribución muscular, proporción de ejercicios y cantidad total. | ✅ | El cuerpo de generación acepta `intensity`, `typeProportions`, `muscleGroupIds`, `exerciseCount` y `exercises` preferidos. El generador reparte cuotas por tipo con el método del resto mayor y prioriza la cobertura muscular y la intensidad objetivo. |
| RF-11 | Almacenar los parámetros usados en cada rutina. | ✅ | La tabla `Rutina` guarda proporciones de fuerza/cardio/flexibilidad y cantidad de ejercicios. `GET /api/routines/:id/parameters` devuelve los parámetros declarados y los datos de la rutina. |
| RF-12 | Permitir que los entrenadores consulten rutinas de otros entrenadores del mismo programa. | ✅ | `GET /api/routines` aplica el alcance por rol: un `TRAINER` ve las rutinas de los programas donde tiene permiso de generación; un `HEAD_TRAINER` ve las de generación o validación. `GET /api/programs/:id/routines` permite el filtrado por programa. |
| RF-13 | El jefe de sala revisa, aprueba o solicita una nueva rutina. | 🟡 | La revisión, aprobación y rechazo con observaciones están implementados (`POST /api/validation/routines/:id/accept`, `POST /api/validation/routines/:id/reject`) y queda historial. No existe una entidad específica de “solicitud de nueva rutina”; el flujo se cubre con el rechazo y la posterior regeneración por parte del entrenador. |
| RF-14 | Gestionar estructuras variables de rutina con bloques (calentamiento, circuito, serie, descanso). | ✅ | La estructura se guarda en MongoDB, colección `rutina_estructura`, con bloques anidables. Hay validación de esquema, referencias cruzadas a ejercicios y un servicio periódico de consistencia entre PostgreSQL y MongoDB. |

### 2.4 Asignación, consulta y seguimiento

| ID | Requisito | Estado | Evidencia y observaciones |
|---|---|---|---|
| RF-15 | Asignar rutinas a clientes evitando asignaciones duplicadas. | ✅ | `POST /api/routines/:id/assignments`. Solo se asignan rutinas aprobadas; se comprueba que el cliente esté activo y que la rutina no esté ya asignada. La solicitud de asignación es opcional: si existe, se consume. La clave primaria compuesta de `Rutina_Asignada` también impide duplicados. |
| RF-16 | Permitir a los clientes acceder a sus rutinas asignadas. | ✅ | `GET /api/routines` devuelve al `CLIENT` únicamente sus rutinas asignadas. El personal puede consultar las de un cliente con `GET /api/clients/:id/routines`. La vista del cliente en el frontend todavía es mínima. |
| RF-17 | Registrar cada sesión ejecutada por un cliente dentro de una rutina. | ✅ | `POST /api/sessions`. Exige que la rutina esté aprobada y asignada en estado `Activo`, que los ejercicios pertenezcan a la rutina y calcula la tasa de finalización. |
| RF-18 | Permitir a clientes y entrenadores consultar reportes de progreso. | ✅ | `GET /api/report/progress` agrega las sesiones ejecutadas y devuelve métricas de progreso (sesiones, minutos, duración promedio, tasa de finalización promedio y ejercicios completados), desglose por programa de entrenamiento (`byProgram`, incluye los programas recibidos aunque no tengan sesiones, con métricas en cero), evolución mensual, comparación por rutina y por cliente, y actividad reciente. Un `CLIENT` solo consulta su propio progreso; `TRAINER`/`HEAD_TRAINER` ven las sesiones de sus programas; `ADMIN` ve todo. Filtra por cliente, programa, rutina y rango de fechas. La vista del frontend queda pendiente (RF-30), pero el backend ya expone el reporte. |
| RF-19 | Permitir a los clientes solicitar ajustes de rutina y elegir al entrenador. | ✅ | `POST /api/adjustment-requests` recibe `routineId`, `trainerId` y motivo; `GET /api/routines/:id/adjustment-trainers` lista los entrenadores elegibles. |
| RF-20 | Registrar las solicitudes de ajuste y sus resultados. | ✅ | `GET /api/adjustment-requests`, `GET /api/adjustment-requests/:id` y `PATCH /api/adjustment-requests/:id`. Se guardan estado, resultado, fecha de resolución y la relación `Es_Modificacion` entre rutina original y modificada. |

### 2.5 Reportes y análisis

| ID    | Requisito                                                                                                                             | Estado | Evidencia y observaciones                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RF-21 | Generar reportes de creación de rutinas, ejercicios más utilizados, distribución de intensidades y desempeño de clientes.             | 🟡     | Los datos base existen (rutinas, validaciones, sesiones, ejercicios), pero no hay endpoints consolidados para la mayoría de esos reportes. `GET /api/routines` y `GET /api/validators/:id/routines` cubren listados, no agregaciones.                                                                                                                                                                                                                                                                                                                                                                                                                 |
| RF-22 | Obtener rutinas generadas automáticamente para un programa, con creador, fecha y parámetros.                                          | ✅      | `GET /api/report/routine?programId=...` devuelve el listado paginado de rutinas con `automaticGeneration = true`, incluyendo nombre, creador, fecha y parámetros. Permite filtrar por `creatorName` y rango de fechas, ordenar por varias columnas y devuelve un `summary` con totales por creador y por mes, listo para graficar. El `ADMIN` ve cualquier programa; `TRAINER`/`HEAD_TRAINER` necesitan permiso de generación o validación; el `CLIENT` no tiene acceso y recibe 403 `AUTOMATIC_ROUTINE_REPORT_ACCESS_DENIED`.                                                                                                                                                                              |
| RF-23 | Obtener los ejercicios más utilizados en las rutinas finales de un programa, por intensidad y grupo muscular.                         | ❌      | No hay endpoint de agregación. La información está disponible en `Inlcluye_Ejercicio`, `Clasificacion_por_Tipo`, `Clasificacion_por_Grupo_Muscular` y `Ejercicio.intensidad`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| RF-24 | Listar las rutinas validadas por un revisor, con fecha y observaciones.                                                               | ✅      | `GET /api/validators/:id/routines`, con validaciones, fecha, observaciones y resumen. El historial de validación también se consulta con `GET /api/routines/:id/validation-history`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| RF-25 | Generar un reporte de desempeño de clientes en una rutina, clasificando ejercicios por intensidad y comparando tasas de finalización. | 🟡     | Las sesiones guardan `completionRate`, los ejercicios ejecutados y su estado; los ejercicios tienen intensidad. Falta la agregación por intensidad y la comparación entre clientes/rutinas como endpoint de reporte.                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| RF-26 | Comparar rutinas entre programas verificando distribución muscular, intensidad y criterios de equilibrio.                             | ✅      | `GET /api/routines/comparison` devuelve distribución por grupo muscular, distribución por intensidad, proporciones por tipo, criterios de equilibrio y un resumen de cumplimiento.                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| RF-27 | Determinar la correlación entre intensidad y desempeño promedio de los clientes.                                                      | ❌      | No hay endpoint de correlación. Los datos necesarios (intensidad de ejercicios y tasas de finalización de sesiones) están persistidos.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| RF-28 | Identificar los 10 ejercicios con mayor tasa de abandono, con entrenador creador y programa.                                          | ✅      | `GET /api/report/exercise-abandonment` devuelve el top de ejercicios con mayor tasa de abandono, con entrenador creador y programas. Una relación cliente-ejercicio está abandonada si el cliente no realizó el ejercicio en el último mes (`period.months = 1`), incluyendo a quienes nunca lo ejecutaron. El universo son las rutinas asignadas en estado `Activo`; `assignedClients` y `abandonedClients` no duplican clientes y `abandonmentRate` es el porcentaje abandonado. Admite `programId` y `limit` (10 por defecto, máximo 50). El `ADMIN` ve todos los programas; `TRAINER`/`HEAD_TRAINER` solo los suyos; el `CLIENT` no tiene acceso. |
| RF-29 | Comparar el desempeño de clientes que solicitaron ajustes con el promedio de sus sedes.                                               | ❌      | No hay endpoint. Existen `Solicitud_Ajuste`, `Es_Modificacion`, `Sesion` y `Cliente.id_sede` para construir la consulta.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

### 2.6 Visualización, exportación, ordenamiento y sesión

| ID | Requisito | Estado | Evidencia y observaciones |
|---|---|---|---|
| RF-30 | Presentar resultados mediante tablas y gráficos. | 🟡 | Los endpoints de reportes ya devuelven datos listos para graficar: `GET /api/report/routine` incluye totales por creador y por mes, `GET /api/report/progress` incluye métricas globales, evolución mensual, comparación por rutina/cliente y actividad reciente, y `GET /api/report/exercise-abandonment` devuelve el top de ejercicios abandonados con su resumen. El frontend tiene tablas para varias secciones del entrenador, pero la sección de reportes sigue siendo un marcador de “pendiente de integración” y no hay librería de gráficos instalada. |
| RF-31 | Exportar la información mostrada a archivos PDF. | ❌ | No hay implementación ni dependencia de generación de PDF en el frontend ni en el backend. |
| RF-32 | Permitir ordenar columnas de resultados según el usuario. | 🟡 | Hay `sortBy`/`sortOrder` en clientes, rutinas, rutinas por programa, reporte de rutinas automáticas (nombre, creador, fecha, fuerza, flexibilidad, cardio y cantidad de ejercicios), solicitudes de inscripción, solicitudes de asignación y historial de validación. Faltan sesiones, solicitudes de ajuste, ejercicios, programas y varias columnas de otros reportes. |
| RF-33 | Permitir cerrar sesión. | ✅ | El frontend limpia la sesión y el `localStorage` desde `AuthSessionContext.logout()`. El backend usa JWT sin estado, por lo que no necesita un endpoint de logout; el token deja de usarse en el cliente. |

## 3. Requerimientos no funcionales

| ID | Requisito | Estado | Evidencia y observaciones |
|---|---|---|---|
| RNF-01 | Aplicación web. | ✅ | Backend Express 5 + frontend React 19/Vite consumiendo la API REST. |
| RNF-02 | Interfaz amigable, intuitiva y de fácil uso. | 🟡 | Hay una base visual con Tailwind y componentes reutilizables, pero secciones clave (reportes, panel del cliente) aún son marcadores o están incompletas. |
| RNF-03 | Multiplataforma. | ✅ | Al ser una aplicación web, funciona en cualquier navegador moderno; el backend se ejecuta con Node.js en Linux/Windows. |
| RNF-04 | Disponibilidad prácticamente inmediata de la rutina activa. | 🟡 | Las consultas son directas a PostgreSQL/MongoDB y hay índices en las tablas de sesiones y usuarios. No hay caché dedicada ni pruebas de latencia/carga que demuestren el requisito. |
| RNF-05 | Escalabilidad con múltiples usuarios concurrentes. | 🟡 | Los listados están paginados y hay índices; sin embargo, no se han hecho pruebas de carga ni se han definido límites de concurrencia o estrategias de escalado. |
| RNF-06 | Arquitectura desacoplada, extensible y mantenible. | ✅ | Clean Architecture en cuatro capas (Domain, Application, Interfaces, Infrastructure), con gateways, políticas y casos de uso independientes de Express, Prisma y MongoDB. |
| RNF-07 | Buenas prácticas y documentación mediante docstrings. | 🟡 | El código está tipado en TypeScript y tiene comentarios de intención en los casos de uso y políticas; no todos los módulos tienen docstrings formales ni documentación uniforme. |
| RNF-08 | Pruebas unitarias en frontend y backend. | 🟡 | El backend tiene **35 archivos de prueba** en `backend/test/` (autenticación, usuarios, ejercicios, rutinas, programas, validación, solicitudes, sesiones, reportes de progreso y abandono, consistencia, etc.). El frontend solo tiene una prueba de componente (`GenerateSection.test.tsx`) y la configuración de Vitest. |
| RNF-09 | Control de versiones. | ✅ | Repositorio Git con ramas por funcionalidad y fusiones mediante pull requests (se observan merges de PR en el historial). |
| RNF-10 | Planificación con herramientas CASE. | ⚪ | Se usa GitHub para la gestión del repositorio; no hay evidencia en el repositorio de una herramienta CASE de planificación (Jira, Gantt, etc.). Debe verificarse fuera del código. |
| RNF-11 | Implementar al menos dos patrones de diseño. | ✅ | Se documentan y aplican Adapter, Template Method, Data Mapper, Repository, Factory/Strategy y Observer en frontend, entre otros. |
| RNF-12 | Persistencia permanente de las operaciones relevantes. | 🟡 | PostgreSQL conserva usuarios, programas, rutinas, inscripciones, asignaciones, sesiones y ajustes; MongoDB conserva las estructuras. Hay historial de validación y de ajustes, pero no un registro de auditoría general de todas las operaciones. |

## 4. Restricciones de integridad del informe

El PDF `4_SQLote.pdf` define restricciones semánticas y de negocio (R1–R12). Este es el estado actual:

| ID  | Restricción                                                                | Estado | Observaciones                                                                                                                                                                           |
| --- | -------------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1  | No duplicidad de ejercicios.                                               | ✅      | `UNIQUE` en nombre y descripción + comprobación en el caso de uso.                                                                                                                      |
| R2  | Solo el creador clasifica sus ejercicios.                                  | ✅      | `UpdateExerciseInteractor` y `DeleteExerciseInteractor` comprueban `actor.idUser === creatorId`; solo el creador edita/elimina y define tipos, grupos musculares e intensidad. Aplica también al `ADMIN`. |
| R3  | Un entrenador solo genera/valida rutinas de programas autorizados.         | ✅      | Generación: `GenerateRoutinePermission`; validación: `ValidateRoutinePermission` y rol `HEAD_TRAINER`.                                                                                  |
| R4  | Acceso a rutinas de otros entrenadores solo si atienden el mismo programa. | ✅      | `RoutineAccessPolicy` y los alcances de `GET /api/routines` / `GET /api/programs/:id/routines`.                                                                                         |
| R5  | No duplicidad de asignaciones de rutinas.                                  | ✅      | Clave primaria compuesta de `Rutina_Asignada` + comprobación previa + manejo de concurrencia en la asignación.                                                                          |
| R6  | La rutina solo se asigna a un cliente inscrito en el programa.             | ✅      | Para todos los actores, incluido el `ADMIN`, la rutina debe compartir al menos un programa activo con una inscripción `Activo` del cliente. `TRAINER` y `HEAD_TRAINER` además deben atender todos los programas compartidos. |
| R7  | Las sesiones solo se registran sobre rutinas asignadas.                    | ✅      | `RegisterSessionInteractor` exige asignación existente y en estado `Activo`, además de rutina aprobada y ejercicios pertenecientes a la rutina.                                         |
| R8  | La generación automática conserva sus parámetros.                          | ✅      | Se guardan proporciones y cantidad de ejercicios en `Rutina`; la respuesta y `GET /api/routines/:id/parameters` los exponen.                                                            |
| R9  | Cobertura de grupos musculares coherente con el programa.                  | 🟡     | El generador usa los grupos del programa (o los indicados) y prioriza la cobertura, pero no garantiza que todos los grupos queden cubiertos.                                            |
| R10 | Aprobación por jefe de sala con fecha y observaciones.                     | ✅      | `Validar_Rutina` guarda validador, fecha, aprobación y observaciones; además existe historial de validación.                                                                            |
| R11 | Solicitud de ajuste con entrenador y resultado trazable.                   | ✅      | `Solicitud_Ajuste` guarda cliente, entrenador, rutina, motivo, resultado, estado y fechas; `Es_Modificacion` relaciona la rutina original con la modificada.                            |
| R12 | Consistencia temporal entre eventos.                                       | 🟡     | La fecha de sesión no puede ser futura y la validación se registra al aprobar/rechazar. No se comprueba que la fecha de la sesión sea posterior a la asignación de la rutina.           |

## 5. Funcionalidades adicionales ya implementadas

Estas funcionalidades no aparecen como RF numerados en el PDF, pero forman parte del flujo real y del avance del backend:

- **Solicitudes de inscripción a programas** (`ASIGNAR`, `REASIGNAR`, `DESASIGNAR`) con una única solicitud pendiente por par cliente-programa. Documentadas en [`Documentación Solicitudes de Inscripción.md`](./Documentación%20Solicitudes%20de%20Inscripción.md).
- **Solicitudes de asignación de rutinas**, con visibilidad por programa y consumo transaccional al asignar. Documentadas en [`Documentación Solicitudes de Rutinas.md`](./Documentación%20Solicitudes%20de%20Rutinas.md).
- **Historial de validación de rutinas**: cada evento `Pendiente`, `Aprobada` o `Rechazada` se guarda con actor, fecha y observaciones.
- **Consistencia PostgreSQL–MongoDB**: servicio al arranque y periódico que detecta rutinas sin estructura y elimina documentos huérfanos; comandos `npm run mongo:consistency` y `mongo:consistency:fix`.
- **Borrado lógico y desactivación de usuarios**: `DELETE /api/users/:id` anonimiza y conserva relaciones; `PATCH /api/users/:id/deactivate` desactiva la cuenta. En ambos casos se limpian las solicitudes pendientes del cliente.
- **OpenAPI/Swagger** generado desde `API_ROUTES` y los esquemas Zod, disponible en `/api-docs` y `/openapi.json`.
- **Paginación y filtros** en la mayoría de listados, con validación de parámetros mediante Zod.

## 6. Pendientes priorizados

### Prioridad alta

1. **Reportes agregados (RF-21, RF-23, RF-25, RF-27, RF-29).** Definir endpoints de solo lectura que devuelvan datos ya calculados: ejercicios más usados por programa/intensidad/grupo, distribución de intensidades, desempeño por rutina, correlación intensidad–rendimiento y comparación ajustes vs sede.
2. **Reporte de rutinas generadas automáticamente (RF-22).** Añadir la marca de generación automática o integrar la rama `feat/reporte-rutinas-automáticas`, que ya implementa un reporte específico.
3. **Frontend de reportes (RF-30, RF-31, RF-32).** Integrar gráficos, exportación a PDF y ordenamiento de columnas en las tablas de resultados.

### Prioridad media

4. **Solicitud explícita de nueva rutina por parte del jefe de sala (RF-13).** Si se quiere modelar como entidad propia, añadir la tabla/caso de uso; mientras tanto, el rechazo con observaciones cubre el flujo.
5. **Consistencia temporal de sesiones (R12).** Validar que la fecha de la sesión no sea anterior a la fecha de asignación de la rutina.
6. **Panel del cliente (RF-16, RF-18, RF-19).** El backend ya expone rutinas, sesiones, reportes de progreso y solicitudes de ajuste; falta la interfaz para consultarlas y registrar sesiones.

### Prioridad baja

7. **Completar `nivel_intensidad` en la estructura de MongoDB.** El PDF describe ese campo por ejercicio; el esquema actual de `rutina_estructura` guarda `id_ejercicio`, `orden`, `series`, `repeticiones` y `tiempo`, pero no la intensidad por ejercicio.
8. **Ampliar pruebas del frontend** y añadir pruebas de integración para aceptación de solicitudes, asignación de rutinas y reportes.

## 7. Observaciones y decisiones a confirmar

- **Aceptación de solicitudes de inscripción:** el comportamiento actual y documentado es que `POST /api/programs/:id/clients` permite inscribir aunque no exista una solicitud pendiente; si existe, la consume y su tipo decide el estado. Las guías de solicitudes de inscripción y del backend ya reflejan esta regla. Si el negocio decide volver a exigir la solicitud, hay que cambiar el código y estas guías.
- **Estado `Completado`:** solo el `ADMIN` puede fijarlo, tanto por `PATCH` directo como al aceptar una solicitud con `state` explícito. Un `CLIENT` recibe `422` y un `TRAINER`/`HEAD_TRAINER` recibe `403`.
- **Rama de reporte automático:** el trabajo de RF-22 existe en `feat/reporte-rutinas-automáticas`; conviene integrarlo antes de declarar el requisito como terminado.
- **Cobertura de grupos musculares:** el generador prioriza, pero no garantiza, que todos los grupos del programa aparezcan en la rutina. Si el requisito se interpreta como obligatorio, hay que reforzar el algoritmo o validar el resultado antes de persistir.
- **Frontend:** el backend está adelantado respecto a la interfaz. Varias funcionalidades ya tienen API pero aún no tienen pantalla, especialmente reportes, panel del cliente y exportación.

## 8. Verificación

Comandos usados o disponibles para comprobar el estado:

```bash
cd backend
npm run typecheck
npm run build
npm run test:enrollment-request   # 25 pruebas, todas correctas en la revisión
npm run test:backend              # suite completa del backend
```

```bash
cd frontend
npm run build
npm run test
```

En la revisión que originó este documento:

- `npm run typecheck` del backend terminó sin errores.
- `npm run build` del frontend terminó correctamente.
- `npm run test:enrollment-request` ejecutó **25 pruebas**, todas correctas.

## 9. Relación con la documentación existente

- [`Documentación Backend.md`](./Documentación%20Backend.md): arquitectura, endpoints, convenciones y comandos.
- [`Documentación Base de Datos.md`](./Documentación%20Base%20de%20Datos.md): modelo relacional, MongoDB y consistencia.
- [`Documentación Frontend.md`](./Documentación%20Frontend.md): stack, capas, patrones y rutas.
- [`Documentación Solicitudes de Inscripción.md`](./Documentación%20Solicitudes%20de%20Inscripción.md): flujo de inscripción, reincorporación y baja.
- [`Documentación Solicitudes de Rutinas.md`](./Documentación%20Solicitudes%20de%20Rutinas.md): flujo de solicitudes de asignación de rutinas.
