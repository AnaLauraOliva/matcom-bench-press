# Documentación Frontend

Interfaz de usuario del proyecto **matcom-bench-press**, construida con React 19, TypeScript, Vite 8 y Tailwind CSS 4. Permite a clientes, entrenadores, jefes de sala y administradores interactuar con el sistema de gestión de planes de entrenamiento del gimnasio.

## Stack tecnológico

| Capa | Tecnología | Para qué se usa |
| --- | --- | --- |
| Lenguaje | TypeScript | Tipado estático y detección temprana de errores. |
| Framework de UI | React 19 | Construcción de componentes y manejo del estado de la interfaz. |
| Herramienta de build | Vite 8 | Servidor de desarrollo rápido y empaquetado para producción. |
| Estilos | Tailwind CSS 4 | Estilos utilitarios con la paleta del proyecto (`#004C4C`, `#00A699`, `#B2D8D8`, `#F5F5F5`, `#FFFFFF`). |
| Cliente HTTP | Axios | Peticiones a la API del backend y descarga binaria de reportes PDF (`blob`). |
| Iconos | Lucide React | Iconografía de la interfaz. |
| Ruteo | React Router 8 | Navegación entre vistas y protección de rutas por rol. |
| Pruebas | Vitest y Testing Library | Pruebas unitarias y de componentes en entorno `jsdom`. |
| Almacenamiento local | localStorage | Persistencia de la sesión de autenticación entre recargas. |
| Variables de entorno | Vite (`VITE_*`) | URL de la API y activación/desactivación de mocks. |

## Arquitectura

El frontend sigue una arquitectura por capas inspirada en Clean Architecture, combinada con **MVVM** en los paneles principales y adaptada al ecosistema React:

1. **Domain** (`src/domain/entities`): tipos, entidades y utilidades puras del negocio (`Exercise`, `Location`, `RoutineSummary`, `RoutineStructure`, `TrainingProgramSummary`, `ClientTraining`, `AdminReports`, etc.), independientes de cualquier tecnología externa.
2. **Application** (`src/application`): DTOs (`dtos/`), eventos de aplicación (`events/`), puertos (`ports/`) y casos de uso agrupados por dominio (`use-cases/`). Orquesta las operaciones sin depender de cómo se obtienen o guardan los datos.
3. **Infrastructure** (`src/infrastructure`): implementaciones concretas de los puertos (repositorios `Http*` y `Mock*` agrupados por dominio, `LocalStorageSessionRepository`, cliente de axios, descargador de PDFs, mappers y factories).
4. **Presentation** (`src/presentation`): componentes, páginas, hooks (ViewModels como `useClientDashboard` y `useTrainerDashboard`), contextos, rutas, estilos y utilidades de formato.
5. **Shared** (`src/shared`): utilidades transversales como el parseo de mensajes de error HTTP (`shared/http/apiErrorMessage.ts`).

Las dependencias fluyen de Presentation hacia Domain: la presentación depende de la aplicación, la aplicación de los puertos, y la infraestructura implementa esos puertos.

## Estructura de carpetas y propósito

```
frontend/src/
├── application/
│   ├── dtos/              Objetos de transferencia de datos (DTOs) entre capas (ej. auth.ts).
│   ├── events/            Eventos desacoplados de sesión (UNAUTHORIZED_EVENT en authEvents.ts).
│   ├── ports/             Interfaces (17 puertos) que definen los contratos de acceso a datos.
│   └── use-cases/         Casos de uso agrupados por dominio (adjustments, admin, auth,
│                          clients, exercises, location, programs, reports, routines, trainer).
├── domain/
│   └── entities/          Tipos, entidades y reglas puras del negocio.
├── infrastructure/
│   ├── http/              Cliente Axios (`apiClient.ts`) y descarga de PDF (`downloadReportPdf.ts`).
│   └── repositories/      Subcarpetas por módulo (`adjustments/`, `admin/`, `assignments/`,
│                          `auth/`, `clients/`, `exercises/`, `locations/`, `programs/`,
│                          `reports/`, `routines/`, `trainer/`, `validations/`):
│       │   Http*.ts       Adaptadores que llaman a la API del backend.
│       │   Mock*.ts       Implementaciones en memoria para trabajar sin backend.
│       │   *Factory.ts    Factorías que eligen entre HTTP y Mock según `VITE_USE_MOCK`.
│       └── shared/
│           └── httpMappers.ts  Transformación de datos de la API a entidades del dominio.
├── presentation/
│   ├── assets/            Recursos estáticos.
│   ├── components/        Componentes organizados por contexto (`admin/`, `auth/`, `client/`,
│   │                      `common/`, `development/`, `layout/`, `reports/`, `routing/`, `trainer/`).
│   ├── contexts/          Contexto de sesión (`AuthSessionContext.tsx` y `useAuthSession.ts`).
│   ├── hooks/             Hooks y ViewModels (`useAuth`, `useClientDashboard`, `useClientProfile`,
│   │                      `useRoutineStructure`, `useTrainerDashboard`, `useTrainerProfile`).
│   ├── pages/             Vistas completas (`LandingPage`, `AdminPage`, `TrainerPage`, `ClientPage`).
│   ├── routes/            Definición de rutas públicas y protegidas por rol (`AppRouter`, `paths`, `rolePaths`).
│   ├── styles/            Hojas de estilo CSS globales y por sección.
│   ├── types/             Tipos compartidos de presentación.
│   └── utils/             Utilidades de UI (descarga, formato de fechas, parámetros, ordenación).
├── shared/
│   └── http/              Normalización de mensajes de error de la API (`apiErrorMessage.ts`).
├── test/                  Configuración global de Vitest (`setup.ts`).
├── App.tsx                Componente raíz: enrutador, proveedor de sesión y autenticación.
├── index.css              Estilos globales y configuración de Tailwind CSS.
└── main.tsx               Punto de entrada de la aplicación.
```

## Patrones de diseño utilizados

El frontend aplica patrones de diseño orientados a objetos clasificados según el catálogo de la Gang of Four (GOF). Cada uno va acompañado del archivo o archivos donde se implementa.

### Patrones de creación

| Patrón | Archivo(s) | Aplicación |
|--------|------------|------------|
| **Factory Method / Simple Factory** | `infrastructure/repositories/exercises/exerciseRepositoryFactory.ts`<br>`infrastructure/repositories/routines/generateRoutineFactory.ts`<br>(y demás `*Factory.ts` por módulo) | Devuelven una implementación u otra (`Http*` o `Mock*`) según `VITE_USE_MOCK === 'true'`, ocultando qué clase concreta se instancia. |
| **Dependency Injection por constructor** | `application/use-cases/auth/Login.ts`<br>`application/use-cases/auth/RegisterClient.ts`<br>`application/use-cases/location/GetLocations.ts`<br>`application/use-cases/exercises/GetExercises.ts`<br>`application/use-cases/routines/GenerateRoutine.ts`<br>`App.tsx` | Cada caso de uso recibe su repositorio o puerto por el constructor en lugar de crearlo internamente. `App.tsx` y los hooks/secciones inyectan las dependencias concretas. |
| **Singleton (implícito)** | `infrastructure/http/apiClient.ts` | Se crea una única instancia de axios con `axios.create()` y se exporta por defecto para reutilizarla en toda la aplicación. |

### Patrones estructurales

| Patrón | Archivo(s) | Aplicación |
|--------|------------|------------|
| **Adapter** | `infrastructure/repositories/shared/httpMappers.ts`<br>`infrastructure/repositories/exercises/HttpExerciseRepository.ts`<br>`infrastructure/repositories/auth/HttpAuthRepository.ts`<br>`infrastructure/repositories/exercises/MockExerciseRepository.ts`<br>`infrastructure/repositories/routines/MockGenerateRoutine.ts` | `httpMappers.ts` traduce la forma del API (`ApiExercise`, `ApiMuscleGroup`, `ApiRoutineDetail`, etc.) a las entidades del dominio. Los repositorios HTTP y Mock adaptan los puertos de `application/ports/` a HTTP o memoria. |
| **Repository** | `application/ports/*.ts` + `infrastructure/repositories/*/*.ts` | Las interfaces en `ports/` definen contratos de acceso a datos (`getAll`, `login`, `generate`, etc.). Las implementaciones en `repositories/` cumplen esos contratos sin que la aplicación conozca el origen real de los datos. |
| **Data Mapper** | `infrastructure/repositories/shared/httpMappers.ts`<br>`infrastructure/repositories/clients/clientMappers.ts`<br>`infrastructure/repositories/reports/*Mapper.ts` | Transformaciones explícitas entre registros del API y entidades del dominio (`mapExercise`, `mapMuscleGroup`, `mapRoutine`, `typeToApi`, `intensityToApi`, etc.). |
| **Facade** | `infrastructure/http/apiClient.ts`<br>`infrastructure/http/downloadReportPdf.ts` | Centralizan la configuración de axios (`baseURL`, headers, interceptores) y la descarga binaria de reportes PDF (`?format=pdf`). |
| **Proxy (remoto)** | `infrastructure/repositories/*/Http*.ts` | Los repositorios HTTP actúan como proxies: la aplicación llama a un método local y el repositorio ejecuta una petición HTTP en segundo plano. |

### Patrones de comportamiento

| Patrón | Archivo(s) | Aplicación |
|--------|------------|------------|
| **Strategy** | `infrastructure/repositories/*/*Factory.ts`<br>`presentation/components/client/routineBlockStrategies.tsx`<br>`application/use-cases/**/*.ts` | Las factories eligen entre `Http*` y `Mock*`; `ROUTINE_BLOCK_STRATEGIES` encapsula el renderizado y formato de cada tipo de bloque de MongoDB (`Calentamiento`, `Circuito`, `Serie`, `Descanso`). |
| **Command** (implícito) | `application/use-cases/auth/Login.ts`<br>`application/use-cases/auth/RegisterClient.ts`<br>`application/use-cases/location/GetLocations.ts`<br>`application/use-cases/routines/GenerateRoutine.ts` | Cada caso de uso encapsula una acción en un objeto con un método `execute()`. Los hooks y vistas invocan `execute()` sin acoplarse a la implementación. |
| **Observer / Pub-Sub (Context + Eventos)** | `presentation/contexts/AuthSessionContext.tsx`<br>`presentation/contexts/useAuthSession.ts`<br>`application/events/authEvents.ts` | El contexto expone el estado de sesión a los consumidores suscritos; ante un `401`, `apiClient.ts` emite `UNAUTHORIZED_EVENT` para invalidar la sesión globalmente. |
| **Interceptor / Middleware** | `infrastructure/http/apiClient.ts` | Intercepta las peticiones salientes para inyectar el JWT desde `LocalStorageSessionRepository` (salvo registro público sin `X-Use-Auth`) y las respuestas `401` fuera de `/auth/*`. |
| **MVVM (ViewModel)** | `presentation/hooks/useClientDashboard.ts`<br>`presentation/hooks/useTrainerDashboard.ts` | Centralizan el estado reactivo de la vista y orquestan los casos de uso para mantener los componentes desacoplados de la lógica de aplicación. |


## Instalación

Desde la carpeta `frontend`:

```bash
npm install
```

Esto instala todas las dependencias listadas en `package.json`.

## Variables de entorno

Crea un archivo `.env` (o `.env.local`) en la carpeta `frontend` a partir de `frontend/.env.example`:

| Variable | Valor por defecto | Descripción |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:3000/api` | URL base de la API del backend. |
| `VITE_USE_MOCK` | `false` | `true` para usar repositorios en memoria; `false` (o cualquier otro valor) para usar los endpoints HTTP del backend. |

En Windows (PowerShell):

```powershell
Copy-Item .env.example .env
```

En Linux/macOS:

```bash
cp .env.example .env
```

Edita el archivo y ajusta los valores según tu entorno.

## Cómo levantar el frontend

Desde la carpeta `frontend`:

```bash
npm run dev
```

Vite mostrará la dirección local (por defecto `http://localhost:5173`).

Si usas los comandos globales del proyecto (`make start` en Linux o `.\dev.ps1 start` en Windows), el frontend se levanta automáticamente en una terminal separada junto con el backend y la base de datos.

## Cómo activar y desactivar los mocks

El frontend puede funcionar sin backend usando repositorios en memoria (mocks). El comportamiento se controla con `VITE_USE_MOCK` en el archivo `.env` de la carpeta `frontend`.

### Activar mocks (recomendado para probar sin backend)

```env
VITE_USE_MOCK=true
```

Con este valor, todas las factorías devuelven las implementaciones en memoria de cada módulo (`MockAuthRepository`, `MockLocationRepository`, `MockExerciseRepository`, `MockGenerateRoutine`, `MockProgramRepository`, `MockRoutineRepository`, `MockRoutineValidationRepository`, `MockRoutineAssignmentRepository`, `MockAdjustmentRequestRepository`, `MockClientRepository`, `MockTrainerProfileRepository`, `MockAdminUserRepository`, `MockAdminReportRepository`, `MockGeneratedRoutinesReportRepository`, `MockPopularExercisesReportRepository` y `MockValidatedRoutinesReportRepository`).

### Desactivar mocks (usar backend real)

```env
VITE_USE_MOCK=false
```

Con este valor, las factorías devuelven las implementaciones HTTP que llaman a los endpoints del backend (`/auth/login`, `/auth/register`, `/exercises`, etc.). Requiere que el backend esté levantado y accesible en `VITE_API_URL`.

> **Nota:** tras cambiar `VITE_USE_MOCK`, reinicia el servidor de desarrollo (`npm run dev`) para que Vite tome el nuevo valor de la variable de entorno.

## Rutas principales

| Ruta | Rol | Descripción |
| --- | --- | --- |
| `/` | Público | Landing page y formulario de autenticación (login / registro). |
| `/admin` | ADMIN | Panel de administración (usuarios, sedes, programas y solicitudes de inscripción, rutinas duplicadas y los 9 reportes globales con exportación a PDF). |
| `/trainer` | TRAINER, HEAD_TRAINER | Panel del entrenador (perfil, resumen, clientes y asignaciones, programas, rutinas y editor, correcciones/ajustes, generación de rutinas, banco de ejercicios, reportes —con `Comparación de rutinas` y `Análisis de rendimiento` aún como placeholders en `ReportsSection.tsx`— y validación de rutinas para `HEAD_TRAINER`). |
| `/client` | CLIENT | Panel del cliente (resumen, programas e inscripciones, rutinas asignadas y solicitudes, banco de ejercicios, sesiones, reportes de progreso/abandono con exportación a PDF y perfil; cuando `VITE_USE_MOCK=true`, muestra el aviso `BackendIntegrationNotice`). |

Las rutas protegidas redirigen al login si el usuario no tiene sesión válida o no tiene el rol requerido.

## Comandos útiles

Desde la carpeta `frontend`:

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo de Vite. |
| `npm run build` | Compila la aplicación para producción (`tsc` + `vite build`). |
| `npm run lint` | Ejecuta ESLint para revisar el código. |
| `npm run test` | Ejecuta las pruebas unitarias y de componentes con Vitest (`vitest run`). |
| `npm run test:watch` | Ejecuta Vitest en modo interactivo (`vitest`). |
| `npm run preview` | Previsualiza la build de producción localmente. |

## Relación con el resto del proyecto

Este frontend consume la API del backend (ver [`Documentación Backend.md`](./Documentación%20Backend.md)) y depende indirectamente de la base de datos PostgreSQL y MongoDB descritas en [`Documentación Base de Datos.md`](./Documentación%20Base%20de%20Datos.md). Para levantar todo el proyecto de una sola vez, usa los comandos descritos en el `README.md` de la raíz (`make start` en Linux o `.\dev.ps1 start` en Windows).
