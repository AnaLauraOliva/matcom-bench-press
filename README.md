# matcom-bench-press

Proyecto de las asignaturas Bases de Datos II e Ingeniería de Software, curso 2026-2027.

## Descripción del proyecto

Aplicación web para gestionar la generación automática de planes de entrenamiento en un gimnasio. El sistema cubre la gestión de ejercicios, programas de entrenamiento, entrenadores, jefes de sala, clientes y sus inscripciones; la generación, revisión y aprobación de rutinas; la asignación de rutinas y el registro de sesiones; el seguimiento del progreso y las solicitudes de ajuste; y la producción de reportes sobre rutinas, ejercicios, rendimiento, finalización y abandono, con ordenación y exportación a PDF.

## Stack tecnológico

| Capa | Tecnología | Para qué se usa |
| --- | --- | --- |
| Frontend | React 19 y TypeScript | Interfaz de usuario y tipado de los datos. |
| Frontend | Vite 8 | Servidor de desarrollo y empaquetado de la aplicación. |
| Frontend | Tailwind CSS 4 | Estilos |
| Backend | Node.js 24.21.0, Express 5 y TypeScript | API REST, validación de entradas y reglas de negocio. |
| ORM | Prisma 7 | Operaciones CRUD, migraciones y datos de ejemplo sobre PostgreSQL. |
| Base de datos relacional | PostgreSQL 17 | Persistencia de la información del negocio (usuarios, roles, ejercicios, rutinas, programas, asignaciones, sesiones). |
| Base de datos documental | MongoDB 8.0 | Estructuras variables de las rutinas (bloques, ejercicios, circuitos anidados, repeticiones y descansos). |
| Documentación de API | Swagger UI / OpenAPI 3.1 | Especificación interactiva de los endpoints en `/api-docs` y `/openapi.json`. |
| Entorno local | Docker Compose | Levanta y detiene los contenedores de PostgreSQL y MongoDB. |
| Diseño | Clean Architecture y patrones Adapter, Template Method, Decorator, Strategy y Data Mapper | Separación de responsabilidades; detalles en [`Docs/Documentación/Documentación Backend.md`](./Docs/Documentación/Documentación%20Backend.md). |
| Planificación | Trello | Seguimiento de las tareas del equipo. |

## Requisitos previos

- Node.js 24.21.0 y npm. Si usas nvm, ejecuta `nvm use` en la raíz (lee `.nvmrc`).
- Docker con Docker Compose v2. Los comandos usan `docker compose up -d --wait`, que espera a que PostgreSQL esté listo.
- Git y acceso al repositorio.

## Variables de entorno

Antes de usar los comandos, crea los archivos `.env` a partir de los ejemplos y rellénalos:

| Archivo | Crearlo con | Configura |
| --- | --- | --- |
| `.env` (raíz) | `cp .env.example .env` | Usuario, contraseña, base de datos y puerto de PostgreSQL para Docker Compose. |
| `backend/.env` | `cp backend/.env.example backend/.env` | `DATABASE_URL`, puerto del API, origen del CORS, JWT, bcrypt, `MONGODB_URI`, caché de estructuras y reconciliación PostgreSQL/MongoDB. |
| `frontend/.env` | `cp frontend/.env.example frontend/.env` | URL de la API y si se usan repositorios mock. |

En Windows, sustituye `cp` por `Copy-Item`, por ejemplo: `Copy-Item .env.example .env`.

El valor de `JWT_SECRET` debe tener al menos 32 caracteres. En el frontend también se admite `.env.local` en lugar de `.env`.

## Comandos

Ejecuta siempre desde la raíz del repositorio. `start` deja backend y frontend corriendo en terminales separadas. `stop` detiene esos procesos y baja los contenedores, pero **conserva la estructura y los datos** de PostgreSQL y MongoDB. No es lo mismo que `reset`; la diferencia se explica en [¿Qué pasa con la base de datos?](#qué-pasa-con-la-base-de-datos).

| Linux (`Makefile`) | Windows (`dev.ps1`) | Qué hace | Equivale a |
| --- | --- | --- | --- |
| `make help` | `.\dev.ps1 help` | Muestra la lista de comandos. | Leer esta sección. |
| `make install` | `.\dev.ps1 install` | Instala las dependencias de backend y frontend (`postinstall` genera el cliente de Prisma). | `cd backend && npm install` y `cd frontend && npm install`. |
| `make start` | `.\dev.ps1 start` | Levanta PostgreSQL, MongoDB, backend y frontend. | `docker compose up -d --wait` y `npm run dev` en backend y frontend en dos terminales. |
| `make stop` | `.\dev.ps1 stop` | Apaga backend, frontend, PostgreSQL y MongoDB. | Cerrar las dos terminales y ejecutar `docker compose down`. |
| `make db-migrate` | `.\dev.ps1 db-migrate` | Aplica las migraciones pendientes de Prisma. | `cd backend && npm run prisma:migrate` (`prisma migrate dev`). |
| `make db-seed` | `.\dev.ps1 db-seed` | Carga los datos de ejemplo de `backend/prisma/seed.ts`. | `cd backend && npm run prisma:seed`. |
| `make mongo-seed` | `.\dev.ps1 mongo-seed` | Carga las estructuras de rutina en MongoDB desde `backend/scripts/seed-data/routine-structures.ts`. | `cd backend && npm run mongo:seed`. |
| `make mongo-check` | `.\dev.ps1 mongo-check` | Informa rutinas sin estructura y estructuras huérfanas, sin borrar nada. | `cd backend && npm run mongo:consistency`. |
| `make mongo-fix` | `.\dev.ps1 mongo-fix` | Elimina de MongoDB las estructuras que ya no tienen rutina en PostgreSQL. | `cd backend && npm run mongo:consistency:fix`. |
| `make db-backup` | `cd backend; npm run db:backup` | Crea un respaldo completo diario (`pg_dump` + `mongodump`) en `backups/daily`. | `pg_dump` y `mongodump` a través de Docker Compose. |
| `make db-backup-weekly` | `cd backend; npm run db:backup:weekly` | Crea un respaldo completo semanal en `backups/weekly`. | `pg_dump` y `mongodump` a través de Docker Compose. |
| `make db-restore ARGS="--from <ruta> --yes"` | `cd backend; npm run db:restore -- --from <ruta> --yes` | Restaura PostgreSQL y MongoDB desde un respaldo. Sin `--from` usa el más reciente. | `pg_restore` y `mongorestore` a través de Docker Compose. |
| `make perf` | `cd backend; npm run test:performance` | Ejecuta la prueba de rendimiento k6 con umbral `p95 < 200 ms` (requiere k6 instalado). | `k6 run performance/k6-load.js`. |
| `make db-studio` | `.\dev.ps1 db-studio` | Abre Prisma Studio para explorar PostgreSQL. | `cd backend && npm run prisma:studio`. |
| `make check` | `.\dev.ps1 check` | Verifica tipos, lint y compilación de ambos proyectos (no ejecuta pruebas). | `typecheck` + `build` en backend, y `lint` + `build` en frontend. |
| `make reset` | `.\dev.ps1 reset` | **Destructivo.** Borra la BD completa (PostgreSQL y MongoDB), reconstruye migraciones y recarga seeds. | `stop`, `docker compose down -v`, `start`, `db-migrate`, `db-seed` y `mongo-seed`. |

En Windows, si PowerShell bloquea `.\dev.ps1`, permite su ejecución con `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

### Pruebas

`make check` (`.\dev.ps1 check`) valida tipos, lint y build, pero no corre las suites de prueba:

- **Frontend** (Vitest + `jsdom`, sin dependencias externas): `cd frontend && npm run test`
- **Backend** (unitarias + integración): `cd backend && npm run test:backend` (las pruebas unitarias corren de forma aislada con scripts como `npm run test:pdf-export:unit` o `npm run test:enrollment-request`; las de integración requieren PostgreSQL y MongoDB levantados y sembrados, y las suites HTTP contra `http://localhost:3000` requieren el backend en marcha).

### ¿Qué pasa con la base de datos?

Docker Compose levanta dos servicios de base de datos: **PostgreSQL** (volumen `postgres_data`) y **MongoDB** (volumen `mongo-data`). Cada volumen contiene todo su cluster respectivo. Por eso conviene distinguir estos dos comandos:

| Comando | Volúmenes | Estructura en las BD | Datos |
| --- | --- | --- | --- |
| `stop` (`docker compose down`) | Se conservan | Intactas | Intactos |
| `reset` (`docker compose down -v`) | Se eliminan | Se borran y se recrean | Se borran y se recargan |

`reset` reconstruye las bases de datos a partir de lo que está versionado en el repositorio:

1. Elimina los volúmenes y levanta PostgreSQL y MongoDB vacíos con los usuarios y bases de datos configurados en `.env`.
2. `db-migrate` vuelve a crear todas las tablas de PostgreSQL aplicando los archivos de `backend/prisma/migrations/`. `backend/prisma/schema.prisma` es la fuente de verdad de ese diseño relacional.
3. `db-seed` rellena las tablas de PostgreSQL con los datos de ejemplo de `backend/prisma/seed.ts`: sedes, usuarios (administradores, entrenadores y clientes), jefes de sala, tipos de ejercicio, grupos musculares, ejercicios, programas, rutinas (e historial de modificación), validaciones (y su historial), asignaciones, sesiones, solicitudes de inscripción, solicitudes de asignación y solicitudes de ajuste.
4. `mongo-seed` carga las estructuras de las 9 rutinas de ejemplo en MongoDB desde `backend/scripts/seed-data/routine-structures.ts`.

Al terminar, al abrir las BD verás tablas y documentos de demostración. En cambio, **se pierde todo lo que no esté en las migraciones ni en los seeds**: usuarios o rutinas creados al probar, sesiones registradas, estructuras de rutina creadas manualmente en MongoDB y cualquier cambio hecho directamente en las bases de datos. Usa `reset` solo cuando quieras partir de cero; en el día a día usa `stop`.

Si `db-seed` o `mongo-seed` fallan a mitad de proceso, puede quedar una BD con tablas o colecciones vacías o parcialmente llenas, porque los seeds insertan registro por registro. Revisa la salida del comando antes de darlo por bueno.

### Consistencia entre PostgreSQL y MongoDB

PostgreSQL (`Rutina`) es la fuente de verdad y MongoDB (`rutina_estructura`) almacena la estructura variable de bloques. El backend protege la sincronía mediante compensaciones al crear o actualizar, una reconciliación periódica automática (`ROUTINE_CONSISTENCY_INTERVAL_SECONDS`) y las utilidades `mongo-check` / `mongo-fix`. El detalle de este mecanismo está en [`Docs/Documentación/Documentación Base de Datos.md`](./Docs/Documentación/Documentación%20Base%20de%20Datos.md#consistencia-con-postgresql).

### Respaldos de datos

Los respaldos se hacen con los contenedores de Docker en marcha y guardan datos de **PostgreSQL** (`pg_dump` en formato custom) y **MongoDB** (`mongodump` comprimido) en la carpeta `backups/`, que está ignorada por Git.

| Tipo | Comando | Frecuencia recomendada | Retención | Ubicación local |
| --- | --- | --- | --- | --- |
| Completo diario | `make db-backup` | Diaria (02:00) | 30 días | `backups/daily/<fecha>/` |
| Completo semanal | `make db-backup-weekly` | Semanal | 12 semanas | `backups/weekly/<fecha>/` |

Cada respaldo contiene `postgres.dump`, `mongo.archive.gz` y `metadata.json` con la fecha, las bases de datos y los tamaños. Para programarlo en Linux, añade una entrada de `cron` que ejecute el comando diario y otra semanal desde la raíz del repositorio; por ejemplo:

```cron
0 2 * * * cd /ruta/al/repositorio && make db-backup >> logs/backup.log 2>&1
0 3 * * 0 cd /ruta/al/repositorio && make db-backup-weekly >> logs/backup.log 2>&1
```

La copia externa y el respaldo incremental (WAL de PostgreSQL y oplog de MongoDB) no se activan automáticamente en este entorno local: el incremental exige configurar `archive_mode` con `pg_basebackup` en PostgreSQL y un replica set en MongoDB. El respaldo completo sí puede copiarse fuera del equipo con cualquier herramienta de sincronización.

Para restaurar, detén primero el backend y ejecuta:

```bash
make db-restore ARGS="--from backups/daily/<carpeta> --yes"
# o el respaldo disponible más reciente:
make db-restore ARGS="--yes"
```

La restauración es destructiva: reemplaza los objetos y colecciones actuales con `--clean`/`--drop`. En Windows, los mismos scripts se ejecutan sin `make`:

```powershell
cd backend
npm run db:backup
npm run db:backup:weekly
npm run db:restore -- --from ..\backups\daily\<carpeta> --yes
```

### Pruebas de rendimiento

`backend/performance/k6-load.js` contiene la prueba de carga con **k6** sobre los endpoints principales (`/api/routines`, `/api/programs`, `/api/exercises`, `/api/report/progress` y `/api/validators/:id/routines`). Inicia sesión con el usuario `ADMIN` del seed y exige:

- `p95` de latencia menor que `200 ms`.
- Menos del `1 %` de peticiones fallidas.
- Más del `99 %` de comprobaciones correctas.

Ejecuta `make perf` con el backend levantado. Si `k6` no está instalado en el host, el comando usa la imagen `grafana/k6` mediante Docker (en Linux). También puedes ejecutarlo directamente con `k6 run backend/performance/k6-load.js` o elegir la cantidad máxima de usuarios virtuales con `make perf VUS=50` (por defecto 10). Las credenciales se pueden cambiar con `PERF_EMAIL` y `PERF_PASSWORD`.

### Flujo habitual

#### Primera vez que usas el proyecto

Ejecuta estos pasos en orden desde la raíz del repositorio:

1. **Crea los archivos de entorno** a partir de los ejemplos y edítalos con los valores de tu máquina:

   ```bash
   cp .env.example .env
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   # Edita los tres archivos .env con los valores del entorno
   ```

   En Windows usa `Copy-Item` en lugar de `cp`.

2. **Instala las dependencias** de backend y frontend:

   ```bash
   make install      # Windows: .\dev.ps1 install
   ```

3. **Levanta los servicios** (PostgreSQL, MongoDB, backend y frontend):

   ```bash
   make start        # Windows: .\dev.ps1 start
   ```

   Esto abre dos terminales (una para el backend y otra para el frontend) y deja los contenedores de base de datos corriendo en segundo plano.

4. **Aplica las migraciones** para crear las tablas de PostgreSQL:

   ```bash
   make db-migrate   # Windows: .\dev.ps1 db-migrate
   ```

5. **Carga los datos de ejemplo** (opcional pero recomendado la primera vez):

   ```bash
   make db-seed      # Windows: .\dev.ps1 db-seed
   make mongo-seed   # Windows: .\dev.ps1 mongo-seed
   ```

   `db-seed` rellena las tablas de PostgreSQL con sedes, usuarios, ejercicios, rutinas, etc. `mongo-seed` carga las estructuras de rutina en MongoDB. Si no los ejecutas, las bases de datos quedarán vacías.

#### Después de la primera vez (día a día)

Ya no necesitas instalar dependencias ni aplicar migraciones salvo que el esquema haya cambiado. Solo usa:

```bash
make start      # Windows: .\dev.ps1 start   # al empezar a trabajar
make stop       # Windows: .\dev.ps1 stop    # al terminar
```

- `start` levanta de nuevo PostgreSQL, MongoDB, backend y frontend. Los datos que ya hayas creado se conservan (los volúmenes de Docker no se borran).
- `stop` detiene todo pero **conserva los datos** de ambas bases de datos.

Si necesitas partir de cero (borrar todo y volver a cargar los datos de ejemplo desde cero), usa `make reset` (o `.\dev.ps1 reset`), pero ten en cuenta que es **destructivo**: elimina todos los datos creados y los vuelve a cargar desde los seeds.

Servicios tras `start`:

| Servicio | URL |
| --- | --- |
| Frontend | http://localhost:5173 |
| API backend | http://localhost:3000 |
| Documentación API (Swagger UI) | http://localhost:3000/api-docs |
| OpenAPI JSON | http://localhost:3000/openapi.json |
| PostgreSQL | `localhost:5432` (o el puerto configurado en `.env`) |
| MongoDB | `localhost:27017` (o el puerto configurado en `MONGO_PORT`) |

### Credenciales de ejemplo (seed)

Tras ejecutar `make db-seed` (`.\dev.ps1 db-seed`), quedan creados usuarios activos para probar cada rol (definidos en `backend/prisma/seed.ts`):

| Rol | Correo | Contraseña |
| --- | --- | --- |
| `ADMIN` | `diana.admin@gym.test` | `Dimoon2!` |
| `ADMIN` | `ana.admin@gym.test` | `Black_witch06` |
| `HEAD_TRAINER` | `satoru.trainer@gym.test` | `WeWillRockYou2026!` |
| `TRAINER` | `ironman.trainer@gym.test` | `WeWillRockYou2026!` |
| `CLIENT` | `light.client@gym.test` | `WeWillRockYou2026!` |

El resto de entrenadores y clientes sembrados usan también `WeWillRockYou2026!`.

### Visualizar las bases de datos

- **PostgreSQL**: ejecuta `make db-studio` (`.\dev.ps1 db-studio`) para abrir Prisma Studio.
- **MongoDB**: conéctate con `mongosh` dentro del contenedor `matcom_bench_press_mongo` usando las credenciales `POSTGRES_USER` y `POSTGRES_PASSWORD` de `.env`; los comandos completos están en [`Docs/Documentación/Documentación Base de Datos.md`](./Docs/Documentación/Documentación%20Base%20de%20Datos.md#visualizar-mongodb).


## Documentación detallada

- [`Docs/Documentación/Documentación Backend.md`](./Docs/Documentación/Documentación%20Backend.md): arquitectura del backend, capas, patrones de diseño, variables de entorno, matriz de roles, flujos de negocio (rutinas, solicitudes, sesiones, reportes) y comandos útiles.
- [`Docs/Documentación/Documentación Frontend.md`](./Docs/Documentación/Documentación%20Frontend.md): instalación, stack, arquitectura, estructura de carpetas, patrones de diseño y cómo activar/desactivar los mocks.
- [`Docs/Documentación/Documentación Base de Datos.md`](./Docs/Documentación/Documentación%20Base%20de%20Datos.md): esquema de PostgreSQL, colección documental de MongoDB, entidades, relaciones, migraciones y datos de ejemplo.
- `Docs/`: informes de diseño de la base de datos e ingeniería de software (documentos académicos).