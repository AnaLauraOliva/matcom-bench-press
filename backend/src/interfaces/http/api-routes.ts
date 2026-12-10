import type { ZodType } from "zod";
import type { IHttpController } from "./http-types.js";
import { loginSchema, registerSchema } from "../validators/auth-schemas.js";
import { EXERCISE_INTENSITIES, EXERCISE_TYPES } from "../../domain/entities/exercise.js";
import { createExerciseBodySchema, updateExerciseBodySchema } from "../validators/exercise-schemas.js";
import {
    rejectRoutineBodySchema,
    routineBlocksQuerySchema,
    routineListQuerySchema,
} from "../validators/routine-schemas.js";
import {
    createProgramBodySchema,
    enrollClientBodySchema,
    listProgramsQuerySchema,
    programRoutinesQuerySchema,
    trainerPermissionsBodySchema,
    updateProgramBodySchema,
} from "../validators/program-schemas.js";
import { updateUserBodySchema } from "../validators/user-schemas.js";
import {
    createLocationBodySchema,
    listLocationQuerySchema,
    updateLocationBodySchema,
} from "../validators/location-schemas.js";

export type ControllerName =
    | "login"
    | "registerUser"
    | "listLocations"
    | "listLocationsWithAccess"
    | "createLocation"
    | "updateLocation"
    | "deleteLocation"
    | "getUser"
    | "updateUser"
    | "deleteUser"
    | "deactivateUser"
    | "createExercise"
    | "updateExercise"
    | "deleteExercise"
    | "listExercises"
    | "listMuscleGroups"
    | "listRoutines"
    | "getRoutine"
    | "getRoutineParameters"
    | "listPrograms"
    | "listProgramRoutines"
    | "listValidationRoutines"
    | "acceptRoutine"
    | "rejectRoutine"
    | "getProgram"
    | "createProgram"
    | "updateProgram"
    | "setTrainerPermissions"
    | "enrollClient";

export type ApiControllers = Readonly<Record<ControllerName, IHttpController>>;
export type ApiMethod = "get" | "post" | "patch" | "delete";

export interface ApiErrorDoc {
    readonly status: number;
    readonly code: string;
    readonly message: string;
    readonly description: string;
}

export interface ApiRouteDoc {
    readonly method: ApiMethod;
    /** Express path, used both to mount the endpoint and build the OpenAPI path. */
    readonly path: string;
    readonly controller: ControllerName;
    readonly summary: string;
    readonly description: string;
    readonly tag: string;
    readonly paramDescription?: string;
    readonly auth: "none" | "optional" | "required";
    readonly requestSchema?: ZodType;
    readonly querySchema?: ZodType;
    readonly success: {
        readonly status: number;
        readonly description: string;
        readonly schema?: unknown;
        readonly example?: unknown;
    };
    readonly errors: readonly ApiErrorDoc[];
}

const invalidData: ApiErrorDoc = {
    status: 400,
    code: "INVALID_DATA",
    message: "Los datos enviados no son válidos.",
    description: "El cuerpo o los parámetros no cumplen las reglas de validación. Incluye `details` con los campos afectados.",
};

const invalidToken: ApiErrorDoc = {
    status: 401,
    code: "INVALID_TOKEN",
    message: "El token es inválido o ha expirado.",
    description: "Se envió un encabezado Authorization que no contiene un token Bearer válido.",
};

const inactiveUser: ApiErrorDoc = {
    status: 403,
    code: "INACTIVE_USER",
    message: "La cuenta ya no está activa.",
    description: "La sesión pertenece a una cuenta desactivada.",
};

const userDeleted: ApiErrorDoc = {
    status: 404,
    code: "USER_DELETED",
    message: "El usuario solicitado fue eliminado.",
    description: "La sesión pertenece a una cuenta eliminada.",
};

const accessDenied: ApiErrorDoc = {
    status: 403,
    code: "USER_ACCESS_DENIED",
    message: "Un CLIENT no tiene permiso sobre un usuario con rol TRAINER.",
    description: "El mensaje real incluye los roles de la sesión y del usuario objetivo.",
};

const notFound: ApiErrorDoc = {
    status: 404,
    code: "USER_NOT_FOUND",
    message: "No existe el usuario con id 12.",
    description: "El mensaje real incluye el identificador solicitado.",
};

const invalidLocation: ApiErrorDoc = {
    status: 422,
    code: "INVALID_LOCATION",
    message: "La sede con el ID 99 no fue encontrada.",
    description: "El mensaje real incluye el identificador de sede. El `idLocation` del cliente debe corresponder a una sede existente.",
};

const locationAccessDenied: ApiErrorDoc = {
    status: 403,
    code: "LOCATION_ACCESS_DENIED",
    message: "Un CLIENT no tiene permiso para administrar sedes.",
    description:
        "Solo ADMIN puede crear, actualizar o eliminar sedes. El listado con acceso está disponible para cualquier sesión activa.",
};

const locationAlreadyExists: ApiErrorDoc = {
    status: 409,
    code: "LOCATION_ALREADY_EXISTS",
    message: "Una sede con el mismo nombre ya fue registrada.",
    description:
        "El nombre de la sede debe ser único, sin distinguir mayúsculas de minúsculas.",
};

const locationInUse: ApiErrorDoc = {
    status: 409,
    code: "LOCATION_IN_USE",
    message: "La sede con id 2 tiene clientes aún, resuelve los conflictos y vuelve a intentar.",
    description:
        "No se puede eliminar una sede que todavía tiene clientes asociados.",
};

const locationNotFoundCrud: ApiErrorDoc = {
    status: 404,
    code: "LOCATION_NOT_FOUND",
    message: "La sede con el ID 99 no fue encontrada.",
    description: "El mensaje real incluye el identificador de sede solicitado.",
};

const invalidUserData: ApiErrorDoc = {
    status: 400,
    code: "INVALID_USER_DATA",
    message: "Solo los clientes pueden tener edad, género o sede.",
    description: "Los campos enviados no corresponden al rol actual del usuario. El rol no se puede cambiar desde este endpoint.",
};

const routineNotFound: ApiErrorDoc = {
    status: 404,
    code: "ROUTINE_NOT_FOUND",
    message: "No existe la rutina con id 42.",
    description:
        "El mensaje real incluye el identificador de la rutina. El `routineId` solicitado debe corresponder a una rutina existente.",
};

const routineAccessDenied: ApiErrorDoc = {
    status: 403,
    code: "ROUTINE_ACCESS_DENIED",
    message: "El usuario no tiene permiso para consultar la rutina 42.",
    description:
        "El mensaje real incluye el identificador de la rutina. ADMIN ve todas; CLIENT solo las asignadas; TRAINER necesita permiso de generación; HEAD_TRAINER necesita permiso de generación o validación.",
};

const programNotFound: ApiErrorDoc = {
    status: 404,
    code: "PROGRAM_NOT_FOUND",
    message: "No existe el programa con id 42.",
    description:
        "El mensaje real incluye el identificador del programa. El `programId` solicitado debe corresponder a un programa existente.",
};

const programAccessDenied: ApiErrorDoc = {
    status: 403,
    code: "PROGRAM_ACCESS_DENIED",
    message: "El usuario no tiene permiso para consultar el programa 42.",
    description:
        "El mensaje real incluye el identificador del programa. ADMIN ve todos; TRAINER necesita permiso de generación; HEAD_TRAINER necesita permiso de generación o validación.",
};

const validationAccessDenied: ApiErrorDoc = {
    status: 403,
    code: "VALIDATION_ACCESS_DENIED",
    message: "No tienes permiso de consultar las rutinas pendientes de validación.",
    description:
        "El actor debe tener rol HEAD_TRAINER. En las operaciones sobre una rutina, además debe tener permiso de validar en al menos uno de los programas a los que pertenece.",
};

const acceptValidationAccessDenied: ApiErrorDoc = {
    status: 403,
    code: "VALIDATION_ACCESS_DENIED",
    message: "No tienes permiso de aceptar rutinas.",
    description:
        "Sin rol HEAD_TRAINER el mensaje es «No tienes permiso de aceptar rutinas.». Si es HEAD_TRAINER pero no tiene permiso de validar en ningún programa de la rutina, el mensaje es «No tienes permiso para validar la rutina 42.».",
};

const rejectValidationAccessDenied: ApiErrorDoc = {
    status: 403,
    code: "VALIDATION_ACCESS_DENIED",
    message: "No tienes permiso de rechazar rutinas.",
    description:
        "Sin rol HEAD_TRAINER el mensaje es «No tienes permiso de rechazar rutinas.». Si es HEAD_TRAINER pero no tiene permiso de validar en ningún programa de la rutina, el mensaje es «No tienes permiso para validar la rutina 42.».",
};

const routineAlreadyAccepted: ApiErrorDoc = {
    status: 409,
    code: "ROUTINE_ALREADY_ACCEPTED",
    message: "La rutina 42 ya fue aceptada.",
    description:
        "La rutina ya tiene una validación registrada con resultado aprobado y no puede volver a validarse. El mensaje real incluye el identificador de la rutina.",
};

const routineAlreadyRejected: ApiErrorDoc = {
    status: 409,
    code: "ROUTINE_ALREADY_REJECTED",
    message: "La rutina 42 ya fue rechazada.",
    description:
        "La rutina ya tiene una validación registrada con resultado rechazado y no puede volver a validarse. El mensaje real incluye el identificador de la rutina.",
};

const routineAlreadyValidated: ApiErrorDoc = {
    status: 409,
    code: "ROUTINE_ALREADY_VALIDATED",
    message: "La rutina 42 ya tiene una validación registrada.",
    description:
        "Otra solicitud registró una validación para la rutina antes de completar esta operación. El mensaje real incluye el identificador de la rutina.",
};

const programManageDenied: ApiErrorDoc = {
    status: 403,
    code: "PROGRAM_ACCESS_DENIED",
    message: "El usuario no tiene permiso para esta operación sobre el programa.",
    description:
        "Crear, editar programas, gestionar permisos de entrenadores e inscribir clientes es exclusivo de ADMIN. Para consultar un programa rigen las reglas de acceso del listado.",
};

const programNameAlreadyExists: ApiErrorDoc = {
    status: 409,
    code: "PROGRAM_NAME_ALREADY_EXISTS",
    message: "Ya existe un programa de entrenamiento con el nombre \"Hipertrofia inicial\".",
    description: "El nombre del programa debe ser único, sin distinguir mayúsculas de minúsculas.",
};

const programInactive: ApiErrorDoc = {
    status: 409,
    code: "PROGRAM_INACTIVE",
    message: "El programa con id 3 está inactivo.",
    description: "No se puede inscribir (estado Activo) a un cliente en un programa inactivo.",
};

const trainerNotFound: ApiErrorDoc = {
    status: 404,
    code: "TRAINER_NOT_FOUND",
    message: "No existe el entrenador con id 7.",
    description: "El `trainerId` de la ruta debe corresponder a un entrenador existente.",
};

const clientNotFound: ApiErrorDoc = {
    status: 404,
    code: "CLIENT_NOT_FOUND",
    message: "No existe el cliente con id 12.",
    description: "El `clientId` debe corresponder a un cliente existente y con la cuenta activa.",
};

const invalidProgramPermission: ApiErrorDoc = {
    status: 422,
    code: "INVALID_PROGRAM_PERMISSION",
    message: "Solo un jefe de sala puede validar rutinas.",
    description:
        "`canValidate` solo puede ser true para jefes de sala, y no se otorgan permisos a entrenadores inactivos.",
};

const commonErrors: readonly ApiErrorDoc[] = [
    {
        status: 400,
        code: "MALFORMED_JSON",
        message: "El cuerpo no es un JSON válido.",
        description: "El servidor no pudo interpretar el cuerpo JSON.",
    },
    {
        status: 500,
        code: "INTERNAL_ERROR",
        message: "Ocurrió un error inesperado.",
        description: "Fallo inesperado del servidor.",
    },
];

// ── Ejercicios ──────────────────────────────────────────────────────────────
const authenticationRequiredDoc: ApiErrorDoc = {
    status: 401,
    code: "AUTHENTICATION_REQUIRED",
    message: "Debes iniciar sesión.",
    description: "Falta el encabezado Authorization.",
};

// Errores de sesión que comparten las rutas protegidas de sedes.
const locationSessionErrors: readonly ApiErrorDoc[] = [
    authenticationRequiredDoc,
    invalidToken,
    inactiveUser,
    userDeleted,
];

const exerciseForbidden: ApiErrorDoc = {
    status: 403,
    code: "EXERCISE_FORBIDDEN",
    message: "No tienes permisos para realizar esta acción sobre los ejercicios.",
    description: "Solo los entrenadores pueden crear, editar o eliminar ejercicios; entrenadores y clientes pueden consultarlos.",
};

const exerciseNotFound: ApiErrorDoc = {
    status: 404,
    code: "EXERCISE_NOT_FOUND",
    message: "No existe el ejercicio con id 99.",
    description: "El mensaje real incluye el identificador solicitado.",
};

const muscleGroupNotFound: ApiErrorDoc = {
    status: 422,
    code: "MUSCLE_GROUP_NOT_FOUND",
    message: "No existen los grupos musculares con id: 99.",
    description: "Alguno de los `muscleGroupIds` enviados no corresponde a un grupo muscular existente.",
};

const exerciseAlreadyExists: ApiErrorDoc = {
    status: 409,
    code: "EXERCISE_ALREADY_EXISTS",
    message: "Ya existe un ejercicio con el nombre \"Peso muerto\".",
    description: "El nombre (sin distinguir mayúsculas) o la descripción ya pertenecen a otro ejercicio.",
};

const exerciseInUse: ApiErrorDoc = {
    status: 409,
    code: "EXERCISE_IN_USE",
    message: "El ejercicio con id 1 forma parte de alguna rutina y no se puede eliminar.",
    description: "El ejercicio está incluido en una o más rutinas.",
};

const invalidExerciseData: ApiErrorDoc = {
    status: 400,
    code: "INVALID_EXERCISE_DATA",
    message: "El ejercicio debe tener al menos un tipo.",
    description: "Los datos no cumplen las reglas de negocio de los ejercicios.",
};

// Errores de sesión que comparten todas las rutas protegidas de ejercicios.
const exerciseSessionErrors: readonly ApiErrorDoc[] = [
    authenticationRequiredDoc,
    invalidToken,
    inactiveUser,
    userDeleted,
];

const exerciseJsonSchema = {
    type: "object",
    required: ["id", "name", "description", "intensity", "types", "muscleGroupIds", "date", "creatorId"],
    properties: {
        id: { type: "integer", minimum: 1 },
        name: { type: "string" },
        description: { type: "string" },
        intensity: { type: "string", enum: EXERCISE_INTENSITIES },
        types: { type: "array", items: { type: "string", enum: EXERCISE_TYPES } },
        muscleGroupIds: { type: "array", items: { type: "integer", minimum: 1 } },
        date: { type: "string", format: "date-time", description: "Fecha de creación (ISO 8601)." },
        creatorId: { type: "integer", minimum: 1, description: "Id del entrenador que lo creó." },
    },
} as const;

const exerciseExample = {
    id: 11,
    name: "Peso muerto",
    description: "Levantamiento de barra desde el suelo",
    intensity: "ALTA",
    types: ["FUERZA"],
    muscleGroupIds: [2, 8],
    date: "2026-12-06T00:00:00.000Z",
    creatorId: 5,
};

const programDetailJsonSchema = {
    type: "object",
    required: [
        "programId", "name", "objective", "description", "active",
        "routineCount", "enrolledClientsCount", "permissions", "muscleGroups",
    ],
    properties: {
        programId: { type: "integer", minimum: 1 },
        name: { type: "string" },
        objective: { type: "string" },
        description: { type: "string" },
        active: { type: "boolean" },
        routineCount: { type: "integer", minimum: 0 },
        enrolledClientsCount: { type: "integer", minimum: 0 },
        permissions: {
            type: "object",
            required: ["canGenerate", "canValidate"],
            properties: { canGenerate: { type: "boolean" }, canValidate: { type: "boolean" } },
        },
        muscleGroups: {
            type: "array",
            description: "Grupos musculares que cubre el ciclo del programa.",
            items: {
                type: "object",
                required: ["id", "name"],
                properties: { id: { type: "integer", minimum: 1 }, name: { type: "string" } },
            },
        },
    },
} as const;

const programDetailExample = {
    programId: 1,
    name: "Hipertrofia inicial",
    objective: "Aumentar fuerza y masa muscular con progresión gradual",
    description:
        "Programa orientado a principiantes que desean desarrollar su musculatura mediante ejercicios de fuerza básicos y una progresión de carga controlada.",
    active: true,
    routineCount: 1,
    enrolledClientsCount: 1,
    permissions: { canGenerate: true, canValidate: true },
    muscleGroups: [
        { id: 1, name: "Pectorales" },
        { id: 2, name: "Espalda" },
    ],
};

export const API_ROUTES: readonly ApiRouteDoc[] = [
    {
        method: "post",
        path: "/api/auth/login",
        controller: "login",
        summary: "Iniciar sesión",
        description: "Valida email y contraseña. Devuelve un JWT Bearer y los datos públicos de la cuenta activa.",
        tag: "Autenticación",
        auth: "none",
        requestSchema: loginSchema,
        success: {
            status: 200,
            description: "Sesión iniciada.",
            schema: { $ref: "#/components/schemas/LoginResponse" },
            example: {
                token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
                user: {
                    idUser: 12,
                    name: "Ana Pérez",
                    email: "ana@example.com",
                    phone: "+5355551234",
                    role: "CLIENT",
                    active: true,
                    registerDate: "2026-11-16T00:00:00.000Z",
                },
            },
        },
        errors: [
            invalidData,
            {
                status: 401,
                code: "INVALID_CREDENTIALS",
                message: "Las credenciales ingresadas son inválidas. Intente otra vez.",
                description: "El email no existe o la contraseña no coincide.",
            },
            {
                status: 403,
                code: "INACTIVE_USER",
                message: "La cuenta solicitada no está activa.",
                description: "Las credenciales son correctas, pero la cuenta está desactivada.",
            },
            ...commonErrors,
        ],
    },
    {
        method: "post",
        path: "/api/auth/register",
        controller: "registerUser",
        summary: "Registrar usuario",
        description: "Crea una cuenta según el rol. Sin sesión solo se permite registrar clientes; si se envía un token, debe ser válido y se aplican las reglas de registro por rol.",
        tag: "Autenticación",
        auth: "optional",
        requestSchema: registerSchema,
        success: {
            status: 201,
            description: "Usuario creado.",
            schema: { $ref: "#/components/schemas/UserResponse" },
            example: {
                user: {
                    idUser: 12,
                    name: "Ana Pérez",
                    email: "ana@example.com",
                    phone: "+5355551234",
                    role: "CLIENT",
                    active: true,
                    registerDate: "2026-11-16T00:00:00.000Z",
                },
            },
        },
        errors: [
            invalidData,
            invalidToken,
            inactiveUser,
            userDeleted,
            {
                status: 403,
                code: "REGISTRATION_NOT_ALLOWED",
                message: "Sin iniciar sesión solo es posible registrarse como cliente.",
                description: "El mensaje real depende de si el actor está autenticado y de los roles involucrados.",
            },
            {
                status: 409,
                code: "EMAIL_ALREADY_EXISTS",
                message: "Ya existe un usuario registrado con ese email.",
                description: "El email ya está asociado a una cuenta.",
            },
            {
                status: 409,
                code: "PHONE_ALREADY_EXISTS",
                message: "Ya existe un usuario registrado con ese número telefónico.",
                description: "El teléfono ya está asociado a una cuenta.",
            },
            invalidLocation,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/locations",
        controller: "listLocations",
        summary: "Listar sedes",
        description: "Devuelve las sedes disponibles para asociar clientes. No requiere autenticación.",
        tag: "Sedes",
        auth: "none",
        success: {
            status: 200,
            description: "Lista de sedes.",
            schema: { $ref: "#/components/schemas/LocationsResponse" },
            example: {
                locations: [
                    { idLocation: 1, name: "Sede Central" },
                    { idLocation: 2, name: "Sede Norte" },
                ],
            },
        },
        errors: commonErrors,
    },
    {
        method: "get",
        path: "/api/locations/manage",
        controller: "listLocationsWithAccess",
        summary: "Listar sedes con cantidad de clientes",
        description:
            "Devuelve las sedes paginadas junto con la cantidad de clientes de cada una. Disponible para cualquier usuario autenticado. Acepta `search`, `page` (por defecto 1) y `limit` (por defecto 20, máximo 100).",
        tag: "Sedes",
        auth: "required",
        querySchema: listLocationQuerySchema,
        success: {
            status: 200,
            description: "Página de sedes.",
            schema: { $ref: "#/components/schemas/LocationsPageResponse" },
            example: {
                items: [
                    {
                        idLocation: 1,
                        name: "Sede Centro",
                        address: "Calle 23, esquina a L, Plaza",
                        clientsCount: 2,
                    },
                    {
                        idLocation: 2,
                        name: "Sede Este",
                        address: "Avenida del Puerto 120, Habana del Este",
                        clientsCount: 1,
                    },
                ],
                page: 1,
                limit: 20,
                total: 2,
                totalPages: 1,
            },
        },
        errors: [...locationSessionErrors, invalidData, ...commonErrors],
    },
    {
        method: "post",
        path: "/api/locations/manage",
        controller: "createLocation",
        summary: "Crear sede",
        description:
            "Crea una sede. Solo un ADMIN puede realizar esta operación.",
        tag: "Sedes",
        auth: "required",
        requestSchema: createLocationBodySchema,
        success: {
            status: 201,
            description: "Sede creada.",
            schema: { $ref: "#/components/schemas/LocationResponse" },
            example: {
                location: {
                    idLocation: 3,
                    name: "Sede Oeste",
                    address: "Calle 10, Vedado",
                    clientsCount: 0,
                },
            },
        },
        errors: [
            ...locationSessionErrors,
            invalidData,
            locationAccessDenied,
            locationAlreadyExists,
            ...commonErrors,
        ],
    },
    {
        method: "patch",
        path: "/api/locations/manage/:id",
        controller: "updateLocation",
        summary: "Actualizar sede",
        description:
            "Actualiza parcialmente una sede. Solo un ADMIN puede realizar esta operación.",
        tag: "Sedes",
        auth: "required",
        paramDescription: "Identificador entero positivo de la sede.",
        requestSchema: updateLocationBodySchema,
        success: {
            status: 200,
            description: "Sede actualizada.",
            schema: { $ref: "#/components/schemas/LocationResponse" },
            example: {
                location: {
                    idLocation: 3,
                    name: "Sede Oeste Actualizada",
                    address: "Calle 10, Vedado",
                    clientsCount: 0,
                },
            },
        },
        errors: [
            ...locationSessionErrors,
            invalidData,
            locationAccessDenied,
            locationNotFoundCrud,
            locationAlreadyExists,
            ...commonErrors,
        ],
    },
    {
        method: "delete",
        path: "/api/locations/manage/:id",
        controller: "deleteLocation",
        summary: "Eliminar sede",
        description:
            "Elimina una sede que no tenga clientes asociados. Solo un ADMIN puede realizar esta operación.",
        tag: "Sedes",
        auth: "required",
        paramDescription: "Identificador entero positivo de la sede.",
        success: {
            status: 204,
            description: "Sede eliminada.",
        },
        errors: [
            ...locationSessionErrors,
            locationAccessDenied,
            locationNotFoundCrud,
            locationInUse,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/users/:id",
        controller: "getUser",
        summary: "Obtener usuario",
        description: "Obtiene el perfil detallado del usuario. El actor puede consultar su propio perfil y los perfiles autorizados por su rol.",
        tag: "Usuarios",
        auth: "required",
        success: {
            status: 200,
            description: "Perfil encontrado.",
            schema: { $ref: "#/components/schemas/UserDetailsResponse" },
            example: {
                user: {
                    idUser: 12,
                    name: "Ana Pérez",
                    email: "ana@example.com",
                    phone: "+5355551234",
                    role: "CLIENT",
                    active: true,
                    registerDate: "2026-11-16T00:00:00.000Z",
                    age: 28,
                    gender: "FEMENINO",
                    location: { idLocation: 1, name: "Sede Central" },
                },
            },
        },
        errors: [
            invalidData,
            {
                status: 401,
                code: "AUTHENTICATION_REQUIRED",
                message: "Debes iniciar sesión.",
                description: "Falta el encabezado Authorization.",
            },
            invalidToken,
            inactiveUser,
            userDeleted,
            accessDenied,
            notFound,
            ...commonErrors,
        ],
    },
    {
        method: "patch",
        path: "/api/users/:id",
        controller: "updateUser",
        summary: "Actualizar usuario",
        description: "Modifica parcialmente los datos de un usuario al que el actor tenga acceso. Sigue la misma política que el registro y la consulta: el propio perfil o los roles que el actor puede gestionar. Requiere sesión, por lo que el anónimo no puede actualizar. No cambia el rol ni el estado de la cuenta.",
        tag: "Usuarios",
        auth: "required",
        requestSchema: updateUserBodySchema,
        success: {
            status: 200,
            description: "Usuario actualizado.",
            schema: { $ref: "#/components/schemas/UserDetailsResponse" },
            example: {
                user: {
                    idUser: 12,
                    name: "Ana Pérez Actualizada",
                    email: "ana@example.com",
                    phone: "+5355551234",
                    role: "CLIENT",
                    active: true,
                    registerDate: "2026-11-16T00:00:00.000Z",
                    age: 29,
                    gender: "FEMENINO",
                    location: { idLocation: 2, name: "Sede Norte" },
                },
            },
        },
        errors: [
            invalidData,
            {
                status: 401,
                code: "AUTHENTICATION_REQUIRED",
                message: "Debes iniciar sesión.",
                description: "Falta el encabezado Authorization.",
            },
            invalidToken,
            inactiveUser,
            userDeleted,
            accessDenied,
            notFound,
            {
                status: 409,
                code: "EMAIL_ALREADY_EXISTS",
                message: "Ya existe un usuario registrado con ese email.",
                description: "El email ya está asociado a otra cuenta.",
            },
            {
                status: 409,
                code: "PHONE_ALREADY_EXISTS",
                message: "Ya existe un usuario registrado con ese número telefónico.",
                description: "El teléfono ya está asociado a otra cuenta.",
            },
            invalidUserData,
            invalidLocation,
            ...commonErrors,
        ],
    },
    {
        method: "delete",
        path: "/api/users/:id",
        controller: "deleteUser",
        summary: "Eliminar usuario",
        description: "Realiza el borrado lógico del usuario: conserva su identificador para las relaciones, anonimiza los datos personales y bloquea su sesión. Se conserva siempre al menos un administrador activo.",
        tag: "Usuarios",
        auth: "required",
        success: {
            status: 204,
            description: "Usuario eliminado. La respuesta no tiene cuerpo.",
        },
        errors: [
            invalidData,
            {
                status: 401,
                code: "AUTHENTICATION_REQUIRED",
                message: "Debes iniciar sesión.",
                description: "Falta el encabezado Authorization.",
            },
            invalidToken,
            inactiveUser,
            userDeleted,
            accessDenied,
            notFound,
            {
                status: 409,
                code: "LAST_ADMIN",
                message: "No se puede realizar la operación porque debe existir al menos un administrador activo.",
                description: "La operación dejaría el sistema sin administradores activos.",
            },
            ...commonErrors,
        ],
    },
    {
        method: "patch",
        path: "/api/users/:id/deactivate",
        controller: "deactivateUser",
        summary: "Desactivar usuario",
        description: "Desactiva la cuenta sin anonimizar ni eliminar sus datos. La cuenta ya no puede iniciar sesión; se conserva siempre al menos un administrador activo.",
        tag: "Usuarios",
        auth: "required",
        success: {
            status: 204,
            description: "Usuario desactivado. La respuesta no tiene cuerpo.",
        },
        errors: [
            invalidData,
            {
                status: 401,
                code: "AUTHENTICATION_REQUIRED",
                message: "Debes iniciar sesión.",
                description: "Falta el encabezado Authorization.",
            },
            invalidToken,
            inactiveUser,
            userDeleted,
            accessDenied,
            notFound,
            {
                status: 409,
                code: "LAST_ADMIN",
                message: "No se puede realizar la operación porque debe existir al menos un administrador activo.",
                description: "La operación dejaría el sistema sin administradores activos.",
            },
            ...commonErrors,
        ],
    },
    {
        method: "post",
        path: "/api/exercises",
        controller: "createExercise",
        summary: "Crear ejercicio",
        description: "Añade un ejercicio al banco de ejercicios, con sus tipos, grupos musculares e intensidad. Solo entrenadores. El nombre no puede repetirse (sin distinguir mayúsculas).",
        tag: "Ejercicios",
        auth: "required",
        requestSchema: createExerciseBodySchema,
        success: {
            status: 201,
            description: "Ejercicio creado.",
            schema: { type: "object", required: ["exercise"], properties: { exercise: exerciseJsonSchema } },
            example: { exercise: exerciseExample },
        },
        errors: [
            invalidData,
            ...exerciseSessionErrors,
            exerciseForbidden,
            invalidExerciseData,
            muscleGroupNotFound,
            exerciseAlreadyExists,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/exercises",
        controller: "listExercises",
        summary: "Listar ejercicios",
        description: "Lista paginada del banco de ejercicios, para entrenadores y clientes. Filtros opcionales en la URL: `muscleGroupId`, `type` (FUERZA, CARDIO, FLEXIBILIDAD), `intensity` (BAJA, MEDIA, ALTA), `search` (parte del nombre), `page` (por defecto 1) y `limit` (por defecto 20, máximo 100).",
        tag: "Ejercicios",
        auth: "required",
        success: {
            status: 200,
            description: "Página de ejercicios.",
            schema: {
                type: "object",
                required: ["items", "page", "limit", "total", "totalPages"],
                properties: {
                    items: { type: "array", items: exerciseJsonSchema },
                    page: { type: "integer", minimum: 1 },
                    limit: { type: "integer", minimum: 1 },
                    total: { type: "integer", minimum: 0 },
                    totalPages: { type: "integer", minimum: 0 },
                },
            },
            example: { items: [exerciseExample], page: 1, limit: 20, total: 1, totalPages: 1 },
        },
        errors: [invalidData, ...exerciseSessionErrors, exerciseForbidden, ...commonErrors],
    },
    {
        method: "patch",
        path: "/api/exercises/:id",
        controller: "updateExercise",
        summary: "Editar ejercicio",
        description: "Modifica parcialmente un ejercicio: solo se cambian los campos enviados (al menos uno). Si se envían `types` o `muscleGroupIds`, reemplazan a los anteriores. Solo entrenadores.",
        tag: "Ejercicios",
        auth: "required",
        requestSchema: updateExerciseBodySchema,
        success: {
            status: 200,
            description: "Ejercicio actualizado.",
            schema: { type: "object", required: ["exercise"], properties: { exercise: exerciseJsonSchema } },
            example: { exercise: { ...exerciseExample, intensity: "MEDIA" } },
        },
        errors: [
            invalidData,
            ...exerciseSessionErrors,
            exerciseForbidden,
            exerciseNotFound,
            invalidExerciseData,
            muscleGroupNotFound,
            exerciseAlreadyExists,
            ...commonErrors,
        ],
    },
    {
        method: "delete",
        path: "/api/exercises/:id",
        controller: "deleteExercise",
        summary: "Eliminar ejercicio",
        description: "Elimina un ejercicio del banco. Solo entrenadores. No se puede eliminar si forma parte de alguna rutina.",
        tag: "Ejercicios",
        auth: "required",
        success: {
            status: 204,
            description: "Ejercicio eliminado. La respuesta no tiene cuerpo.",
        },
        errors: [
            invalidData,
            ...exerciseSessionErrors,
            exerciseForbidden,
            exerciseNotFound,
            exerciseInUse,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/muscle-groups",
        controller: "listMuscleGroups",
        summary: "Listar grupos musculares",
        description: "Devuelve los grupos musculares con los que se clasifican los ejercicios. Para entrenadores y clientes.",
        tag: "Ejercicios",
        auth: "required",
        success: {
            status: 200,
            description: "Lista de grupos musculares.",
            schema: {
                type: "object",
                required: ["muscleGroups"],
                properties: {
                    muscleGroups: {
                        type: "array",
                        items: {
                            type: "object",
                            required: ["id", "name"],
                            properties: { id: { type: "integer", minimum: 1 }, name: { type: "string" } },
                        },
                    },
                },
            },
            example: { muscleGroups: [{ id: 1, name: "Pectorales" }, { id: 2, name: "Espalda" }] },
        },
        errors: [...exerciseSessionErrors, exerciseForbidden, ...commonErrors],
    },
    {
        method: "get",
        path: "/api/routines",
        controller: "listRoutines",
        summary: "Listar rutinas",
        description:
            "Devuelve las rutinas visibles según la matriz de acceso: ADMIN ve todas; CLIENT solo las asignadas; TRAINER requiere permiso de generación; HEAD_TRAINER requiere permiso de generación o validación. No incluye bloques; para eso usa GET /api/routines/:id?blocks=true. Acepta `page` (por defecto 1) y `limit` (por defecto 20, máximo 100).",
        tag: "Rutinas",
        auth: "required",
        querySchema: routineListQuerySchema,
        success: {
            status: 200,
            description: "Lista de rutinas.",
            schema: { $ref: "#/components/schemas/RoutinesListResponse" },
            example: {
                routines: [
                    {
                        id: 1,
                        name: "Fuerza cuerpo completo",
                        date: "2026-11-16T00:00:00.000Z",
                        idCreator: 3,
                        creatorName: "Luis Entrenador",
                        parameters: {
                            strength: 4,
                            cardio: 2,
                            flexibility: 1,
                            exercisesNumber: 8,
                        },
                        programNames: ["Fuerza"],
                        assignedClientsCount: 5,
                    },
                ],
            },
        },
        errors: [
            invalidData,
            invalidToken,
            inactiveUser,
            userDeleted,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/routines/:id",
        controller: "getRoutine",
        summary: "Obtener rutina",
        description:
            "Obtiene el detalle de una rutina. Con blocks=true incluye la estructura de bloques almacenada en MongoDB; sin ese parámetro no consulta MongoDB. Aplica la misma matriz de acceso que el listado.",
        tag: "Rutinas",
        auth: "required",
        paramDescription: "Identificador entero positivo de la rutina.",
        querySchema: routineBlocksQuerySchema,
        success: {
            status: 200,
            description: "Detalle de la rutina.",
            schema: { $ref: "#/components/schemas/RoutineDetailsResponse" },
            example: {
                routine: {
                    id: 1,
                    name: "Fuerza cuerpo completo",
                    date: "2026-11-16T00:00:00.000Z",
                    idCreator: 3,
                    creatorName: "Luis Entrenador",
                    parameters: {
                        strength: 4,
                        cardio: 2,
                        flexibility: 1,
                        exercisesNumber: 8,
                    },
                    programNames: ["Fuerza"],
                    assignedClientsCount: 5,
                    blocks: [
                        {
                            type: "Calentamiento",
                            order: 1,
                            duration: 10,
                            repetitions: null,
                            rest: null,
                            exercises: [
                                {
                                    exerciseId: 5,
                                    exerciseName: "Caminata rápida",
                                    order: 1,
                                    sets: null,
                                    repetitions: null,
                                    time: 10,
                                    intensity: "Bajo",
                                },
                            ],
                            blocks: [],
                        },
                    ],
                    hasStructure: true,
                    structureVersion: 1,
                },
            },
        },
        errors: [
            invalidData,
            invalidToken,
            inactiveUser,
            userDeleted,
            routineAccessDenied,
            routineNotFound,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/routines/:id/parameters",
        controller: "getRoutineParameters",
        summary: "Consultar parámetros de generación",
        description:
            "Devuelve strength, cardio, flexibility y exercisesNumber de una rutina. Usa el mismo control de acceso que el detalle y no consulta MongoDB.",
        tag: "Rutinas",
        auth: "required",
        paramDescription: "Identificador entero positivo de la rutina.",
        success: {
            status: 200,
            description: "Parámetros de generación de la rutina.",
            schema: { $ref: "#/components/schemas/RoutineParametersResponse" },
            example: {
                parameters: {
                    strength: 4,
                    cardio: 2,
                    flexibility: 1,
                    exercisesNumber: 8,
                },
            },
        },
        errors: [
            invalidData,
            invalidToken,
            inactiveUser,
            userDeleted,
            routineAccessDenied,
            routineNotFound,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/programs",
        controller: "listPrograms",
        summary: "Listar programas de entrenamiento",
        description:
            "Devuelve todos los programas de entrenamiento. Todos los usuarios autenticados (ADMIN, TRAINER, HEAD_TRAINER y CLIENT) pueden consultar el listado completo. Cada programa incluye `attends`, verdadero solo para TRAINER y HEAD_TRAINER con permiso de generación o de validación; para ADMIN y CLIENT siempre es false. Acepta búsqueda, filtro por estado activo, filtros de permiso, `page` (por defecto 1) y `limit` (por defecto 20, máximo 100).",
        tag: "Programas",
        auth: "required",
        querySchema: listProgramsQuerySchema,
        success: {
            status: 200,
            description: "Lista de programas de entrenamiento.",
            schema: { $ref: "#/components/schemas/ProgramsListResponse" },
            example: {
                programs: [
                    {
                        programId: 1,
                        name: "Hipertrofia inicial",
                        objective:
                            "Aumentar fuerza y masa muscular con progresión gradual",
                        description:
                            "Programa orientado a principiantes que desean desarrollar su musculatura mediante ejercicios de fuerza básicos y una progresión de carga controlada.",
                        active: true,
                        routineCount: 1,
                        enrolledClientsCount: 1,
                        attends: true,
                    },
                ],
            },
        },
        errors: [
            invalidData,
            invalidToken,
            inactiveUser,
            userDeleted,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/programs/:id/routines",
        controller: "listProgramRoutines",
        summary: "Listar rutinas de un programa",
        description:
            "Devuelve el programa junto con sus rutinas. Para listar las rutinas se mantiene la política de acceso por programa: ADMIN accede a todos; TRAINER y HEAD_TRAINER acceden si tienen permiso de generación o de validación. Acepta filtros, ordenamiento y paginación sobre las rutinas (`page` por defecto 1; `limit` por defecto 20, máximo 100). No consulta MongoDB.",
        tag: "Programas",
        auth: "required",
        paramDescription: "Identificador entero positivo del programa.",
        querySchema: programRoutinesQuerySchema,
        success: {
            status: 200,
            description: "Programa y sus rutinas visibles.",
            schema: { $ref: "#/components/schemas/ProgramRoutinesResponse" },
            example: {
                program: {
                    programId: 1,
                    name: "Hipertrofia inicial",
                    objective:
                        "Aumentar fuerza y masa muscular con progresión gradual",
                    description:
                        "Programa orientado a principiantes que desean desarrollar su musculatura mediante ejercicios de fuerza básicos y una progresión de carga controlada.",
                    active: true,
                    routineCount: 1,
                    enrolledClientsCount: 1,
                    attends: true,
                },
                routines: [
                    {
                        id: 2,
                        name: "Hipertrofia base",
                        date: "2026-11-20T00:00:00.000Z",
                        idCreator: 6,
                        creatorName: "Satoru Gojo",
                        parameters: {
                            strength: 3,
                            cardio: 1,
                            flexibility: 1,
                            exercisesNumber: 6,
                        },
                        programNames: [
                            "Hipertrofia inicial",
                            "Resistencia general",
                        ],
                        assignedClientsCount: 1,
                        creatorSpecialty: "Fuerza e hipertrofia",
                        validation: {
                            status: "Aprobada",
                            date: "2026-11-22T00:00:00.000Z",
                            validatorId: 6,
                            validatorName: "Satoru Gojo",
                            observations: "Cumple con los requisitos del programa",
                        },
                    },
                ],
            },
        },
        errors: [
            invalidData,
            invalidToken,
            inactiveUser,
            userDeleted,
            programAccessDenied,
            programNotFound,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/programs/:id",
        controller: "getProgram",
        summary: "Obtener programa de entrenamiento",
        description:
            "Devuelve el detalle de un programa, incluidos los grupos musculares que cubre el ciclo. Aplica la misma matriz de acceso que el listado de programas.",
        tag: "Programas",
        auth: "required",
        paramDescription: "Identificador entero positivo del programa.",
        success: {
            status: 200,
            description: "Detalle del programa.",
            schema: { type: "object", required: ["program"], properties: { program: programDetailJsonSchema } },
            example: { program: programDetailExample },
        },
        errors: [
            invalidData,
            invalidToken,
            inactiveUser,
            userDeleted,
            programAccessDenied,
            programNotFound,
            ...commonErrors,
        ],
    },
    {
        method: "post",
        path: "/api/programs",
        controller: "createProgram",
        summary: "Crear programa de entrenamiento",
        description:
            "Crea un programa con su nombre, objetivo, descripción y los grupos musculares a cubrir (al menos uno, sin repetidos). Solo ADMIN. El nombre no puede repetirse (sin distinguir mayúsculas).",
        tag: "Programas",
        auth: "required",
        requestSchema: createProgramBodySchema,
        success: {
            status: 201,
            description: "Programa creado.",
            schema: { type: "object", required: ["program"], properties: { program: programDetailJsonSchema } },
            example: {
                program: { ...programDetailExample, routineCount: 0, enrolledClientsCount: 0 },
            },
        },
        errors: [
            invalidData,
            invalidToken,
            inactiveUser,
            userDeleted,
            programManageDenied,
            programNameAlreadyExists,
            muscleGroupNotFound,
            ...commonErrors,
        ],
    },
    {
        method: "patch",
        path: "/api/programs/:id",
        controller: "updateProgram",
        summary: "Editar programa de entrenamiento",
        description:
            "Modifica parcialmente un programa: solo se cambian los campos enviados (al menos uno). Si se envía `muscleGroupIds`, reemplaza todos los grupos anteriores. `active: false` desactiva el programa (no existe borrado físico, para conservar el histórico). Solo ADMIN.",
        tag: "Programas",
        auth: "required",
        paramDescription: "Identificador entero positivo del programa.",
        requestSchema: updateProgramBodySchema,
        success: {
            status: 200,
            description: "Programa actualizado.",
            schema: { type: "object", required: ["program"], properties: { program: programDetailJsonSchema } },
            example: { program: { ...programDetailExample, name: "Hipertrofia intermedia" } },
        },
        errors: [
            invalidData,
            invalidToken,
            inactiveUser,
            userDeleted,
            programManageDenied,
            programNotFound,
            programNameAlreadyExists,
            muscleGroupNotFound,
            ...commonErrors,
        ],
    },
    {
        method: "patch",
        path: "/api/programs/:id/trainers/:trainerId",
        controller: "setTrainerPermissions",
        summary: "Fijar permisos de un entrenador en un programa",
        description:
            "Establece si el entrenador puede generar y/o validar rutinas del programa (operación idempotente). Con ambos en false se revocan sus permisos. Solo un jefe de sala puede tener `canValidate`. Solo ADMIN.",
        tag: "Programas",
        auth: "required",
        paramDescription: "`id`: identificador del programa. `trainerId`: identificador del entrenador.",
        requestSchema: trainerPermissionsBodySchema,
        success: {
            status: 200,
            description: "Permisos establecidos.",
            schema: {
                type: "object",
                required: ["permissions"],
                properties: {
                    permissions: {
                        type: "object",
                        required: ["programId", "trainerId", "canGenerate", "canValidate"],
                        properties: {
                            programId: { type: "integer", minimum: 1 },
                            trainerId: { type: "integer", minimum: 1 },
                            canGenerate: { type: "boolean" },
                            canValidate: { type: "boolean" },
                        },
                    },
                },
            },
            example: { permissions: { programId: 1, trainerId: 7, canGenerate: true, canValidate: false } },
        },
        errors: [
            invalidData,
            invalidToken,
            inactiveUser,
            userDeleted,
            programManageDenied,
            programNotFound,
            trainerNotFound,
            invalidProgramPermission,
            ...commonErrors,
        ],
    },
    {
        method: "post",
        path: "/api/programs/:id/clients",
        controller: "enrollClient",
        summary: "Inscribir cliente en un programa",
        description:
            "Inscribe a un cliente en el programa o, si ya estaba inscrito, cambia el estado de su inscripción (`Activo`, `Inactivo` o `Completado`; por defecto `Activo`). Nunca se borra la inscripción, para conservar el histórico. Solo ADMIN.",
        tag: "Programas",
        auth: "required",
        paramDescription: "Identificador entero positivo del programa.",
        requestSchema: enrollClientBodySchema,
        success: {
            status: 200,
            description: "Inscripción registrada o actualizada.",
            schema: {
                type: "object",
                required: ["enrollment"],
                properties: {
                    enrollment: {
                        type: "object",
                        required: ["programId", "clientId", "state", "registrationDate"],
                        properties: {
                            programId: { type: "integer", minimum: 1 },
                            clientId: { type: "integer", minimum: 1 },
                            state: { type: "string", enum: ["Activo", "Inactivo", "Completado"] },
                            registrationDate: { type: "string", format: "date-time" },
                        },
                    },
                },
            },
            example: {
                enrollment: {
                    programId: 1,
                    clientId: 12,
                    state: "Activo",
                    registrationDate: "2026-12-09T00:00:00.000Z",
                },
            },
        },
        errors: [
            invalidData,
            invalidToken,
            inactiveUser,
            userDeleted,
            programManageDenied,
            programNotFound,
            programInactive,
            clientNotFound,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/validation/routines",
        controller: "listValidationRoutines",
        summary: "Listar rutinas pendientes de validación",
        description:
            "Devuelve las rutinas que todavía no tienen una validación registrada y que pertenecen a algún programa en el que el jefe de sala tiene permiso de validar. Solo un HEAD_TRAINER puede consultar este listado. Acepta `page` (por defecto 1) y `limit` (por defecto 20, máximo 100).",
        tag: "Validación",
        auth: "required",
        querySchema: routineListQuerySchema,
        success: {
            status: 200,
            description: "Página de rutinas pendientes de validación.",
            schema: {
                $ref: "#/components/schemas/PendingValidationRoutinesResponse",
            },
            example: {
                routines: [
                    {
                        id: 3,
                        name: "Movilidad general",
                        program: { id: 3, name: "Movilidad y Bienestar" },
                        creator: { id: 8, name: "Escanor Lion" },
                        date: "2026-12-09T00:00:00.000Z",
                    },
                ],
                total: 1,
                page: 1,
                limit: 20,
                totalPages: 1,
            },
        },
        errors: [
            invalidData,
            invalidToken,
            inactiveUser,
            userDeleted,
            validationAccessDenied,
            ...commonErrors,
        ],
    },
    {
        method: "post",
        path: "/api/validation/routines/:id/accept",
        controller: "acceptRoutine",
        summary: "Aceptar una rutina pendiente de validación",
        description:
            "Registra la aceptación de una rutina pendiente. Solo un HEAD_TRAINER con permiso de validar en al menos uno de los programas a los que pertenece la rutina puede aceptarla. No se puede aceptar una rutina que ya fue aceptada o rechazada. Devuelve el identificador y nombre de la rutina, la fecha de validación y el identificador y nombre del validador.",
        tag: "Validación",
        auth: "required",
        paramDescription: "Identificador entero positivo de la rutina.",
        success: {
            status: 200,
            description: "Rutina aceptada.",
            schema: {
                $ref: "#/components/schemas/AcceptedRoutineValidation",
            },
            example: {
                id: 3,
                name: "Movilidad general",
                validationDate: "2026-12-09T00:00:00.000Z",
                validator: { id: 6, name: "Satoru Gojo" },
            },
        },
        errors: [
            invalidData,
            invalidToken,
            inactiveUser,
            userDeleted,
            acceptValidationAccessDenied,
            routineNotFound,
            routineAlreadyAccepted,
            routineAlreadyRejected,
            routineAlreadyValidated,
            ...commonErrors,
        ],
    },
    {
        method: "post",
        path: "/api/validation/routines/:id/reject",
        controller: "rejectRoutine",
        summary: "Rechazar una rutina pendiente de validación",
        description:
            "Registra el rechazo de una rutina pendiente con las observaciones indicadas. Solo un HEAD_TRAINER con permiso de validar en al menos uno de los programas a los que pertenece la rutina puede rechazarla. No se puede rechazar una rutina que ya fue aceptada o rechazada.",
        tag: "Validación",
        auth: "required",
        paramDescription: "Identificador entero positivo de la rutina.",
        requestSchema: rejectRoutineBodySchema,
        success: {
            status: 200,
            description: "Rutina rechazada.",
            schema: {
                $ref: "#/components/schemas/RejectedRoutineValidation",
            },
            example: {
                id: 3,
                name: "Movilidad general",
                validationDate: "2026-12-09T00:00:00.000Z",
                validator: { id: 6, name: "Satoru Gojo" },
                observations: "Ajustar la selección de ejercicios y volver a presentar.",
            },
        },
        errors: [
            invalidData,
            invalidToken,
            inactiveUser,
            userDeleted,
            rejectValidationAccessDenied,
            routineNotFound,
            routineAlreadyAccepted,
            routineAlreadyRejected,
            routineAlreadyValidated,
            ...commonErrors,
        ],
    },
];
