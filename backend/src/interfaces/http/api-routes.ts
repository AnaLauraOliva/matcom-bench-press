import type { ZodType } from "zod";
import type { IHttpController } from "./http-types.js";
import { loginSchema, registerSchema } from "../validators/auth-schemas.js";
import { EXERCISE_INTENSITIES, EXERCISE_TYPES } from "../../domain/entities/exercise.js";
import { ADJUSTMENT_REQUEST_STATES } from "../../domain/entities/adjustment-request.js";
import { createExerciseBodySchema, updateExerciseBodySchema } from "../validators/exercise-schemas.js";
import {
    createAdjustmentRequestBodySchema,
    listAdjustmentRequestsQuerySchema,
    updateAdjustmentRequestStateBodySchema,
} from "../validators/adjustment-request-schemas.js";
import {
    rejectRoutineBodySchema,
    generateRoutineBodySchema,
    manualRoutineBodySchema,
    routineBlocksQuerySchema,
    routineListQuerySchema,
    routineValidationHistoryQuerySchema,
} from "../validators/routine-schemas.js";
import { validatorRoutinesQuerySchema } from "../validators/validator-routines-schemas.js";
import { routineComparisonQuerySchema } from "../validators/routine-comparison-schemas.js";
import {
    assignRoutineBodySchema,
    changeAssignmentStateBodySchema,
    clientRoutinesQuerySchema,
} from "../validators/routine-assignment-schemas.js";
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
    changeEnrollmentStateBodySchema,
    clientProgramsQuerySchema,
    listClientsQuerySchema,
} from "../validators/client-schemas.js";
import {
    listTrainersQuerySchema,
    trainerProgramsQuerySchema,
} from "../validators/trainer-schemas.js";
import {
    createLocationBodySchema,
    listLocationQuerySchema,
    updateLocationBodySchema,
} from "../validators/location-schemas.js";
import {
    createEnrollmentRequestBodySchema,
    listEnrollmentRequestsQuerySchema,
} from "../validators/enrollment-request-schemas.js";
import {
    createRoutineAssignmentRequestBodySchema,
    listRoutineAssignmentRequestsQuerySchema,
} from "../validators/routine-assignment-request-schemas.js";
import {
    listSessionsQuerySchema,
    registerSessionBodySchema,
} from "../validators/session-schemas.js";
import { programTopExercisesQuerySchema } from "../validators/program-exercise-usage-schemas.js";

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
    | "generateRoutine"
    | "createManualRoutine"
    | "updateManualRoutine"
    | "regenerateRoutine"
    | "listRoutines"
    | "getRoutine"
    | "getRoutineParameters"
    | "getRoutineValidationHistory"
    | "assignRoutine"
    | "compareRoutines"
    | "changeAssignmentState"
    | "listClientRoutines"
    | "listPrograms"
    | "listProgramRoutines"
    | "listValidationRoutines"
    | "acceptRoutine"
    | "rejectRoutine"
    | "getProgram"
    | "createProgram"
    | "updateProgram"
    | "setTrainerPermissions"
    | "enrollClient"
    | "listTrainers"
    | "listTrainerPrograms"
    | "listClients"
    | "listClientPrograms"
    | "changeEnrollmentState"
    | "listAdjustmentTrainers"
    | "createAdjustmentRequest"
    | "listAdjustmentRequests"
    | "getAdjustmentRequest"
    | "updateAdjustmentRequestState"
    | "createEnrollmentRequest"
    | "listEnrollmentRequests"
    | "deleteEnrollmentRequest"
    | "createRoutineAssignmentRequest"
    | "listRoutineAssignmentRequests"
    | "deleteRoutineAssignmentRequest"
    | "listValidatorRoutines"
    | "registerSession"
    | "listSessions"
    | "getSession"
    | "getProgramTopExercises";

export type ApiControllers = Readonly<Record<ControllerName, IHttpController>>;
export type ApiMethod = "get" | "post" | "put" | "patch" | "delete";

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

const routineGenerationForbidden: ApiErrorDoc = {
    status: 403,
    code: "ROUTINE_GENERATION_FORBIDDEN",
    message: "No tienes permisos para generar rutinas en alguno de los programas seleccionados.",
    description:
        "Solo TRAINER o HEAD_TRAINER con permiso de generación en todos los programas indicados pueden generar rutinas.",
};

const insufficientExercises: ApiErrorDoc = {
    status: 422,
    code: "INSUFFICIENT_EXERCISES",
    message: "No hay suficientes ejercicios disponibles para generar la rutina: se pidieron 12 y solo hay 10.",
    description:
        "El banco de ejercicios no contiene suficientes ejercicios únicos para satisfacer `exerciseCount`.",
};

const invalidRoutineData: ApiErrorDoc = {
    status: 400,
    code: "INVALID_ROUTINE_DATA",
    message: "Las proporciones por tipo deben sumar 100 (o 1).",
    description: "Los parámetros de generación no cumplen las reglas de negocio.",
};

const insufficientMuscleCoverage: ApiErrorDoc = {
    status: 422,
    code: "INSUFFICIENT_MUSCLE_COVERAGE",
    message:
        'Los ejercicios cubren 4 de 6 grupos musculares del programa "Hipertrofia inicial". Se requiere al menos el 70% (5 grupos). Envía force=true para guardar la rutina de todos modos.',
    description:
        "La selección manual no cubre al menos el 70% de los grupos musculares de alguno de los programas. Con `force: true` la rutina se guarda igualmente.",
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
        "El actor debe tener rol HEAD_TRAINER. Para consultar las pendientes, además debe tener permiso de validar en todos los programas a los que pertenece cada rutina.",
};

const acceptValidationAccessDenied: ApiErrorDoc = {
    status: 403,
    code: "VALIDATION_ACCESS_DENIED",
    message: "No tienes permiso de aceptar rutinas.",
    description:
        "Sin rol HEAD_TRAINER el mensaje es «No tienes permiso de aceptar rutinas.». Si es HEAD_TRAINER pero no tiene permiso de validar en todos los programas de la rutina, el mensaje es «No tienes permiso para validar la rutina 42.».",
};

const rejectValidationAccessDenied: ApiErrorDoc = {
    status: 403,
    code: "VALIDATION_ACCESS_DENIED",
    message: "No tienes permiso de rechazar rutinas.",
    description:
        "Sin rol HEAD_TRAINER el mensaje es «No tienes permiso de rechazar rutinas.». Si es HEAD_TRAINER pero no tiene permiso de validar en todos los programas de la rutina, el mensaje es «No tienes permiso para validar la rutina 42.».",
};

const routineAlreadyAccepted: ApiErrorDoc = {
    status: 409,
    code: "ROUTINE_ALREADY_ACCEPTED",
    message: "La rutina 42 ya fue aceptada.",
    description:
        "La rutina ya tiene una validación registrada con resultado aprobado y no puede volver a validarse. El mensaje real incluye el identificador de la rutina.",
};

const routineAcceptedCannotEdit: ApiErrorDoc = {
    status: 409,
    code: "ROUTINE_ALREADY_ACCEPTED",
    message: "La rutina 42 ya fue aceptada.",
    description:
        "Solo las rutinas pendientes o rechazadas pueden modificarse. Una rutina aprobada ya fue validada y no admite cambios. El mensaje real incluye el identificador de la rutina.",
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

const routineStructureNotFound: ApiErrorDoc = {
    status: 409,
    code: "ROUTINE_STRUCTURE_NOT_FOUND",
    message:
        "La rutina con id 42 no tiene estructura registrada y no puede aprobarse.",
    description:
        "La rutina existe en PostgreSQL pero no tiene su documento correspondiente en MongoDB. Sin estructura no puede aprobarse; ejecuta la reconciliación o corrige la estructura antes de validarla.",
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


const trainerAccessDenied: ApiErrorDoc = {
    status: 403,
    code: "TRAINER_ACCESS_DENIED",
    message: "El usuario no tiene permiso para consultar esa información del entrenador.",
    description:
        "Los entrenadores y jefes de sala pueden listar entrenadores, pero los programas de un entrenador solo los ve un ADMIN o el propio entrenador. Los clientes no tienen acceso.",
};

const clientAccessDenied: ApiErrorDoc = {
    status: 403,
    code: "CLIENT_ACCESS_DENIED",
    message: "El usuario no tiene permiso para esta operación sobre clientes.",
    description:
        "Listar clientes está permitido a ADMIN, TRAINER y HEAD_TRAINER. Las inscripciones de un cliente las ve un ADMIN, el propio cliente o un entrenador (solo sus programas). Cambiar el estado de una inscripción es exclusivo de ADMIN; un CLIENT solo puede solicitar la baja o la reasignación de la suya.",
};

const enrollmentNotFound: ApiErrorDoc = {
    status: 404,
    code: "ENROLLMENT_NOT_FOUND",
    message: "El cliente con id 12 no está inscrito en el programa con id 1.",
    description: "El cliente existe pero no tiene inscripción en ese programa.",
};

const enrollmentRequestAccessDenied: ApiErrorDoc = {
    status: 403,
    code: "ENROLLMENT_REQUEST_ACCESS_DENIED",
    message: "No tienes permiso para esta operación sobre solicitudes de inscripción.",
    description:
        "Solo un CLIENT puede crear su propia solicitud. Intentar crearla para otro cliente o con otro rol devuelve este error.",
};

const enrollmentRequestAlreadyExists: ApiErrorDoc = {
    status: 409,
    code: "ENROLLMENT_REQUEST_ALREADY_EXISTS",
    message: "El cliente 12 ya tiene una solicitud pendiente para el programa 1.",
    description:
        "El par cliente-programa es único: no puede existir más de una solicitud pendiente para la misma inscripción.",
};

const enrollmentRequestNotFound: ApiErrorDoc = {
    status: 404,
    code: "ENROLLMENT_REQUEST_NOT_FOUND",
    message: "No existe la solicitud de inscripción con id 5.",
    description:
        "La solicitud indicada no existe o ya fue aceptada o rechazada.",
};

const enrollmentRequestStateNotAllowed: ApiErrorDoc = {
    status: 422,
    code: "ENROLLMENT_REQUEST_STATE_NOT_ALLOWED",
    message:
        'Un cliente no puede solicitar el estado "Completado" de su inscripción.',
    description:
        'Un cliente solo puede solicitar la baja ("Inactivo") o la reasignación ("Activo") de su propia inscripción.',
};

const routineAssignmentNotAllowed: ApiErrorDoc = {
    status: 403,
    code: "ROUTINE_ASSIGNMENT_NOT_ALLOWED",
    message: "Un CLIENT no tiene permiso para gestionar asignaciones de rutinas.",
    description:
        "Solo ADMIN, TRAINER y HEAD_TRAINER pueden asignar rutinas o cambiar el estado de una asignación, y además deben tener acceso a la rutina.",
};

const routineNotApproved: ApiErrorDoc = {
    status: 409,
    code: "ROUTINE_NOT_APPROVED",
    message: "La rutina 42 no está aprobada, solo se pueden asignar rutinas aprobadas.",
    description: "La rutina está pendiente de validación o fue rechazada.",
};

const clientInactive: ApiErrorDoc = {
    status: 409,
    code: "CLIENT_INACTIVE",
    message: "El cliente 12 no tiene la cuenta activa.",
    description: "No se pueden asignar rutinas a un cliente con la cuenta desactivada.",
};

const routineAlreadyAssigned: ApiErrorDoc = {
    status: 409,
    code: "ROUTINE_ALREADY_ASSIGNED",
    message: "La rutina 42 ya está asignada al cliente 12.",
    description: "El cliente ya tiene esa rutina asignada (en cualquier estado). No se permiten asignaciones duplicadas.",
};

const routineAssignmentNotFound: ApiErrorDoc = {
    status: 404,
    code: "ROUTINE_ASSIGNMENT_NOT_FOUND",
    message: "La rutina 42 no está asignada al cliente 12.",
    description: "El cliente existe, pero esa rutina no figura entre sus asignaciones.",
};

const clientRoutinesAccessDenied: ApiErrorDoc = {
    status: 403,
    code: "CLIENT_ROUTINES_ACCESS_DENIED",
    message: "Un CLIENT no tiene permiso para consultar las rutinas asignadas a un cliente.",
    description: "Solo ADMIN, TRAINER y HEAD_TRAINER. Un cliente consulta las suyas con GET /api/routines.",
};

const routineAssignmentRequestAccessDenied: ApiErrorDoc = {
    status: 403,
    code: "ROUTINE_ASSIGNMENT_REQUEST_ACCESS_DENIED",
    message:
        "No tienes permiso para esta operación sobre solicitudes de asignación de rutinas.",
    description:
        "Solo un CLIENT puede crear su propia solicitud. Intentar crearla para otro cliente o con otro rol devuelve este error.",
};

const routineAssignmentRequestAlreadyExists: ApiErrorDoc = {
    status: 409,
    code: "ROUTINE_ASSIGNMENT_REQUEST_ALREADY_EXISTS",
    message:
        "El cliente 12 ya tiene una solicitud pendiente para la rutina 42.",
    description:
        "El par cliente-rutina es único: no puede existir más de una solicitud pendiente para la misma asignación.",
};

const routineAssignmentRequestNotFound: ApiErrorDoc = {
    status: 404,
    code: "ROUTINE_ASSIGNMENT_REQUEST_NOT_FOUND",
    message: "No existe la solicitud de asignación con id 5.",
    description:
        "La solicitud indicada no existe, ya fue aceptada o rechazada, o el actor no tiene alcance sobre ella.",
};

const routineNotSharedWithClient: ApiErrorDoc = {
    status: 409,
    code: "ROUTINE_NOT_SHARED_WITH_CLIENT",
    message:
        "La rutina 42 no pertenece a ningún programa en el que esté inscrito el cliente 12.",
    description:
        "El cliente solo puede solicitar rutinas que pertenezcan al menos a uno de sus programas.",
};

const routineAssignmentPermissionDenied: ApiErrorDoc = {
    status: 403,
    code: "ROUTINE_ASSIGNMENT_PERMISSION_DENIED",
    message:
        "No tienes permiso en todos los programas que comparten el cliente 12 y la rutina 42.",
    description:
        "Para que un TRAINER o HEAD_TRAINER acepte una solicitud debe poder generar o validar rutinas en TODOS los programas compartidos por el cliente y la rutina.",
};

const sessionAccessDenied: ApiErrorDoc = {
    status: 403,
    code: "SESSION_ACCESS_DENIED",
    message: "No tienes permiso para realizar esta acción sobre las sesiones de entrenamiento.",
    description:
        "Solo los clientes pueden registrar sesiones; al consultar, cada cliente solo ve sus sesiones y los entrenadores/jefes de sala solo ven las de sus programas.",
};

const sessionNotFound: ApiErrorDoc = {
    status: 404,
    code: "SESSION_NOT_FOUND",
    message: "No existe la sesión de entrenamiento con id 12.",
    description: "El identificador de la sesión solicitada no existe.",
};

const sessionRoutineNotActive: ApiErrorDoc = {
    status: 409,
    code: "ROUTINE_ASSIGNMENT_NOT_ACTIVE",
    message: "La rutina 1 no está asignada en estado Activo para registrar una sesión.",
    description: "La rutina debe estar asignada al cliente en estado `Activo`.",
};

const invalidSessionData: ApiErrorDoc = {
    status: 400,
    code: "INVALID_SESSION_DATA",
    message: "La fecha de ejecución de la sesión no puede ser futura.",
    description:
        "Los datos no cumplen las reglas de consistencia: fecha no futura, al menos un ejercicio ejecutado, ejercicios pertenecientes a la rutina y sin identificadores duplicados.",
};

const routineComparisonNotAllowed: ApiErrorDoc = {
    status: 403,
    code: "ROUTINE_COMPARISON_NOT_ALLOWED",
    message: "Un CLIENT no tiene permiso para comparar rutinas.",
    description: "Solo ADMIN, TRAINER y HEAD_TRAINER pueden comparar rutinas, y deben tener acceso a todas las comparadas.",
};

const validatorRoutinesAccessDenied: ApiErrorDoc = {
    status: 403,
    code: "VALIDATION_ACCESS_DENIED",
    message: "No tienes permiso de consultar las rutinas validadas por este revisor.",
    description: "Solo el ADMIN (cualquier revisor) o el propio HEAD_TRAINER (solo las suyas).",
};

const validatorNotFound: ApiErrorDoc = {
    status: 404,
    code: "VALIDATOR_NOT_FOUND",
    message: "No existe el revisor con id 99.",
    description: "El id no corresponde a un jefe de sala.",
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

// Errores de sesión que comparten las rutas de solicitudes de inscripción.
const enrollmentRequestSessionErrors: readonly ApiErrorDoc[] = [
    authenticationRequiredDoc,
    invalidToken,
    inactiveUser,
    userDeleted,
];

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

const pageJsonProperties = {
    page: { type: "integer", minimum: 1 },
    limit: { type: "integer", minimum: 1 },
    total: { type: "integer", minimum: 0 },
    totalPages: { type: "integer", minimum: 0 },
} as const;

const trainerPermissionJsonSchema = {
    type: "object",
    required: ["canGenerate", "canValidate"],
    properties: { canGenerate: { type: "boolean" }, canValidate: { type: "boolean" } },
} as const;

const trainerSummaryJsonSchema = {
    type: "object",
    required: [
        "trainerId", "name", "email", "phone", "specialty", "isHeadTrainer",
        "active", "registerDate", "programsCount", "programPermissions",
    ],
    properties: {
        trainerId: { type: "integer", minimum: 1 },
        name: { type: "string" },
        email: { type: ["string", "null"], description: "Solo visible para ADMIN." },
        phone: { type: ["string", "null"], description: "Solo visible para ADMIN." },
        specialty: { type: "string" },
        isHeadTrainer: { type: "boolean" },
        active: { type: "boolean" },
        registerDate: { type: "string", format: "date-time" },
        programsCount: { type: "integer", minimum: 0, description: "Programas en los que puede generar o validar." },
        programPermissions: {
            description: "Permisos sobre el programa filtrado con `programId`; null si no se filtró por programa.",
            oneOf: [trainerPermissionJsonSchema, { type: "null" }],
        },
    },
} as const;

const clientSummaryJsonSchema = {
    type: "object",
    required: [
        "clientId", "name", "email", "phone", "age", "gender", "location", "active",
        "registerDate", "enrolledProgramsCount", "activeProgramsCount", "enrollment",
    ],
    properties: {
        clientId: { type: "integer", minimum: 1 },
        name: { type: "string" },
        email: { type: ["string", "null"], description: "Solo visible para ADMIN." },
        phone: { type: ["string", "null"], description: "Solo visible para ADMIN." },
        age: { type: "integer", minimum: 0 },
        gender: { type: "string", enum: ["MASCULINO", "FEMENINO", "OTRO"] },
        location: {
            type: "object",
            required: ["locationId", "name"],
            properties: { locationId: { type: "integer", minimum: 1 }, name: { type: "string" } },
        },
        active: { type: "boolean" },
        registerDate: { type: "string", format: "date-time" },
        enrolledProgramsCount: { type: "integer", minimum: 0, description: "Inscripciones visibles para quien consulta." },
        activeProgramsCount: { type: "integer", minimum: 0 },
        enrollment: {
            description: "Inscripción en el programa filtrado con `programId`; null si no se filtró por programa.",
            oneOf: [
                {
                    type: "object",
                    required: ["programId", "state", "registrationDate"],
                    properties: {
                        programId: { type: "integer", minimum: 1 },
                        state: { type: "string", enum: ["Activo", "Inactivo", "Completado"] },
                        registrationDate: { type: "string", format: "date-time" },
                    },
                },
                { type: "null" },
            ],
        },
    },
} as const;

const clientEnrollmentJsonSchema = {
    type: "object",
    required: ["programId", "programName", "programObjective", "programActive", "state", "registrationDate"],
    properties: {
        programId: { type: "integer", minimum: 1 },
        programName: { type: "string" },
        programObjective: { type: "string" },
        programActive: { type: "boolean" },
        state: { type: "string", enum: ["Activo", "Inactivo", "Completado"] },
        registrationDate: { type: "string", format: "date-time" },
    },
} as const;

const clientEnrollmentExample = {
    programId: 1,
    programName: "Hipertrofia inicial",
    programObjective: "Aumentar fuerza y masa muscular con progresión gradual",
    programActive: true,
    state: "Activo",
    registrationDate: "2026-11-16T00:00:00.000Z",
};

const adjustmentRequestAccessDenied: ApiErrorDoc = {
    status: 403,
    code: "ADJUSTMENT_REQUEST_ACCESS_DENIED",
    message: "No tienes permiso para realizar esta acción sobre la solicitud de ajuste.",
    description: "Solo un CLIENT crea solicitudes; para consultar o cambiar estado se verifica rol y alcance sobre la solicitud.",
};

const adjustmentRequestNotFound: ApiErrorDoc = {
    status: 404,
    code: "ADJUSTMENT_REQUEST_NOT_FOUND",
    message: "No existe la solicitud de ajuste con id 1.",
    description: "El identificador no corresponde a ninguna solicitud de ajuste.",
};

const adjustmentRequestAlreadyExists: ApiErrorDoc = {
    status: 409,
    code: "ADJUSTMENT_REQUEST_ALREADY_EXISTS",
    message: "Ya existe una solicitud de ajuste abierta para la rutina 1.",
    description: "El cliente ya tiene una solicitud en estado Pendiente o En revisión para esa rutina.",
};

const adjustmentRequestInvalidTransition: ApiErrorDoc = {
    status: 409,
    code: "ADJUSTMENT_REQUEST_INVALID_STATE_TRANSITION",
    message: "No se puede cambiar una solicitud de ajuste de estado \"Aplicado\" a \"Cancelada\".",
    description: "La transición de estado solicitada no es válida para el estado actual.",
};

const routineAssignmentNotActive: ApiErrorDoc = {
    status: 409,
    code: "ROUTINE_ASSIGNMENT_NOT_ACTIVE",
    message: "La rutina 1 no está asignada en estado Activo para solicitar un ajuste.",
    description: "Solo se pueden solicitar ajustes sobre rutinas asignadas al cliente en estado Activo.",
};

const trainerInactive: ApiErrorDoc = {
    status: 409,
    code: "TRAINER_INACTIVE",
    message: "El entrenador 7 no tiene la cuenta activa.",
    description: "No se puede asignar una solicitud de ajuste a un entrenador desactivado.",
};

const trainerNotEligibleForRoutine: ApiErrorDoc = {
    status: 422,
    code: "TRAINER_NOT_ELIGIBLE_FOR_ROUTINE",
    message: "El entrenador 8 no tiene permisos en ninguno de los programas de la rutina 1.",
    description: "El entrenador elegido debe tener permiso de generación (o validación si es jefe de sala) en al menos un programa de la rutina.",
};

const sameRoutineAdjustment: ApiErrorDoc = {
    status: 422,
    code: "SAME_ROUTINE_ADJUSTMENT",
    message: "La nueva rutina no puede ser la misma rutina original (1).",
    description: "Al aplicar un ajuste, `newRoutineId` debe ser distinto de `routineId`.",
};

const adjustmentTrainerOptionJsonSchema = {
    type: "object",
    required: ["trainerId", "name", "specialty", "isHeadTrainer"],
    properties: {
        trainerId: { type: "integer", minimum: 1 },
        name: { type: "string" },
        specialty: { type: "string" },
        isHeadTrainer: { type: "boolean" },
    },
} as const;

const adjustmentRequestJsonSchema = {
    type: "object",
    required: [
        "id",
        "clientId",
        "clientName",
        "trainerId",
        "trainerName",
        "routineId",
        "routineName",
        "reason",
        "result",
        "state",
        "date",
        "resolvedAt",
         ],
    properties: {
        id: { type: "integer", minimum: 1 },
        clientId: { type: "integer", minimum: 1 },
        clientName: { type: "string" },
        trainerId: { type: "integer", minimum: 1 },
        trainerName: { type: "string" },
        routineId: { type: "integer", minimum: 1 },
        routineName: { type: "string" },
        reason: { type: ["string", "null"] },
        result: {
            type: ["string", "null"],
            description: "En `Aplicado` toma el formato `id_viejo->id_nuevo`; en `Rechazado` puede contener el motivo del rechazo.",
        },
        state: { type: "string", enum: ADJUSTMENT_REQUEST_STATES },
        date: { type: "string", format: "date-time" },
        resolvedAt: { type: ["string", "null"], format: "date-time" },
    },
} as const;

const adjustmentRequestExample = {
    id: 2,
    clientId: 9,
    clientName: "Light Yagami",
    trainerId: 7,
    trainerName: "Anthony Stark",
    routineId: 1,
    routineName: "Fuerza cuerpo completo",
    reason: "Siento demasiada carga en el último circuito",
    result: null,
    state: "Pendiente",
    date: "2026-12-11T00:00:00.000Z",
    resolvedAt: null,
};
const enrollmentRequestJsonSchema = {
    type: "object",
    required: [
        "id",
        "clientId",
        "clientName",
        "programId",
        "programName",
        "date",
        "type",
    ],
    properties: {
        id: { type: "integer", minimum: 1 },
        clientId: { type: "integer", minimum: 1 },
        clientName: { type: "string" },
        programId: { type: "integer", minimum: 1 },
        programName: { type: "string" },
        date: {
            type: "string",
            format: "date-time",
            description: "Fecha en que se realizó la solicitud.",
        },
        type: {
            type: "string",
            enum: ["ASIGNAR", "REASIGNAR", "DESASIGNAR"],
            description:
                "ASIGNAR: inscripción nueva; REASIGNAR: reincorporación a un programa; DESASIGNAR: baja del programa.",
        },
    },
} as const;

const enrollmentRequestExample = {
    id: 1,
    clientId: 9,
    clientName: "Light Yagami",
    programId: 1,
    programName: "Hipertrofia inicial",
    date: "2026-12-10T00:00:00.000Z",
    type: "ASIGNAR",
};

const routineAssignmentRequestJsonSchema = {
    type: "object",
    required: [
        "id",
        "clientId",
        "clientName",
        "routineId",
        "routineName",
        "date",
        "type",
    ],
    properties: {
        id: { type: "integer", minimum: 1 },
        clientId: { type: "integer", minimum: 1 },
        clientName: { type: "string" },
        routineId: { type: "integer", minimum: 1 },
        routineName: { type: "string" },
        date: {
            type: "string",
            format: "date-time",
            description: "Fecha en que se realizó la solicitud.",
        },
        type: {
            type: "string",
            enum: ["ASIGNAR", "REASIGNAR", "DESASIGNAR"],
            description:
                "ASIGNAR: asignación nueva; REASIGNAR: reincorporación a una rutina; DESASIGNAR: baja de la rutina.",
        },
    },
} as const;

const routineAssignmentRequestExample = {
    id: 1,
    clientId: 9,
    clientName: "Light Yagami",
    routineId: 2,
    routineName: "Resistencia básica",
    date: "2026-12-11T00:00:00.000Z",
    type: "ASIGNAR",
};

const trainingSessionJsonSchema = {
    type: "object",
    required: [
        "id",
        "clientId",
        "clientName",
        "routineId",
        "routineName",
        "programs",
        "date",
        "durationMinutes",
        "observations",
        "exercises",
        "executedExercisesCount",
        "completedExercisesCount",
        "totalRoutineExercises",
        "completionRate",
    ],
    properties: {
        id: { type: "integer", minimum: 1 },
        clientId: { type: "integer", minimum: 1 },
        clientName: { type: "string" },
        routineId: { type: "integer", minimum: 1 },
        routineName: { type: "string" },
        programs: {
            type: "array",
            items: {
                type: "object",
                required: ["id", "name"],
                properties: {
                    id: { type: "integer", minimum: 1 },
                    name: { type: "string" },
                },
            },
        },
        date: { type: "string", format: "date-time" },
        durationMinutes: { type: "integer", minimum: 1, maximum: 1439 },
        observations: { type: ["string", "null"] },
        exercises: {
            type: "array",
            items: {
                type: "object",
                required: ["exerciseId", "exerciseName", "completed", "notes"],
                properties: {
                    exerciseId: { type: "integer", minimum: 1 },
                    exerciseName: { type: "string" },
                    completed: { type: "boolean" },
                    notes: { type: ["string", "null"] },
                },
            },
        },
        executedExercisesCount: { type: "integer", minimum: 0 },
        completedExercisesCount: { type: "integer", minimum: 0 },
        totalRoutineExercises: { type: "integer", minimum: 0 },
        completionRate: { type: "number", minimum: 0, maximum: 100 },
    },
} as const;

const trainingSessionExample = {
    id: 1,
    clientId: 9,
    clientName: "Light Yagami",
    routineId: 1,
    routineName: "Fuerza cuerpo completo",
    programs: [
        { id: 1, name: "Hipertrofia inicial" },
        { id: 2, name: "Resistencia general" },
    ],
    date: "2026-10-15T00:00:00.000Z",
    durationMinutes: 75,
    observations: "Primera sesión de la rutina; técnica correcta en press de banca",
    exercises: [
        {
            exerciseId: 1,
            exerciseName: "Press de banca",
            completed: true,
            notes: "Técnica correcta en press de banca",
        },
        {
            exerciseId: 4,
            exerciseName: "Curl de bíceps",
            completed: false,
            notes: "Fatiga en la última serie",
        },
    ],
    executedExercisesCount: 4,
    completedExercisesCount: 3,
    totalRoutineExercises: 5,
    completionRate: 60,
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
        description: "Realiza el borrado lógico del usuario: conserva su identificador para las relaciones, anonimiza los datos personales y bloquea su sesión. Si es un cliente, también se eliminan sus solicitudes pendientes de inscripción y de asignación de rutinas. Se conserva siempre al menos un administrador activo.",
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
        description: "Desactiva la cuenta sin anonimizar ni eliminar sus datos. La cuenta ya no puede iniciar sesión; si es un cliente, también se eliminan sus solicitudes pendientes de inscripción y de asignación de rutinas. Se conserva siempre al menos un administrador activo.",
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
        method: "post",
        path: "/api/routines",
        controller: "generateRoutine",
        summary: "Generar rutina automáticamente",
        description:
            "Genera y persiste una rutina en PostgreSQL y su estructura de bloques en MongoDB. Selecciona ejercicios automáticamente desde el banco según programas, grupos musculares, proporciones e intensidad, pudiendo ejecutarse sin preseleccionar ejercicios (`exercises` opcional).",
        tag: "Rutinas",
        auth: "required",
        requestSchema: generateRoutineBodySchema,
        success: {
            status: 201,
            description: "Rutina generada.",
            schema: { $ref: "#/components/schemas/RoutineDetailsResponse" },
            example: {
                routine: {
                    id: 4,
                    name: "Rutina · Hipertrofia inicial",
                    date: "2026-12-10T00:00:00.000Z",
                    idCreator: 6,
                    creatorName: "Satoru Gojo",
                    parameters: {
                        strength: 0.5,
                        cardio: 0.25,
                        flexibility: 0.25,
                        exercisesNumber: 4,
                    },
                    programNames: ["Hipertrofia inicial"],
                    assignedClientsCount: 0,
                    creatorSpecialty: "Fuerza e hipertrofia",
                    validation: {
                        status: "Pendiente",
                        validatorId: null,
                        validatorName: null,
                        date: null,
                        observations: null,
                    },
                    blocks: [
                        {
                            type: "Calentamiento",
                            order: 1,
                            duration: 5,
                            repetitions: null,
                            rest: null,
                            exercises: [
                                {
                                    exerciseId: 8,
                                    exerciseName: "Estiramiento de isquiotibiales",
                                    order: 1,
                                    sets: 2,
                                    repetitions: null,
                                    time: 30,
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
            invalidRoutineData,
            authenticationRequiredDoc,
            invalidToken,
            inactiveUser,
            userDeleted,
            routineGenerationForbidden,
            programNotFound,
            programInactive,
            muscleGroupNotFound,
            exerciseNotFound,
            insufficientExercises,
            ...commonErrors,
        ],
    },
    {
        method: "post",
        path: "/api/routines/manual",
        controller: "createManualRoutine",
        summary: "Crear rutina manualmente",
        description:
            "Crea una rutina indicando a mano el nombre, los programas, los ejercicios y la estructura de bloques. Solo TRAINER o HEAD_TRAINER con permiso de generación en todos los programas. Los parámetros de generación (proporciones por tipo y cantidad de ejercicios) se calculan a partir de los ejercicios seleccionados. Si la selección no cubre al menos el 70% de los grupos musculares de algún programa, la petición falla con 422 salvo que se envíe `force: true`. Los ejercicios de la estructura deben coincidir exactamente con `exerciseIds`. Se guarda en PostgreSQL y MongoDB de forma compensada: si falla MongoDB se elimina la rutina relacional y el documento documental.",
        tag: "Rutinas",
        auth: "required",
        requestSchema: manualRoutineBodySchema,
        success: {
            status: 201,
            description: "Rutina creada.",
            schema: { $ref: "#/components/schemas/RoutineDetailsResponse" },
            example: {
                routine: {
                    id: 5,
                    name: "Rutina manual de fuerza",
                    date: "2026-12-11T00:00:00.000Z",
                    idCreator: 6,
                    creatorName: "Satoru Gojo",
                    parameters: {
                        strength: 0.67,
                        cardio: 0.33,
                        flexibility: 0,
                        exercisesNumber: 3,
                    },
                    programNames: ["Hipertrofia inicial"],
                    assignedClientsCount: 0,
                    creatorSpecialty: "Fuerza e hipertrofia",
                    validation: {
                        status: "Pendiente",
                        validatorId: null,
                        validatorName: null,
                        date: null,
                        observations: null,
                    },
                    blocks: [
                        {
                            type: "Serie",
                            order: 1,
                            duration: null,
                            repetitions: null,
                            rest: 2,
                            exercises: [
                                {
                                    exerciseId: 1,
                                    exerciseName: "Press de banca",
                                    order: 1,
                                    sets: 4,
                                    repetitions: 8,
                                    time: null,
                                    intensity: "Alto",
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
            invalidRoutineData,
            authenticationRequiredDoc,
            invalidToken,
            inactiveUser,
            userDeleted,
            routineGenerationForbidden,
            programNotFound,
            programInactive,
            exerciseNotFound,
            insufficientMuscleCoverage,
            ...commonErrors,
        ],
    },
    {
        method: "put",
        path: "/api/routines/:id",
        controller: "updateManualRoutine",
        summary: "Modificar rutina manualmente",
        description:
            "Reemplaza manualmente el nombre, los programas, los ejercicios y la estructura de una rutina existente. Solo el usuario que creó la rutina puede modificarla, y debe ser TRAINER o HEAD_TRAINER con permiso de generación en todos los programas actuales y en los nuevos. Solo se pueden modificar rutinas pendientes o rechazadas; una rutina ya aprobada responde 409. Los parámetros de generación se recalculan a partir de los ejercicios seleccionados. Si la selección no cubre al menos el 70% de los grupos musculares de algún programa, la petición falla con 422 salvo que se envíe `force: true`. La actualización es compensada entre PostgreSQL y MongoDB: si falla la estructura documental se restaura la rutina relacional y su estructura anterior.",
        tag: "Rutinas",
        auth: "required",
        paramDescription: "Identificador entero positivo de la rutina.",
        requestSchema: manualRoutineBodySchema,
        success: {
            status: 200,
            description: "Rutina modificada.",
            schema: { $ref: "#/components/schemas/RoutineDetailsResponse" },
            example: {
                routine: {
                    id: 5,
                    name: "Rutina manual actualizada",
                    date: "2026-12-11T00:00:00.000Z",
                    idCreator: 6,
                    creatorName: "Satoru Gojo",
                    parameters: {
                        strength: 0.67,
                        cardio: 0.33,
                        flexibility: 0,
                        exercisesNumber: 3,
                    },
                    programNames: ["Hipertrofia inicial"],
                    assignedClientsCount: 0,
                    creatorSpecialty: "Fuerza e hipertrofia",
                    validation: {
                        status: "Pendiente",
                        validatorId: null,
                        validatorName: null,
                        date: null,
                        observations: null,
                    },
                    blocks: [
                        {
                            type: "Serie",
                            order: 1,
                            duration: null,
                            repetitions: null,
                            rest: 2,
                            exercises: [
                                {
                                    exerciseId: 1,
                                    exerciseName: "Press de banca",
                                    order: 1,
                                    sets: 4,
                                    repetitions: 8,
                                    time: null,
                                    intensity: "Alto",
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
            invalidRoutineData,
            authenticationRequiredDoc,
            invalidToken,
            inactiveUser,
            userDeleted,
            routineNotFound,
            routineAccessDenied,
            routineGenerationForbidden,
            programNotFound,
            programInactive,
            exerciseNotFound,
            insufficientMuscleCoverage,
            routineAcceptedCannotEdit,
            ...commonErrors,
        ],
    },
    {
        method: "post",
        path: "/api/routines/:id/regenerate",
        controller: "regenerateRoutine",
        summary: "Regenerar rutina automáticamente",
        description:
            "Vuelve a generar una rutina existente con el generador automático: reemplaza sus ejercicios, recalcula los parámetros y reescribe la estructura de bloques en MongoDB. El cuerpo usa los mismos parámetros que la generación (`programIds`, `muscleGroupIds`, `exerciseCount`, `typeProportions`, `intensity`, `exercises`), por lo que también permite cambiar el nombre y los programas. Solo el usuario que creó la rutina puede regenerarla, y debe ser TRAINER o HEAD_TRAINER con permiso de generación en todos los programas actuales y en los nuevos. No se puede regenerar una rutina aprobada (409); las pendientes y rechazadas sí, y si estaba rechazada vuelve a quedar pendiente de validación. La actualización es compensada entre PostgreSQL y MongoDB: si falla la estructura documental se restauran la rutina relacional y su estructura anterior.",
        tag: "Rutinas",
        auth: "required",
        paramDescription: "Identificador entero positivo de la rutina.",
        requestSchema: generateRoutineBodySchema,
        success: {
            status: 200,
            description: "Rutina regenerada.",
            schema: { $ref: "#/components/schemas/RoutineDetailsResponse" },
            example: {
                routine: {
                    id: 5,
                    name: "Rutina regenerada de fuerza",
                    date: "2026-12-11T00:00:00.000Z",
                    idCreator: 6,
                    creatorName: "Satoru Gojo",
                    parameters: {
                        strength: 0.5,
                        cardio: 0.25,
                        flexibility: 0.25,
                        exercisesNumber: 4,
                    },
                    programNames: ["Hipertrofia inicial"],
                    assignedClientsCount: 0,
                    creatorSpecialty: "Fuerza e hipertrofia",
                    validation: {
                        status: "Pendiente",
                        validatorId: null,
                        validatorName: null,
                        date: null,
                        observations: null,
                    },
                    blocks: [
                        {
                            type: "Calentamiento",
                            order: 1,
                            duration: 5,
                            repetitions: null,
                            rest: null,
                            exercises: [],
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
            invalidRoutineData,
            authenticationRequiredDoc,
            invalidToken,
            inactiveUser,
            userDeleted,
            routineNotFound,
            routineAccessDenied,
            routineGenerationForbidden,
            programNotFound,
            programInactive,
            exerciseNotFound,
            muscleGroupNotFound,
            insufficientExercises,
            routineAcceptedCannotEdit,
            ...commonErrors,
        ],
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
        path: "/api/routines/comparison",
        controller: "compareRoutines",
        summary: "Comparar rutinas",
        description:
            "Compara entre 2 y 5 rutinas (por ejemplo, de distintos programas): para cada una devuelve la distribución de sus ejercicios por grupo muscular y por nivel de intensidad, y evalúa cinco criterios de equilibrio (cantidad de ejercicios coherente, proporción por tipo sostenible, cobertura de los grupos musculares de sus programas, reparto sin grupo dominante y carga de intensidad controlada). Cada criterio vale `MET`, `NOT_MET` o `NOT_EVALUABLE`. `comparison` trae las matrices lado a lado y un ranking por criterios cumplidos. Parámetro `ids`: ids de rutina separados por coma, sin repetir. Pueden comparar ADMIN, TRAINER y HEAD_TRAINER con acceso a todas las rutinas pedidas; si una falla, la petición completa falla. Se declara antes de `/api/routines/:id` para que `comparison` no se interprete como un id.",
        tag: "Rutinas",
        auth: "required",
        querySchema: routineComparisonQuerySchema,
        success: {
            status: 200,
            description: "Análisis de cada rutina y comparación entre ellas.",
            schema: {
                type: "object",
                required: ["routines", "comparison"],
                properties: {
                    routines: { type: "array", items: { type: "object" } },
                    comparison: {
                        type: "object",
                        required: ["muscleGroups", "intensities", "balanceRanking"],
                        properties: {
                            muscleGroups: { type: "array", items: { type: "object" } },
                            intensities: { type: "array", items: { type: "object" } },
                            criteria: { type: "array", items: { type: "object" }},
                            balanceRanking: { type: "array", items: { type: "object" } },
                        },
                    },
                },
            },
            example: {
                routines: [
                    {
                        id: 3,
                        name: "Fuerza tren superior",
                        programs: [{ id: 1, name: "Hipertrofia" }],
                        validationStatus: "Aprobada",
                        declaredParameters: { exercisesNumber: 6, strength: 0.67, cardio: 0.17, flexibility: 0.16 },
                        exerciseCount: 6,
                        muscleGroupDistribution: [
                            { muscleGroupId: 1, name: "Pectorales", exercises: 3, percentage: 33.3 },
                            { muscleGroupId: 2, name: "Espalda", exercises: 3, percentage: 33.3 },
                            { muscleGroupId: 4, name: "Hombros", exercises: 3, percentage: 33.4 },
                        ],
                        intensityDistribution: [
                            { intensity: "Bajo", exercises: 1, percentage: 16.7 },
                            { intensity: "Medio", exercises: 3, percentage: 50 },
                            { intensity: "Alto", exercises: 2, percentage: 33.3 },
                        ],
                        typeProportions: [
                            { type: "FUERZA", declaredPercentage: 67, exercisesOfType: 4 },
                            { type: "CARDIO", declaredPercentage: 17, exercisesOfType: 1 },
                            { type: "FLEXIBILIDAD", declaredPercentage: 16, exercisesOfType: 1 },
                        ],
                        criteria: [
                            { code: "EXERCISE_COUNT", name: "Cantidad de ejercicios coherente", status: "MET", message: "Contiene 6 ejercicios, igual que lo declarado." },
                            { code: "TYPE_PROPORTIONS", name: "Proporción por tipo de ejercicio", status: "MET", message: "Los ejercicios incluidos permiten sostener las proporciones de fuerza, cardio y flexibilidad declaradas." },
                            { code: "MUSCLE_COVERAGE", name: "Cobertura de grupos musculares del programa", status: "MET", message: "Cubre los 3 grupos musculares de sus programas." },
                            { code: "MUSCLE_BALANCE", name: "Reparto equilibrado entre grupos musculares", status: "MET", message: "El grupo con más peso (Pectorales) concentra 33.3 %, dentro del máximo de 50 %." },
                            { code: "INTENSITY_BALANCE", name: "Carga de intensidad controlada", status: "MET", message: "33.3 % de los ejercicios son de intensidad alta (máximo 70 %)." },
                        ],
                        balance: { criteriaMet: 5, criteriaEvaluated: 5, balanced: true },
                    },
                ],
                comparison: {
                    muscleGroups: [
                        { muscleGroupId: 1, name: "Pectorales", percentages: [{ routineId: 3, percentage: 33.3 }, { routineId: 5, percentage: 20 }] },
                    ],
                    intensities: [
                        { intensity: "Alto", percentages: [{ routineId: 3, percentage: 33.3 }, { routineId: 5, percentage: 80 }] },
                    ],
                    criteria: [
                        { code: "EXERCISE_COUNT", name: "Cantidad de ejercicios coherente", results: [{ routineId: 3, status: "MET" }, { routineId: 5, status: "NOT_MET" }] },
                    ],
                    balanceRanking: [
                        { routineId: 3, criteriaMet: 5, criteriaEvaluated: 5, balanced: true },
                        { routineId: 5, criteriaMet: 3, criteriaEvaluated: 5, balanced: false },
                    ],
                },
            },
        },
        errors: [
            invalidData,
            authenticationRequiredDoc,
            invalidToken,
            inactiveUser,
            userDeleted,
            routineComparisonNotAllowed,
            routineAccessDenied,
            routineNotFound,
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
        path: "/api/routines/:id/validation-history",
        controller: "getRoutineValidationHistory",
        summary: "Consultar el historial de validación",
        description:
            "Devuelve los eventos de validación de una rutina, del más reciente al más antiguo por defecto. Cada entrada guarda el estado (`Pendiente`, `Aprobada` o `Rechazada`), la fecha, el actor que lo realizó y las observaciones. Filtros opcionales: `state`, `actorId`, `search` (nombre del actor u observaciones) y rango `dateFrom`/`dateTo` (YYYY-MM-DD, ambos inclusive). Ordena con `sortBy` (id del evento, date, state, actorName) y `sortOrder` (asc, desc). Pagina con `page` y `limit` (máximo 100). El ADMIN ve el historial de cualquier rutina; un TRAINER solo el de las rutinas que creó; un HEAD_TRAINER el de las rutinas que creó o en las que participó como validador. El CLIENT no tiene acceso.",
        tag: "Rutinas",
        auth: "required",
        paramDescription: "Identificador entero positivo de la rutina.",
        querySchema: routineValidationHistoryQuerySchema,
        success: {
            status: 200,
            description: "Historial de validación de la rutina.",
            schema: {
                type: "object",
                required: ["routineId", "history", "total", "page", "limit"],
                properties: {
                    routineId: { type: "integer", minimum: 1 },
                    total: { type: "integer", minimum: 0 },
                    page: { type: "integer", minimum: 1 },
                    limit: { type: "integer", minimum: 1 },
                    history: {
                        type: "array",
                        items: {
                            type: "object",
                            required: [
                                "id",
                                "routineId",
                                "state",
                                "date",
                                "actorId",
                                "actorName",
                                "observations",
                            ],
                            properties: {
                                id: { type: "integer", minimum: 1 },
                                routineId: { type: "integer", minimum: 1 },
                                state: {
                                    type: "string",
                                    enum: [
                                        "Pendiente",
                                        "Aprobada",
                                        "Rechazada",
                                    ],
                                },
                                date: {
                                    type: "string",
                                    format: "date-time",
                                },
                                actorId: { type: "integer", minimum: 1 },
                                actorName: { type: "string" },
                                observations: { type: "string" },
                            },
                        },
                    },
                },
            },
            example: {
                routineId: 1,
                total: 2,
                page: 1,
                limit: 20,
                history: [
                    {
                        id: 2,
                        routineId: 1,
                        state: "Aprobada",
                        date: "2026-10-12T00:00:00.000Z",
                        actorId: 6,
                        actorName: "Satoru Gojo",
                        observations:
                            "Rutina revisada; carga inicial adecuada",
                    },
                    {
                        id: 1,
                        routineId: 1,
                        state: "Pendiente",
                        date: "2026-10-10T00:00:00.000Z",
                        actorId: 6,
                        actorName: "Satoru Gojo",
                        observations: "",
                    },
                ],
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
        method: "post",
        path: "/api/routines/:id/assignments",
        controller: "assignRoutine",
        summary: "Asignar una rutina a un cliente",
        description:
            "Asigna una rutina aprobada a un cliente activo con estado inicial `Activo`. La solicitud de asignación es opcional: si existe una pendiente, se consume en la misma transacción. Para TRAINER y HEAD_TRAINER el actor debe poder generar o validar rutinas en todos los programas compartidos por el cliente y la rutina; el ADMIN puede asignar cualquier rutina aprobada. Un cliente no puede tener la misma rutina asignada dos veces.",
        tag: "Rutinas",
        auth: "required",
        paramDescription: "Identificador entero positivo de la rutina.",
        requestSchema: assignRoutineBodySchema,
        success: {
            status: 201,
            description: "Rutina asignada.",
            schema: {
                type: "object",
                required: ["assignment"],
                properties: {
                    assignment: {
                        type: "object",
                        required: ["routineId", "clientId"],
                        properties: {
                            routineId: { type: "integer", minimum: 1 },
                            clientId: { type: "integer", minimum: 1 },
                        },
                    },
                },
            },
            example: { assignment: { routineId: 3, clientId: 11 } },
        },
        errors: [
            invalidData,
            authenticationRequiredDoc,
            invalidToken,
            inactiveUser,
            userDeleted,
            routineAssignmentNotAllowed,
            routineAccessDenied,
            routineNotFound,
            clientNotFound,
            routineNotApproved,
            clientInactive,
            routineAlreadyAssigned,
            routineNotSharedWithClient,
            routineAssignmentPermissionDenied,
            ...commonErrors,
        ],
    },
    {
        method: "patch",
        path: "/api/routines/:id/assignments/:clientId",
        controller: "changeAssignmentState",
        summary: "Cambiar el estado de una asignación (desasignar)",
        description:
            "Cambia el estado de la rutina asignada a un cliente: `Activo`, `Inactivo` o `Completado`. Desasignar es el estado `Inactivo`: la asignación no se borra, para conservar las sesiones ya registradas. Reactivar (`Activo`) exige que el cliente tenga la cuenta activa. Es idempotente: si ya tiene ese estado, responde 200 sin cambios. Pueden hacerlo ADMIN, TRAINER y HEAD_TRAINER con acceso a la rutina. Para asignar por primera vez usa POST /api/routines/:id/assignments.",
        tag: "Rutinas",
        auth: "required",
        paramDescription: "`id`: identificador de la rutina. `clientId`: identificador del cliente.",
        requestSchema: changeAssignmentStateBodySchema,
        success: {
            status: 200,
            description: "Estado de la asignación actualizado.",
            schema: {
                type: "object",
                required: ["assignment"],
                properties: {
                    assignment: {
                        type: "object",
                        required: ["routineId", "clientId", "state"],
                        properties: {
                            routineId: { type: "integer", minimum: 1 },
                            clientId: { type: "integer", minimum: 1 },
                            state: { type: "string", enum: ["Activo", "Inactivo", "Completado"] },
                        },
                    },
                },
            },
            example: { assignment: { routineId: 3, clientId: 11, state: "Inactivo" } },
        },
        errors: [
            invalidData,
            authenticationRequiredDoc,
            invalidToken,
            inactiveUser,
            userDeleted,
            routineAssignmentNotAllowed,
            routineAccessDenied,
            routineNotFound,
            routineAssignmentNotFound,
            clientNotFound,
            clientInactive,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/clients/:id/routines",
        controller: "listClientRoutines",
        summary: "Rutinas asignadas a un cliente",
        description:
            "Devuelve las rutinas asignadas a un cliente, con el estado de cada asignación. Para ADMIN, TRAINER y HEAD_TRAINER: ADMIN ve todas; TRAINER y HEAD_TRAINER solo las rutinas a las que tienen acceso (permiso de generación, o de validación para el jefe de sala). Un cliente ve las suyas con GET /api/routines. Filtro opcional `state` (Activo, Inactivo, Completado). Orden: más recientes primero. No incluye bloques ni consulta MongoDB.",
        tag: "Clientes",
        auth: "required",
        paramDescription: "Identificador entero positivo del cliente.",
        querySchema: clientRoutinesQuerySchema,
        success: {
            status: 200,
            description: "Rutinas asignadas al cliente.",
            schema: {
                type: "object",
                required: ["clientId", "routines"],
                properties: {
                    clientId: { type: "integer", minimum: 1 },
                    routines: {
                        type: "array",
                        items: {
                            allOf: [
                                { $ref: "#/components/schemas/RoutineSummary" },
                                {
                                    type: "object",
                                    required: ["assignmentState"],
                                    properties: {
                                        assignmentState: { type: "string", enum: ["Activo", "Inactivo", "Completado"] },
                                    },
                                },
                            ],
                        },
                    },
                },
            },
            example: {
                clientId: 11,
                routines: [
                    {
                        id: 3,
                        name: "Movilidad general",
                        date: "2026-12-09T00:00:00.000Z",
                        idCreator: 8,
                        creatorName: "Escanor Lion",
                        parameters: { strength: 1, cardio: 2, flexibility: 4, exercisesNumber: 6 },
                        programNames: ["Movilidad y Bienestar"],
                        assignedClientsCount: 2,
                        creatorSpecialty: "Movilidad",
                        validation: {
                            status: "Aprobada",
                            date: "2026-12-10T00:00:00.000Z",
                            validatorId: 6,
                            validatorName: "Satoru Gojo",
                            observations: "Cumple con los requisitos del programa",
                        },
                        assignmentState: "Activo",
                    },
                ],
            },
        },
        errors: [
            invalidData,
            authenticationRequiredDoc,
            invalidToken,
            inactiveUser,
            userDeleted,
            clientRoutinesAccessDenied,
            clientNotFound,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/programs",
        controller: "listPrograms",
        summary: "Listar programas de entrenamiento",
        description:
            "Devuelve los programas visibles según la matriz de acceso: ADMIN ve todos; TRAINER solo aquellos en los que tiene permiso de generación; HEAD_TRAINER aquellos en los que puede generar o validar. Cada programa incluye los permisos del actor sobre él. Acepta `page` (por defecto 1) y `limit` (por defecto 20, máximo 100).",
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
                        permissions: {
                            canGenerate: true,
                            canValidate: true,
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
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/programs/:id/routines",
        controller: "listProgramRoutines",
        summary: "Listar rutinas de un programa",
        description:
            "Devuelve el programa junto con sus rutinas. Aplica la misma matriz de acceso que el listado de programas y acepta filtros, ordenamiento y paginación sobre las rutinas (`page` por defecto 1; `limit` por defecto 20, máximo 100). Para un `CLIENT`, `assignment` decide qué rutinas del programa ve: `assigned` (por defecto, solo las que tiene asignadas), `all` (todas las del programa) o `not_assigned` (solo las que aún no tiene asignadas). Los demás roles ven todas las rutinas y este filtro no les afecta. No consulta MongoDB.",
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
                    permissions: {
                        canGenerate: true,
                        canValidate: true,
                    },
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
        method: "get",
        path: "/api/programs/:id/top-exercises",
        controller: "getProgramTopExercises",
        summary: "Ejercicios más utilizados de un programa",
        description:
            "Devuelve los ejercicios más utilizados en las rutinas finales de un programa, clasificados por nivel de intensidad y por grupo muscular. Una rutina es final cuando pertenece al programa y su validación está aprobada. El uso de un ejercicio es el número de rutinas finales del programa que lo incluyen (cada rutina cuenta una vez); `usagePercentage` es ese número sobre el total de rutinas finales. `exercises` es el ranking general (tabla); `byIntensity` y `byMuscleGroup` clasifican el ranking (un ejercicio con varios grupos aparece en cada uno); `summary` trae los datos para graficar (usos por intensidad y por grupo muscular) y se calcula sobre todo el conjunto filtrado, no solo sobre los `limit` primeros. Filtros opcionales: `intensity`, `muscleGroupId` y `limit` (por defecto 10, máximo 50). Aplica la misma matriz de acceso que `GET /api/programs/:id/routines`. No consulta MongoDB.",
        tag: "Programas",
        auth: "required",
        paramDescription: "Identificador entero positivo del programa.",
        querySchema: programTopExercisesQuerySchema,
        success: {
            status: 200,
            description: "Ranking de ejercicios del programa y datos para gráficos.",
            schema: {
                type: "object",
                required: ["program", "totalFinalRoutines", "exercises", "byIntensity", "byMuscleGroup", "summary"],
                properties: {
                    program: { type: "object" },
                    totalFinalRoutines: { type: "integer", minimum: 0 },
                    exercises: { type: "array", items: { type: "object" } },
                    byIntensity: { type: "array", items: { type: "object" } },
                    byMuscleGroup: { type: "array", items: { type: "object" } },
                    summary: { type: "object" },
                },
            },
            example: {
                program: { programId: 1, name: "Hipertrofia", description: "Ganancia de masa muscular", objective: "Hipertrofia", active: true, routineCount: 6, enrolledClientsCount: 12, attends: true },
                totalFinalRoutines: 4,
                exercises: [
                    { rank: 1, exerciseId: 5, name: "Press de banca", intensity: "ALTA", muscleGroups: [{ id: 1, name: "Pectorales" }], routinesCount: 4, usagePercentage: 100 },
                    { rank: 2, exerciseId: 8, name: "Remo con barra", intensity: "MEDIA", muscleGroups: [{ id: 2, name: "Espalda" }, { id: 1, name: "Pectorales" }], routinesCount: 3, usagePercentage: 75 },
                ],
                byIntensity: [
                    { intensity: "BAJA", distinctExercises: 0, totalUses: 0, exercises: [] },
                    { intensity: "MEDIA", distinctExercises: 1, totalUses: 3, exercises: [{ rank: 1, exerciseId: 8, name: "Remo con barra", intensity: "MEDIA", muscleGroups: [{ id: 2, name: "Espalda" }, { id: 1, name: "Pectorales" }], routinesCount: 3, usagePercentage: 75 }] },
                    { intensity: "ALTA", distinctExercises: 1, totalUses: 4, exercises: [{ rank: 1, exerciseId: 5, name: "Press de banca", intensity: "ALTA", muscleGroups: [{ id: 1, name: "Pectorales" }], routinesCount: 4, usagePercentage: 100 }] },
                ],
                byMuscleGroup: [
                    { muscleGroupId: 1, name: "Pectorales", distinctExercises: 2, totalUses: 7, exercises: [{ rank: 1, exerciseId: 5, name: "Press de banca", intensity: "ALTA", muscleGroups: [{ id: 1, name: "Pectorales" }], routinesCount: 4, usagePercentage: 100 }] },
                ],
                summary: {
                    totalFinalRoutines: 4,
                    distinctExercises: 2,
                    totalUses: 7,
                    usageByIntensity: [
                        { intensity: "BAJA", exercises: 0, uses: 0, percentage: 0 },
                        { intensity: "MEDIA", exercises: 1, uses: 3, percentage: 42.9 },
                        { intensity: "ALTA", exercises: 1, uses: 4, percentage: 57.1 },
                    ],
                    usageByMuscleGroup: [
                        { muscleGroupId: 1, name: "Pectorales", exercises: 2, uses: 7, percentage: 70 },
                        { muscleGroupId: 2, name: "Espalda", exercises: 1, uses: 3, percentage: 30 },
                    ],
                },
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
            "Modifica parcialmente un programa: solo se cambian los campos enviados (al menos uno). Si se envía `muscleGroupIds`, reemplaza todos los grupos anteriores. `active: false` desactiva el programa (no existe borrado físico, para conservar el histórico) y elimina sus solicitudes pendientes de inscripción. Solo ADMIN.",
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
        summary: "Inscribir un cliente en un programa",
        description:
            "Inscribe o actualiza la inscripción de un cliente en el programa indicado en la ruta. El cuerpo indica el `clientId` y opcionalmente el estado final (`Activo`, `Inactivo` o `Completado`). Si no se indica y existe una solicitud pendiente, su tipo decide el estado: `DESASIGNAR` deja la inscripción `Inactivo` y `ASIGNAR`/`REASIGNAR` la deja `Activo`; sin solicitud, el estado por defecto es `Activo`. La solicitud es opcional: si existe se elimina en la misma transacción. Solo ADMIN, y solo un ADMIN puede fijar el estado `Completado`.",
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
            "Devuelve las rutinas pendientes en las que el jefe de sala tiene permiso de validar en todos los programas a los que pertenece la rutina. Solo un HEAD_TRAINER puede consultar este listado. Acepta `page` (por defecto 1) y `limit` (por defecto 20, máximo 100).",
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
        method: "get",
        path: "/api/trainers",
        controller: "listTrainers",
        summary: "Listar entrenadores",
        description:
            "Lista paginada de entrenadores y jefes de sala. ADMIN ve todos; TRAINER y HEAD_TRAINER solo a quienes comparten algún programa con ellos. Filtros: `search` (nombre), `specialty`, `programId` (con permiso en ese programa; combinado con `specialty` da la especialidad por programa), `isHeadTrainer`, `active`, `canGenerate`, `canValidate` (sobre el programa indicado o, sin `programId`, sobre cualquiera). Ordena con `sortBy` (name, specialty, registerDate) y `sortOrder`; `page` por defecto 1, `limit` por defecto 20 (máximo 100). Email y teléfono solo los ve un ADMIN.",
        tag: "Entrenadores",
        auth: "required",
        querySchema: listTrainersQuerySchema,
        success: {
            status: 200,
            description: "Página de entrenadores.",
            schema: {
                type: "object",
                required: ["items", "page", "limit", "total", "totalPages"],
                properties: { items: { type: "array", items: trainerSummaryJsonSchema }, ...pageJsonProperties },
            },
            example: {
                items: [
                    {
                        trainerId: 6,
                        name: "Satoru Gojo",
                        email: "gojo@example.com",
                        phone: "+5355550006",
                        specialty: "Fuerza e hipertrofia",
                        isHeadTrainer: true,
                        active: true,
                        registerDate: "2026-11-01T00:00:00.000Z",
                        programsCount: 2,
                        programPermissions: { canGenerate: true, canValidate: true },
                    },
                ],
                page: 1,
                limit: 20,
                total: 1,
                totalPages: 1,
            },
        },
        errors: [
            invalidData,
            invalidToken,
            inactiveUser,
            userDeleted,
            trainerAccessDenied,
            programAccessDenied,
            programNotFound,
            ...commonErrors,
        ],
    },
    {
        method: "post",
        path: "/api/validation/routines/:id/accept",
        controller: "acceptRoutine",
        summary: "Aceptar una rutina pendiente de validación",
        description:
            "Registra la aceptación de una rutina pendiente. Solo un HEAD_TRAINER con permiso de validar en todos los programas a los que pertenece la rutina puede aceptarla. No se puede aceptar una rutina que ya fue aceptada o rechazada, ni una rutina sin estructura registrada en MongoDB. Devuelve el identificador y nombre de la rutina, la fecha de validación y el identificador y nombre del validador.",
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
            routineStructureNotFound,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/trainers/:id/programs",
        controller: "listTrainerPrograms",
        summary: "Programas de un entrenador",
        description:
            "Devuelve los programas en los que el entrenador puede generar y/o validar rutinas, con sus permisos en cada uno. Lo consultan un ADMIN o el propio entrenador. Filtros opcionales: `canGenerate` y `canValidate`.",
        tag: "Entrenadores",
        auth: "required",
        paramDescription: "Identificador entero positivo del entrenador.",
        querySchema: trainerProgramsQuerySchema,
        success: {
            status: 200,
            description: "Programas del entrenador.",
            schema: {
                type: "object",
                required: ["trainerId", "programs"],
                properties: {
                    trainerId: { type: "integer", minimum: 1 },
                    programs: {
                        type: "array",
                        items: {
                            type: "object",
                            required: ["programId", "name", "objective", "active", "permissions"],
                            properties: {
                                programId: { type: "integer", minimum: 1 },
                                name: { type: "string" },
                                objective: { type: "string" },
                                active: { type: "boolean" },
                                permissions: trainerPermissionJsonSchema,
                            },
                        },
                    },
                },
            },
            example: {
                trainerId: 6,
                programs: [
                    {
                        programId: 1,
                        name: "Hipertrofia inicial",
                        objective: "Aumentar fuerza y masa muscular con progresión gradual",
                        active: true,
                        permissions: { canGenerate: true, canValidate: true },
                    },
                ],
            },
        },
        errors: [
            invalidData,
            invalidToken,
            inactiveUser,
            userDeleted,
            trainerAccessDenied,
            trainerNotFound,
            ...commonErrors,
        ],
    },
    {
        method: "post",
        path: "/api/validation/routines/:id/reject",
        controller: "rejectRoutine",
        summary: "Rechazar una rutina pendiente de validación",
        description:
            "Registra el rechazo de una rutina pendiente con las observaciones indicadas. Solo un HEAD_TRAINER con permiso de validar en todos los programas a los que pertenece la rutina puede rechazarla. No se puede rechazar una rutina que ya fue aceptada o rechazada.",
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
    {
        method: "get",
        path: "/api/validators/:id/routines",
        controller: "listValidatorRoutines",
        summary: "Listar rutinas validadas por un revisor",
        description:
            "Devuelve las validaciones (aprobaciones y rechazos) que hizo un revisor (jefe de sala): rutina, programas, resultado, fecha de validación y observaciones. Cada fila es una validación, así que una rutina rechazada y luego aprobada por el mismo revisor aparece dos veces, cada una con su fecha y observaciones. El ADMIN consulta a cualquier revisor; un HEAD_TRAINER solo las suyas; TRAINER y CLIENT no tienen acceso. Filtros opcionales: `state` (Aprobada o Rechazada) y rango `dateFrom`/`dateTo` (YYYY-MM-DD, ambos inclusive). `sortOrder` ordena por fecha (por defecto desc). Pagina con `page` y `limit` (máximo 100). La respuesta incluye `summary`, con datos listos para graficar (total, aprobadas contra rechazadas y desglose por mes); se calcula sobre TODAS las validaciones que cumplen los filtros, no solo sobre la página.",
        tag: "Validación",
        auth: "required",
        paramDescription: "Identificador entero positivo del revisor (jefe de sala).",
        querySchema: validatorRoutinesQuerySchema,
        success: {
            status: 200,
            description: "Página de validaciones del revisor y su resumen.",
            schema: {
                type: "object",
                required: ["validator", "validations", "total", "page", "limit", "totalPages", "summary"],
                properties: {
                    validator: {
                        type: "object",
                        required: ["id", "name"],
                        properties: {
                            id: { type: "integer", minimum: 1 },
                            name: { type: "string", nullable: true },
                        },
                    },
                    validations: {
                        type: "array",
                        items: {
                            type: "object",
                            required: ["validationId", "routineId", "routineName", "programs", "state", "validationDate", "observations"],
                            properties: {
                                validationId: { type: "integer", minimum: 1 },
                                routineId: { type: "integer", minimum: 1 },
                                routineName: { type: "string" },
                                programs: {
                                    type: "array",
                                    items: {
                                        type: "object",
                                        required: ["id", "name"],
                                        properties: {
                                            id: { type: "integer", minimum: 1 },
                                            name: { type: "string" },
                                        },
                                    },
                                },
                                state: { type: "string", enum: ["Aprobada", "Rechazada"] },
                                validationDate: { type: "string", format: "date-time" },
                                observations: { type: "string" },
                            },
                        },
                    },
                    total: { type: "integer", minimum: 0 },
                    page: { type: "integer", minimum: 1 },
                    limit: { type: "integer", minimum: 1 },
                    totalPages: { type: "integer", minimum: 0 },
                    summary: {
                        type: "object",
                        required: ["total", "approved", "rejected", "byMonth"],
                        properties: {
                            total: { type: "integer", minimum: 0 },
                            approved: { type: "integer", minimum: 0 },
                            rejected: { type: "integer", minimum: 0 },
                            byMonth: {
                                type: "array",
                                items: {
                                    type: "object",
                                    required: ["month", "approved", "rejected"],
                                    properties: {
                                        month: { type: "string", example: "2026-12" },
                                        approved: { type: "integer", minimum: 0 },
                                        rejected: { type: "integer", minimum: 0 },
                                    },
                                },
                            },
                        },
                    },
                },
            },
            example: {
            validator: { id: 6, name: "Satoru Gojo" },
            validations: [
                {
                    validationId: 12,
                    routineId: 3,
                    routineName: "Movilidad general",
                    programs: [{ id: 3, name: "Movilidad y Bienestar" }],
                    state: "Aprobada",
                    validationDate: "2026-12-10T00:00:00.000Z",
                    observations: "Cumple con los requisitos del programa",
                },
                {
                    validationId: 9,
                    routineId: 2,
                    routineName: "Fuerza tren inferior",
                    programs: [{ id: 1, name: "Hipertrofia" }],
                    state: "Rechazada",
                    validationDate: "2026-11-28T00:00:00.000Z",
                    observations: "Falta trabajo de flexibilidad",
                },
            ],
            total: 2,
            page: 1,
            limit: 20,
            totalPages: 1,
            summary: {
                total: 2,
                approved: 1,
                rejected: 1,
                byMonth: [
                    { month: "2026-11", approved: 0, rejected: 1 },
                    { month: "2026-12", approved: 1, rejected: 0 },
                ],
            },
        },
        },
        errors: [
            invalidData,
            authenticationRequiredDoc,
            invalidToken,
            inactiveUser,
            userDeleted,
            validatorRoutinesAccessDenied,
            validatorNotFound,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/clients",
        controller: "listClients",
        summary: "Listar clientes",
        description:
            "Lista paginada de clientes. ADMIN ve todos; TRAINER y HEAD_TRAINER solo los inscritos en programas a los que tienen acceso. Filtros: `search` (nombre), `locationId` (sede), `programId`, `enrollmentState` (Activo, Inactivo, Completado; sobre el programa indicado o sobre cualquiera), `gender`, `minAge`, `maxAge`, `active`. Ordena con `sortBy` (name, age, registerDate) y `sortOrder`; `page` por defecto 1, `limit` por defecto 20 (máximo 100). Email y teléfono solo los ve un ADMIN.",
        tag: "Clientes",
        auth: "required",
        querySchema: listClientsQuerySchema,
        success: {
            status: 200,
            description: "Página de clientes.",
            schema: {
                type: "object",
                required: ["items", "page", "limit", "total", "totalPages"],
                properties: { items: { type: "array", items: clientSummaryJsonSchema }, ...pageJsonProperties },
            },
            example: {
                items: [
                    {
                        clientId: 12,
                        name: "Ana Pérez",
                        email: "ana@example.com",
                        phone: "+5355551234",
                        age: 28,
                        gender: "FEMENINO",
                        location: { locationId: 1, name: "Sede Centro" },
                        active: true,
                        registerDate: "2026-11-16T00:00:00.000Z",
                        enrolledProgramsCount: 2,
                        activeProgramsCount: 1,
                        enrollment: { programId: 1, state: "Activo", registrationDate: "2026-11-16T00:00:00.000Z" },
                    },
                ],
                page: 1,
                limit: 20,
                total: 1,
                totalPages: 1,
            },
        },
        errors: [
            invalidData,
            invalidToken,
            inactiveUser,
            userDeleted,
            clientAccessDenied,
            programAccessDenied,
            programNotFound,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/clients/:id/programs",
        controller: "listClientPrograms",
        summary: "Programas de un cliente",
        description:
            "Devuelve los programas a los que está inscrito el cliente y el estado de cada inscripción. Lo consultan un ADMIN, el propio cliente y los entrenadores (estos solo ven los programas a los que tienen acceso). Filtro opcional `state`.",
        tag: "Clientes",
        auth: "required",
        paramDescription: "Identificador entero positivo del cliente.",
        querySchema: clientProgramsQuerySchema,
        success: {
            status: 200,
            description: "Inscripciones del cliente.",
            schema: {
                type: "object",
                required: ["clientId", "enrollments"],
                properties: {
                    clientId: { type: "integer", minimum: 1 },
                    enrollments: { type: "array", items: clientEnrollmentJsonSchema },
                },
            },
            example: { clientId: 12, enrollments: [clientEnrollmentExample] },
        },
        errors: [
            invalidData,
            invalidToken,
            inactiveUser,
            userDeleted,
            clientAccessDenied,
            clientNotFound,
            ...commonErrors,
        ],
    },
    {
        method: "patch",
        path: "/api/clients/:id/programs/:programId",
        controller: "changeEnrollmentState",
        summary: "Cambiar el estado de una inscripción o solicitar su cambio",
        description:
            "Un ADMIN cambia directamente el estado de la inscripción (`Activo`, `Inactivo` o `Completado`). La baja es el estado `Inactivo`: la inscripción no se borra, para conservar el histórico. Reactivar (`Activo`) exige que el programa esté activo. Un CLIENT no modifica la inscripción: crea una solicitud pendiente de tipo `REASIGNAR` (si pide `Activo`) o `DESASIGNAR` (si pide `Inactivo`), que luego debe aceptar o rechazar un administrador. Un cliente no puede solicitar `Completado`: solo un ADMIN puede fijar ese estado. El par cliente-programa solo admite una solicitud pendiente. Para inscribir por primera vez usa POST /api/request/training_program.",
        tag: "Clientes",
        auth: "required",
        paramDescription: "`id`: identificador del cliente. `programId`: identificador del programa.",
        requestSchema: changeEnrollmentStateBodySchema,
        success: {
            status: 200,
            description:
                "ADMIN: inscripción actualizada (`enrollment`). CLIENT: solicitud pendiente creada (`request`).",
            schema: {
                oneOf: [
                    {
                        type: "object",
                        required: ["enrollment"],
                        properties: { enrollment: clientEnrollmentJsonSchema },
                    },
                    {
                        type: "object",
                        required: ["request"],
                        properties: { request: enrollmentRequestJsonSchema },
                    },
                ],
            },
            example: {
                request: {
                    ...enrollmentRequestExample,
                    type: "DESASIGNAR",
                },
            },
        },
        errors: [
            invalidData,
            invalidToken,
            inactiveUser,
            userDeleted,
            clientAccessDenied,
            clientNotFound,
            enrollmentNotFound,
            programInactive,
            enrollmentRequestAlreadyExists,
            enrollmentRequestStateNotAllowed,
            ...commonErrors,
        ],
    },
    {
        method: "post",
        path: "/api/request/training_program",
        controller: "createEnrollmentRequest",
        summary: "Solicitar inscripción en un programa",
        description:
            "Registra una solicitud pendiente de tipo `ASIGNAR` para inscribir a un cliente en un programa. Solo un CLIENT puede crear solicitudes y únicamente para su propio id de cliente. El par cliente-programa es único: si ya existe una solicitud pendiente se devuelve un conflicto. La fecha se registra automáticamente al crear la solicitud. Para pedir una baja o una reasignación usa PATCH /api/clients/:id/programs/:programId.",
        tag: "Solicitudes de inscripción",
        auth: "required",
        requestSchema: createEnrollmentRequestBodySchema,
        success: {
            status: 201,
            description: "Solicitud de inscripción registrada.",
            schema: {
                type: "object",
                required: ["request"],
                properties: { request: enrollmentRequestJsonSchema },
            },
            example: { request: enrollmentRequestExample },
        },
        errors: [
            invalidData,
            ...enrollmentRequestSessionErrors,
            enrollmentRequestAccessDenied,
            clientNotFound,
            programNotFound,
            programInactive,
            enrollmentRequestAlreadyExists,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/request/training_program",
        controller: "listEnrollmentRequests",
        summary: "Listar solicitudes de inscripción",
        description:
            "Devuelve las solicitudes pendientes visibles para el actor: un CLIENT solo ve las suyas, un TRAINER o HEAD_TRAINER solo las de los programas que atiende (permiso de generación o validación) y un ADMIN ve todas. Filtros opcionales: `search` (nombre de cliente o programa), `type` (ASIGNAR, REASIGNAR, DESASIGNAR), `date` (día exacto YYYY-MM-DD) y rango `dateFrom`/`dateTo` (YYYY-MM-DD, ambos inclusive). `date` no se puede combinar con `dateFrom`/`dateTo`. Ordena con `sortBy` (id de la solicitud, clientName, programName, date, type) y `sortOrder` (asc, desc); por defecto, fecha descendente.",
        tag: "Solicitudes de inscripción",
        auth: "required",
        querySchema: listEnrollmentRequestsQuerySchema,
        success: {
            status: 200,
            description: "Solicitudes pendientes visibles para el actor.",
            schema: {
                type: "object",
                required: ["requests"],
                properties: {
                    requests: {
                        type: "array",
                        items: enrollmentRequestJsonSchema,
                    },
                },
            },
            example: { requests: [enrollmentRequestExample] },
        },
        errors: [
            invalidData,
            ...enrollmentRequestSessionErrors,
            ...commonErrors,
        ],
    },
    {
        method: "delete",
        path: "/api/request/training_program/:id",
        controller: "deleteEnrollmentRequest",
        summary: "Rechazar o cancelar solicitud de inscripción",
        description:
            "Elimina una solicitud pendiente de la base de datos. Un ADMIN puede rechazar cualquier solicitud; un TRAINER o HEAD_TRAINER, solo las de los programas que atiende (permiso de generación o validación); un CLIENT, solo la suya. Si la solicitud no existe, no pertenece al cliente o el entrenador no atiende el programa, se devuelve un error 404.",
        tag: "Solicitudes de inscripción",
        auth: "required",
        paramDescription: "Identificador entero positivo de la solicitud de inscripción.",
        success: {
            status: 204,
            description: "Solicitud rechazada. La respuesta no tiene cuerpo.",
        },
        errors: [
            invalidData,
            ...enrollmentRequestSessionErrors,
            enrollmentRequestNotFound,
            ...commonErrors,
        ],
    },
    {
        method: "post",
        path: "/api/request/routine_assignment",
        controller: "createRoutineAssignmentRequest",
        summary: "Solicitar asignación de una rutina",
        description:
            "Registra una solicitud pendiente de tipo `ASIGNAR` para que se le asigne una rutina al cliente. Solo un CLIENT puede crear solicitudes y únicamente para su propio id de cliente. La rutina debe existir, estar aprobada y pertenecer al menos a uno de los programas en los que está inscrito el cliente. El par cliente-rutina es único: si ya existe una solicitud pendiente se devuelve un conflicto. La fecha se registra automáticamente. La aceptación se hace con POST /api/routines/:id/assignments.",
        tag: "Solicitudes de rutinas",
        auth: "required",
        requestSchema: createRoutineAssignmentRequestBodySchema,
        success: {
            status: 201,
            description: "Solicitud de asignación registrada.",
            schema: {
                type: "object",
                required: ["request"],
                properties: { request: routineAssignmentRequestJsonSchema },
            },
            example: { request: routineAssignmentRequestExample },
        },
        errors: [
            invalidData,
            ...enrollmentRequestSessionErrors,
            routineAssignmentRequestAccessDenied,
            clientNotFound,
            routineNotFound,
            routineNotApproved,
            routineAlreadyAssigned,
            routineNotSharedWithClient,
            routineAssignmentRequestAlreadyExists,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/request/routine_assignment",
        controller: "listRoutineAssignmentRequests",
        summary: "Listar solicitudes de asignación de rutinas",
        description:
            "Devuelve las solicitudes pendientes visibles para el actor: un CLIENT solo ve las suyas; un TRAINER o HEAD_TRAINER solo las rutinas en cuyos programas compartidos con el cliente tiene permiso de generación o validación en TODOS; un ADMIN ve todas. Filtros opcionales: `search` (nombre de cliente o rutina), `type` (ASIGNAR, REASIGNAR, DESASIGNAR), `date` (día exacto YYYY-MM-DD) y rango `dateFrom`/`dateTo` (YYYY-MM-DD, ambos inclusive). `date` no se puede combinar con `dateFrom`/`dateTo`. Ordena con `sortBy` (id de la solicitud, clientName, routineName, date, type) y `sortOrder` (asc, desc); por defecto, fecha descendente.",
        tag: "Solicitudes de rutinas",
        auth: "required",
        querySchema: listRoutineAssignmentRequestsQuerySchema,
        success: {
            status: 200,
            description: "Solicitudes pendientes visibles para el actor.",
            schema: {
                type: "object",
                required: ["requests"],
                properties: {
                    requests: {
                        type: "array",
                        items: routineAssignmentRequestJsonSchema,
                    },
                },
            },
            example: { requests: [routineAssignmentRequestExample] },
        },
        errors: [
            invalidData,
            ...enrollmentRequestSessionErrors,
            ...commonErrors,
        ],
    },
    {
        method: "delete",
        path: "/api/request/routine_assignment/:id",
        controller: "deleteRoutineAssignmentRequest",
        summary: "Rechazar o cancelar solicitud de asignación de rutina",
        description:
            "Elimina una solicitud pendiente de la base de datos. Un ADMIN puede rechazar cualquier solicitud; un TRAINER o HEAD_TRAINER, solo las rutinas en cuyos programas compartidos con el cliente tiene permiso en TODOS; un CLIENT, solo la suya. Si la solicitud no existe o el actor no tiene alcance sobre ella, se devuelve un error 404.",
        tag: "Solicitudes de rutinas",
        auth: "required",
        paramDescription: "Identificador entero positivo de la solicitud de asignación.",
        success: {
            status: 204,
            description: "Solicitud rechazada. La respuesta no tiene cuerpo.",
        },
        errors: [
            invalidData,
            ...enrollmentRequestSessionErrors,
            routineAssignmentRequestNotFound,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/routines/:id/adjustment-trainers",
        controller: "listAdjustmentTrainers",
        summary: "Listar entrenadores elegibles para ajustar una rutina",
        description:
            "Devuelve los entrenadores activos que tienen permiso (generación, o validación si son jefes de sala) en al menos uno de los programas de la rutina. Accesible para cualquier actor con acceso a la rutina (incluido el CLIENT asignado).",
        tag: "Solicitudes de ajuste",
        auth: "required",
        paramDescription: "Identificador entero positivo de la rutina.",
        success: {
            status: 200,
            description: "Entrenadores elegibles para ajustar la rutina.",
            schema: {
                type: "object",
                required: ["routineId", "trainers"],
                properties: {
                    routineId: { type: "integer", minimum: 1 },
                    trainers: {
                        type: "array",
                        items: adjustmentTrainerOptionJsonSchema,
                    },
                },
            },
            example: {
                routineId: 1,
                trainers: [
                    {
                        trainerId: 7,
                        name: "Anthony Stark",
                        specialty: "Resistencia",
                        isHeadTrainer: false,
                    },
                    {
                        trainerId: 6,
                        name: "Satoru Gojo",
                        specialty: "Fuerza e hipertrofia",
                        isHeadTrainer: true,
                    },
                ],
            },
        },
        errors: [
            invalidData,
            authenticationRequiredDoc,
            invalidToken,
            inactiveUser,
            userDeleted,
            routineAccessDenied,
            routineNotFound,
            ...commonErrors,
        ],
    },
    {
        method: "post",
        path: "/api/adjustment-requests",
        controller: "createAdjustmentRequest",
        summary: "Crear solicitud de ajuste de rutina",
        description:
            "Solo un CLIENT puede crear una solicitud de ajuste sobre una rutina que tenga asignada en estado `Activo`. El cliente elige un entrenador activo con permiso en al menos un programa de la rutina y puede incluir `reason` de forma opcional. Solo se permite una solicitud abierta (`Pendiente` o `En revisión`) por cliente y rutina.",
        tag: "Solicitudes de ajuste",
        auth: "required",
        requestSchema: createAdjustmentRequestBodySchema,
        success: {
            status: 201,
            description: "Solicitud de ajuste creada en estado Pendiente.",
            schema: {
                type: "object",
                required: ["request"],
                properties: { request: adjustmentRequestJsonSchema },
            },
            example: { request: adjustmentRequestExample },
        },
        errors: [
            invalidData,
            authenticationRequiredDoc,
            invalidToken,
            inactiveUser,
            userDeleted,
            adjustmentRequestAccessDenied,
            clientNotFound,
            clientInactive,
            routineNotFound,
            routineAccessDenied,
            routineAssignmentNotActive,
            trainerNotFound,
            trainerInactive,
            trainerNotEligibleForRoutine,
            adjustmentRequestAlreadyExists,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/adjustment-requests",
        controller: "listAdjustmentRequests",
        summary: "Listar solicitudes de ajuste de rutina",
        description:
            "Lista paginada de solicitudes de ajuste visibles según rol: CLIENT ve sus propias solicitudes; TRAINER ve las dirigidas a él; HEAD_TRAINER ve las dirigidas a él y las de los programas que atiende; ADMIN ve todas. Filtros opcionales: `state`, `routineId`, `clientId`, `trainerId`, `dateFrom`, `dateTo`, `page` y `limit`.",
        tag: "Solicitudes de ajuste",
        auth: "required",
        querySchema: listAdjustmentRequestsQuerySchema,
        success: {
            status: 200,
            description: "Página de solicitudes de ajuste.",
            schema: {
                type: "object",
                required: ["items", "page", "limit", "total", "totalPages"],
                properties: {
                    items: {
                        type: "array",
                        items: adjustmentRequestJsonSchema,
                    },
                    ...pageJsonProperties,
                },
            },
            example: {
                items: [adjustmentRequestExample],
                page: 1,
                limit: 20,
                total: 1,
                totalPages: 1,
            },
        },
        errors: [
            invalidData,
            authenticationRequiredDoc,
            invalidToken,
            inactiveUser,
            userDeleted,
            adjustmentRequestAccessDenied,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/adjustment-requests/:id",
        controller: "getAdjustmentRequest",
        summary: "Obtener detalle de una solicitud de ajuste",
        description:
            "Devuelve una solicitud de ajuste por ID respetando el mismo alcance por rol que el listado.",
        tag: "Solicitudes de ajuste",
        auth: "required",
        paramDescription: "Identificador entero positivo de la solicitud de ajuste.",
        success: {
            status: 200,
            description: "Detalle de la solicitud de ajuste.",
            schema: {
                type: "object",
                required: ["request"],
                properties: { request: adjustmentRequestJsonSchema },
            },
            example: { request: adjustmentRequestExample },
        },
        errors: [
            invalidData,
            authenticationRequiredDoc,
            invalidToken,
            inactiveUser,
            userDeleted,
            adjustmentRequestAccessDenied,
            adjustmentRequestNotFound,
            ...commonErrors,
        ],
    },
    {
        method: "patch",
        path: "/api/adjustment-requests/:id",
        controller: "updateAdjustmentRequestState",
        summary: "Actualizar estado o resolver solicitud de ajuste",
        description:
            "Actualiza el estado de la solicitud: CLIENT dueño puede cancelarla (`Cancelada`) mientras siga abierta; TRAINER asignado, HEAD_TRAINER de programas de la rutina o ADMIN pueden pasarla de `Pendiente` a `En revisión`, o resolverla como `Aplicado` (enviando `newRoutineId` aprobado y distinto del original: registra `id_viejo->id_nuevo`, `Es_Modificacion` y reemplaza la asignación activa en `Rutina_Asignada`) o `Rechazado` (con `result` opcional, sin tocar asignaciones ni `Es_Modificacion`).",
        tag: "Solicitudes de ajuste",
        auth: "required",
        paramDescription: "Identificador entero positivo de la solicitud de ajuste.",
        requestSchema: updateAdjustmentRequestStateBodySchema,
        success: {
            status: 200,
            description: "Solicitud de ajuste actualizada.",
            schema: {
                type: "object",
                required: ["request"],
                properties: { request: adjustmentRequestJsonSchema },
            },
            example: {
                request: {
                    ...adjustmentRequestExample,
                    state: "Aplicado",
                    result: "1->4",
                    resolvedAt: "2026-12-11T00:00:00.000Z",
                },
            },
        },
        errors: [
            invalidData,
            authenticationRequiredDoc,
            invalidToken,
            inactiveUser,
            userDeleted,
            adjustmentRequestAccessDenied,
            adjustmentRequestNotFound,
            adjustmentRequestInvalidTransition,
            sameRoutineAdjustment,
            routineNotFound,
            routineAccessDenied,
            routineNotApproved,
            clientInactive,
            ...commonErrors,
        ],
    },
    {
        method: "post",
        path: "/api/sessions",
        controller: "registerSession",
        summary: "Registrar sesión de entrenamiento",
        description:
            "Registra una sesión ejecutada por el cliente autenticado sobre una rutina aprobada que tenga asignada en estado `Activo`. Valida ejercicios ejecutados, si fueron completados y sus notas por ejercicio contra los de la rutina, impide fechas futuras o inconsistencias, y calcula la tasa de finalización.",
        tag: "Sesiones",
        auth: "required",
        requestSchema: registerSessionBodySchema,
        success: {
            status: 201,
            description: "Sesión registrada.",
            schema: {
                type: "object",
                required: ["session"],
                properties: { session: trainingSessionJsonSchema },
            },
            example: { session: trainingSessionExample },
        },
        errors: [
            invalidData,
            invalidSessionData,
            authenticationRequiredDoc,
            invalidToken,
            inactiveUser,
            userDeleted,
            sessionAccessDenied,
            clientNotFound,
            clientInactive,
            routineNotFound,
            routineAccessDenied,
            routineNotApproved,
            sessionRoutineNotActive,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/sessions",
        controller: "listSessions",
        summary: "Consultar historial de sesiones",
        description:
            "Devuelve el historial paginado de sesiones (más recientes primero): CLIENT ve sus propias sesiones; ADMIN ve todas; TRAINER y HEAD_TRAINER ven las sesiones de rutinas en programas a los que tienen acceso. Filtros opcionales: `clientId`, `routineId`, `programId`, `dateFrom`, `dateTo`, `page` y `limit`.",
        tag: "Sesiones",
        auth: "required",
        querySchema: listSessionsQuerySchema,
        success: {
            status: 200,
            description: "Página de sesiones de entrenamiento.",
            schema: {
                type: "object",
                required: ["items", "page", "limit", "total", "totalPages"],
                properties: {
                    items: { type: "array", items: trainingSessionJsonSchema },
                    ...pageJsonProperties,
                },
            },
            example: {
                items: [trainingSessionExample],
                page: 1,
                limit: 20,
                total: 1,
                totalPages: 1,
            },
        },
        errors: [
            invalidData,
            authenticationRequiredDoc,
            invalidToken,
            inactiveUser,
            userDeleted,
            sessionAccessDenied,
            ...commonErrors,
        ],
    },
    {
        method: "get",
        path: "/api/sessions/:id",
        controller: "getSession",
        summary: "Obtener detalle de una sesión",
        description:
            "Devuelve una sesión por identificador respetando las mismas reglas de visibilidad por rol que el historial.",
        tag: "Sesiones",
        auth: "required",
        paramDescription: "Identificador entero positivo de la sesión.",
        success: {
            status: 200,
            description: "Detalle de la sesión.",
            schema: {
                type: "object",
                required: ["session"],
                properties: { session: trainingSessionJsonSchema },
            },
            example: { session: trainingSessionExample },
        },
        errors: [
            invalidData,
            authenticationRequiredDoc,
            invalidToken,
            inactiveUser,
            userDeleted,
            sessionAccessDenied,
            sessionNotFound,
            ...commonErrors,
        ],
    },
];
