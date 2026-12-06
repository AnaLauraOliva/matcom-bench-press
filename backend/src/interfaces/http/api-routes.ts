import type { ZodType } from "zod";
import type { IHttpController } from "./http-types.js";
import { loginSchema, registerSchema } from "../validators/auth-schemas.js";
import { EXERCISE_INTENSITIES, EXERCISE_TYPES } from "../../domain/entities/exercise.js";
import { createExerciseBodySchema, updateExerciseBodySchema } from "../validators/exercise-schemas.js";

export type ControllerName =
    | "login"
    | "registerUser"
    | "listLocations"
    | "getUser"
    | "deleteUser"
    | "deactivateUser"
    | "createExercise"
    | "updateExercise"
    | "deleteExercise"
    | "listExercises"
    | "listMuscleGroups";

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
    readonly auth: "none" | "optional" | "required";
    readonly requestSchema?: ZodType;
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

const locationNotFound: ApiErrorDoc = {
    status: 422,
    code: "LOCATION_NOT_FOUND",
    message: "La sede con el ID 99 no fue encontrada.",
    description: "El mensaje real incluye el identificador de sede. El `idLocation` del cliente debe corresponder a una sede existente.",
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
            locationNotFound,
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
];

