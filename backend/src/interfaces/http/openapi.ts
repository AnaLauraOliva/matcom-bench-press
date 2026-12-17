import { z } from "zod";
import type { ZodType } from "zod";
import { ASSIGNMENT_STATES } from "../../domain/entities/assignments/assignment-state.js";
import { BLOCK_TYPES } from "../../domain/entities/routines/block-types.js";
import { GENDERS } from "../../domain/entities/users/gender.js";
import { INTENSITY_LEVELS } from "../../domain/entities/routines/intensity-level.js";
import { ROLES } from "../../domain/entities/users/role.js";
import { ROUTINE_VALIDATION_STATUSES } from "../../domain/entities/routines/routine-summary.js";
import { API_ROUTES, type ApiErrorDoc, type ApiRouteDoc } from "./api-routes.js";

const jsonSchema = (schema: ApiRouteDoc["requestSchema"]): unknown => {
    if (!schema) return undefined;
    const { $schema: _schemaDialect, ...bodySchema } = z.toJSONSchema(schema, {
        io: "input",
    });
    return bodySchema;
};

function toOpenApiPath(expressPath: string): string {
    return expressPath.replace(/:([A-Za-z0-9_]+)/g, "{$1}");
}

function errorExample(error: ApiErrorDoc): { error: Record<string, unknown> } {
    return {
        error: {
            code: error.code,
            message: error.message,
            ...(error.code === "INVALID_DATA"
                ? {
                      details: [
                          {
                              field: "email",
                              message: "Email inválido",
                          },
                      ],
                  }
                : {}),
        },
    };
}

function makeResponses(route: ApiRouteDoc): Record<string, unknown> {
    const success: Record<string, unknown> = {
        description: route.success.description,
    };
    const content: Record<string, unknown> = {};
    if (route.success.schema !== undefined) {
        content["application/json"] = {
            schema: route.success.schema,
            ...(route.success.example === undefined
                ? {}
                : { example: route.success.example }),
        };
    }
    if (route.supportsPdfExport) {
        content["application/pdf"] = {
            schema: { type: "string", format: "binary" },
        };
    }
    if (Object.keys(content).length > 0) {
        success.content = content;
    }

    const responses: Record<string, unknown> = {
        [route.success.status]: success,
    };
    const errorsByStatus = new Map<number, ApiErrorDoc[]>();
    for (const error of route.errors) {
        const group = errorsByStatus.get(error.status) ?? [];
        group.push(error);
        errorsByStatus.set(error.status, group);
    }

    for (const [status, errors] of errorsByStatus) {
        responses[status] = {
            description: errors.map((error) => error.description).join(" "),
            content: {
                "application/json": {
                    schema: { $ref: "#/components/schemas/ErrorResponse" },
                    examples: Object.fromEntries(
                        errors.map((error) => [
                            error.code,
                            {
                                summary: `${error.code}: ${error.message}`,
                                value: errorExample(error),
                            },
                        ]),
                    ),
                },
            },
        };
    }

    return responses;
}

function makeQueryParameters(schema: ZodType): Record<string, unknown>[] {
    const json = z.toJSONSchema(schema, { io: "input" }) as Record<
        string,
        unknown
    >;
    const { $schema: _schemaDialect, ...querySchema } = json;
    const properties = (querySchema.properties ?? {}) as Record<
        string,
        Record<string, unknown>
    >;
    const requiredList = Array.isArray(querySchema.required)
        ? querySchema.required
        : [];
    const required = new Set(
        requiredList.filter((name): name is string => typeof name === "string"),
    );

    return Object.entries(properties).map(([name, property]) => ({
        name,
        in: "query",
        required: required.has(name),
        ...(typeof property.description === "string"
            ? { description: property.description }
            : {}),
        schema: property,
    }));
}

function makeOperation(route: ApiRouteDoc): Record<string, unknown> {
    const operation: Record<string, unknown> = {
        tags: [route.tag],
        summary: route.summary,
        description: route.description,
        operationId: `${route.method}_${route.path
            .replace(/^\/api\//, "")
            .replace(/:[A-Za-z0-9_]+/g, "by_id")
            .replace(/[^A-Za-z0-9]+/g, "_")
            .replace(/^_|_$/g, "")}`,
        responses: makeResponses(route),
    };

    const parameters: Record<string, unknown>[] = [
        ...[...route.path.matchAll(/:([A-Za-z0-9_]+)/g)].map(([, name]) => ({
            name,
            in: "path",
            required: true,
            description:
                route.paramDescription ??
                "Identificador entero positivo del recurso.",
            schema: { type: "integer", minimum: 1 },
            example: 12,
        })),
    ];

    if (route.querySchema !== undefined) {
        parameters.push(...makeQueryParameters(route.querySchema));
    }

    if (route.supportsPdfExport) {
        parameters.push({
            name: "format",
            in: "query",
            required: false,
            description:
                "Formato de salida del reporte: `json` (por defecto) o `pdf` para descargar un documento PDF.",
            schema: {
                type: "string",
                enum: ["json", "pdf"],
                default: "json",
            },
        });
    }

    if (route.auth === "optional") {
        parameters.push({
            name: "Authorization",
            in: "header",
            required: false,
            description:
                "Opcional para el auto-registro de clientes. Si se envía, debe tener el formato `Bearer <token>` y pertenecer a una sesión activa.",
            schema: { type: "string", example: "Bearer eyJhbGciOi..." },
        });
    }

    if (route.auth === "required") operation.security = [{ bearerAuth: [] }];
    if (parameters.length > 0) operation.parameters = parameters;

    const requestSchema = jsonSchema(route.requestSchema);
    if (requestSchema !== undefined) {
        operation.requestBody = {
            required: true,
            content: {
                "application/json": { schema: requestSchema },
            },
        };
    }

    return operation;
}

export const openApiDocument = {
    openapi: "3.1.0",
    info: {
        title: "MatCom Bench Press API",
        version: "1.0.0",
        description:
            "Contrato generado desde las rutas registradas en Express y los esquemas Zod de entrada. Los ejemplos y errores describen el comportamiento implementado por los controladores y casos de uso.",
    },
    servers: [{ url: "/", description: "Servidor actual" }],
    tags: [
        { name: "Autenticación", description: "Inicio de sesión y registro." },
        { name: "Sedes", description: "Sedes disponibles para los clientes." },
        { name: "Usuarios", description: "Consulta, actualización, desactivación y eliminación de usuarios." },
        { name: "Ejercicios", description: "Catálogo de ejercicios y grupos musculares." },
        { name: "Rutinas", description: "Listado, detalle y parámetros de rutinas." },
        { name: "Programas", description: "Listado de programas y de sus rutinas." },
        { name: "Validación", description: "Rutinas pendientes de validación por parte de los jefes de sala." },
        { name: "Reportes", description: "Reportes sobre la información almacenada en la base de datos." },
        { name: "Sesiones", description: "Registro y consulta del historial de sesiones de entrenamiento." },
        { name: "Solicitudes de ajuste", description: "Creación, consulta, cancelación y resolución de solicitudes de ajuste de rutina." },
        { name: "Entrenadores", description: "Entrenadores y los programas en los que participan." },
        { name: "Clientes", description: "Clientes, sus programas e inscripciones." },
        { name: "Solicitudes de inscripción", description: "Solicitudes pendientes de clientes para inscribirse en programas." },
        { name: "Solicitudes de creación de rutinas", description: "Solicitudes de jefes de sala para que se elabore una rutina nueva en uno o varios programas." },
    ],
    paths: API_ROUTES.reduce<Record<string, Record<string, unknown>>>(
        (paths, route) => {
            const path = toOpenApiPath(route.path);
            const pathItem = paths[path] ?? {};
            pathItem[route.method] = makeOperation(route);
            paths[path] = pathItem;
            return paths;
        },
        {},
    ),
    components: {
        securitySchemes: {
            bearerAuth: {
                type: "http",
                scheme: "bearer",
                bearerFormat: "JWT",
                description:
                    "Usa el JWT devuelto por `POST /api/auth/login` como `Authorization: Bearer <token>`.",
            },
        },
        schemas: {
            ErrorResponse: {
                type: "object",
                required: ["error"],
                properties: {
                    error: {
                        type: "object",
                        required: ["code", "message"],
                        properties: {
                            code: { type: "string" },
                            message: { type: "string" },
                            details: {
                                type: "array",
                                items: {
                                    type: "object",
                                    required: ["field", "message"],
                                    properties: {
                                        field: { type: "string" },
                                        message: { type: "string" },
                                    },
                                },
                                description:
                                    "Presente en INVALID_DATA con los errores de validación.",
                            },
                        },
                    },
                },
            },
            Role: { type: "string", enum: ROLES },
            Gender: { type: "string", enum: GENDERS },
            Location: {
                type: "object",
                required: ["idLocation", "name"],
                properties: {
                    idLocation: { type: "integer", minimum: 1 },
                    name: { type: "string" },
                },
            },
            LocationWithClients: {
                type: "object",
                required: ["idLocation", "name", "address", "clientsCount"],
                properties: {
                    idLocation: { type: "integer", minimum: 1 },
                    name: { type: "string" },
                    address: { type: "string" },
                    clientsCount: {
                        type: "integer",
                        minimum: 0,
                        description:
                            "Cantidad de clientes asociados a la sede.",
                    },
                },
            },
            LocationResponse: {
                type: "object",
                required: ["location"],
                properties: {
                    location: {
                        $ref: "#/components/schemas/LocationWithClients",
                    },
                },
            },
            LocationsPageResponse: {
                type: "object",
                required: ["items", "page", "limit", "total", "totalPages"],
                properties: {
                    items: {
                        type: "array",
                        items: {
                            $ref: "#/components/schemas/LocationWithClients",
                        },
                    },
                    page: { type: "integer", minimum: 1 },
                    limit: { type: "integer", minimum: 1 },
                    total: { type: "integer", minimum: 0 },
                    totalPages: { type: "integer", minimum: 0 },
                },
            },
            UserSummary: {
                type: "object",
                required: [
                    "idUser",
                    "name",
                    "email",
                    "phone",
                    "role",
                    "active",
                    "registerDate",
                ],
                properties: {
                    idUser: { type: "integer", minimum: 1 },
                    name: { type: "string" },
                    email: { type: "string", format: "email" },
                    phone: { type: "string" },
                    role: { $ref: "#/components/schemas/Role" },
                    active: { type: "boolean" },
                    registerDate: {
                        type: "string",
                        format: "date-time",
                        description: "Fecha serializada como ISO 8601.",
                    },
                },
            },
            UserResponse: {
                type: "object",
                required: ["user"],
                properties: {
                    user: { $ref: "#/components/schemas/UserSummary" },
                },
            },
            LoginResponse: {
                type: "object",
                required: ["token", "user"],
                properties: {
                    token: { type: "string", description: "JWT de sesión." },
                    user: { $ref: "#/components/schemas/UserSummary" },
                },
            },
            LocationsResponse: {
                type: "object",
                required: ["locations"],
                properties: {
                    locations: {
                        type: "array",
                        items: { $ref: "#/components/schemas/Location" },
                    },
                },
            },
            UserDetailsResponse: {
                type: "object",
                required: ["user"],
                properties: {
                    user: {
                        oneOf: [
                            { $ref: "#/components/schemas/AdminDetails" },
                            { $ref: "#/components/schemas/TrainerDetails" },
                            { $ref: "#/components/schemas/ClientDetails" },
                        ],
                        discriminator: { propertyName: "role" },
                    },
                },
            },
            AdminDetails: {
                allOf: [
                    { $ref: "#/components/schemas/UserSummary" },
                    {
                        type: "object",
                        properties: { role: { const: "ADMIN" } },
                    },
                ],
            },
            TrainerDetails: {
                allOf: [
                    { $ref: "#/components/schemas/UserSummary" },
                    {
                        type: "object",
                        required: ["specialty"],
                        properties: {
                            role: { enum: ["TRAINER", "HEAD_TRAINER"] },
                            specialty: { type: "string" },
                        },
                    },
                ],
            },
            ClientDetails: {
                allOf: [
                    { $ref: "#/components/schemas/UserSummary" },
                    {
                        type: "object",
                        required: ["age", "gender", "location"],
                        properties: {
                            role: { const: "CLIENT" },
                            age: { type: "integer", minimum: 1, maximum: 120 },
                            gender: { $ref: "#/components/schemas/Gender" },
                            location: { $ref: "#/components/schemas/Location" },
                        },
                    },
                ],
            },
            GenerationParameters: {
                type: "object",
                required: [
                    "strength",
                    "cardio",
                    "flexibility",
                    "exercisesNumber",
                ],
                properties: {
                    strength: { type: "number" },
                    cardio: { type: "number" },
                    flexibility: { type: "number" },
                    exercisesNumber: { type: "integer", minimum: 0 },
                },
            },
            RoutineSummary: {
                type: "object",
                required: [
                    "id",
                    "name",
                    "date",
                    "idCreator",
                    "creatorName",
                    "parameters",
                    "programNames",
                    "assignedClientsCount",
                    "creatorSpecialty",
                    "automaticGeneration",
                    "is_deleted",
                    "validation",
                ],
                properties: {
                    id: { type: "integer", minimum: 1 },
                    name: { type: "string" },
                    date: {
                        type: "string",
                        format: "date-time",
                        description: "Fecha serializada como ISO 8601.",
                    },
                    idCreator: { type: "integer", minimum: 1 },
                    creatorName: { type: "string" },
                    parameters: {
                        $ref: "#/components/schemas/GenerationParameters",
                    },
                    programNames: { type: "array", items: { type: "string" } },
                    assignedClientsCount: { type: "integer", minimum: 0 },
                    creatorSpecialty: { type: "string" },
                    automaticGeneration: {
                        type: "boolean",
                        description:
                            "true si la rutina se generó automáticamente; false si se creó manualmente.",
                    },
                    is_deleted: {
                        type: "boolean",
                        description:
                            "true si la rutina aprobada fue eliminada lógicamente. Se conserva para no perder el progreso, su estructura de MongoDB queda vacía y no admite operaciones ni puede reactivarse.",
                    },
                    validation: {
                        $ref: "#/components/schemas/RoutineValidation",
                    },
                    assignmentState: {
                        type: "string",
                        enum: ASSIGNMENT_STATES,
                        description:
                            "Estado de la asignación de esta rutina al cliente autenticado. Solo se incluye cuando la petición la hace un CLIENT: Activo (vigente), Inactivo (desasignada) o Completado.",
                    },
                    active: {
                        type: "boolean",
                        description:
                            "Atajo para clientes: true solo cuando assignmentState es Activo. No se incluye para los demás roles.",
                    },
                },
            },
            RoutineValidation: {
                type: "object",
                required: [
                    "status",
                    "date",
                    "validatorId",
                    "validatorName",
                    "observations",
                ],
                properties: {
                    status: {
                        type: "string",
                        enum: ROUTINE_VALIDATION_STATUSES,
                    },
                    date: { type: ["string", "null"], format: "date-time" },
                    validatorId: { type: ["integer", "null"], minimum: 1 },
                    validatorName: { type: ["string", "null"] },
                    observations: { type: ["string", "null"] },
                },
            },
            RoutineBlockExercise: {
                type: "object",
                required: [
                    "exerciseId",
                    "exerciseName",
                    "order",
                    "sets",
                    "repetitions",
                    "time",
                    "intensity",
                ],
                properties: {
                    exerciseId: { type: "integer", minimum: 1 },
                    exerciseName: { type: ["string", "null"] },
                    order: { type: "integer", minimum: 1 },
                    sets: { type: ["integer", "null"] },
                    repetitions: { type: ["integer", "null"] },
                    time: { type: ["integer", "null"] },
                    intensity: { type: "string", enum: INTENSITY_LEVELS },
                },
            },
            RoutineBlock: {
                type: "object",
                required: [
                    "type",
                    "order",
                    "duration",
                    "repetitions",
                    "rest",
                    "exercises",
                    "blocks",
                ],
                properties: {
                    type: { type: "string", enum: BLOCK_TYPES },
                    order: { type: "integer", minimum: 1 },
                    duration: { type: ["integer", "null"] },
                    repetitions: { type: ["integer", "null"] },
                    rest: { type: ["integer", "null"] },
                    exercises: {
                        type: "array",
                        items: {
                            $ref: "#/components/schemas/RoutineBlockExercise",
                        },
                    },
                    blocks: {
                        type: "array",
                        items: { $ref: "#/components/schemas/RoutineBlock" },
                    },
                },
            },
            RoutineDetails: {
                allOf: [
                    { $ref: "#/components/schemas/RoutineSummary" },
                    {
                        type: "object",
                        required: [
                            "blocks",
                            "hasStructure",
                            "structureVersion",
                        ],
                        properties: {
                            blocks: {
                                type: ["array", "null"],
                                items: {
                                    $ref: "#/components/schemas/RoutineBlock",
                                },
                            },
                            hasStructure: { type: "boolean" },
                            structureVersion: {
                                type: ["integer", "null"],
                            },
                        },
                    },
                ],
            },
            RoutinesListResponse: {
                type: "object",
                required: ["routines", "total", "page", "limit", "totalPages"],
                properties: {
                    routines: {
                        type: "array",
                        items: { $ref: "#/components/schemas/RoutineSummary" },
                    },
                    total: {
                        type: "integer",
                        minimum: 0,
                        description:
                            "Total de rutinas visibles para el actor, sin paginar.",
                    },
                    page: {
                        type: "integer",
                        minimum: 1,
                        description: "Página actual.",
                    },
                    limit: {
                        type: "integer",
                        minimum: 1,
                        description: "Rutinas por página.",
                    },
                    totalPages: {
                        type: "integer",
                        minimum: 0,
                        description:
                            "Cantidad total de páginas para el tamaño de página solicitado.",
                    },
                },
            },
            RoutineDetailsResponse: {
                type: "object",
                required: ["routine"],
                properties: {
                    routine: { $ref: "#/components/schemas/RoutineDetails" },
                },
            },
            RoutineParametersResponse: {
                type: "object",
                required: ["parameters"],
                properties: {
                    parameters: {
                        $ref: "#/components/schemas/GenerationParameters",
                    },
                },
            },
            ProgramSummary: {
                type: "object",
                required: [
                    "programId",
                    "name",
                    "description",
                    "objective",
                    "active",
                    "routineCount",
                    "enrolledClientsCount",
                    "attends",
                ],
                properties: {
                    programId: { type: "integer", minimum: 1 },
                    name: { type: "string" },
                    description: { type: "string" },
                    objective: { type: "string" },
                    active: { type: "boolean" },
                    routineCount: { type: "integer", minimum: 0 },
                    enrolledClientsCount: { type: "integer", minimum: 0 },
                    attends: {
                        type: "boolean",
                        description:
                            "Verdadero solo para TRAINER y HEAD_TRAINER con permiso de generación o de validación sobre el programa. ADMIN y CLIENT siempre reciben false.",
                    },
                },
            },
            ProgramsListResponse: {
                type: "object",
                required: ["programs", "total", "page", "limit", "totalPages"],
                properties: {
                    programs: {
                        type: "array",
                        items: { $ref: "#/components/schemas/ProgramSummary" },
                    },
                    total: {
                        type: "integer",
                        minimum: 0,
                        description:
                            "Total de programas, sin paginar.",
                    },
                    page: {
                        type: "integer",
                        minimum: 1,
                        description: "Página actual.",
                    },
                    limit: {
                        type: "integer",
                        minimum: 1,
                        description: "Programas por página.",
                    },
                    totalPages: {
                        type: "integer",
                        minimum: 0,
                        description:
                            "Cantidad total de páginas para el tamaño de página solicitado.",
                    },
                },
            },
            ProgramRoutinesResponse: {
                type: "object",
                required: [
                    "program",
                    "routines",
                    "total",
                    "page",
                    "limit",
                    "totalPages",
                ],
                properties: {
                    program: { $ref: "#/components/schemas/ProgramSummary" },
                    routines: {
                        type: "array",
                        items: { $ref: "#/components/schemas/RoutineSummary" },
                    },
                    total: {
                        type: "integer",
                        minimum: 0,
                        description:
                            "Total de rutinas del programa que cumplen los filtros, sin paginar.",
                    },
                    page: {
                        type: "integer",
                        minimum: 1,
                        description: "Página actual.",
                    },
                    limit: {
                        type: "integer",
                        minimum: 1,
                        description: "Rutinas por página.",
                    },
                    totalPages: {
                        type: "integer",
                        minimum: 0,
                        description:
                            "Cantidad total de páginas para el tamaño de página solicitado.",
                    },
                },
            },
            PendingValidationRoutine: {
                type: "object",
                required: ["id", "name", "program", "creator", "date"],
                properties: {
                    id: { type: "integer", minimum: 1 },
                    name: { type: "string" },
                    program: {
                        type: "object",
                        required: ["id", "name"],
                        properties: {
                            id: { type: "integer", minimum: 1 },
                            name: { type: "string" },
                        },
                    },
                    creator: {
                        type: "object",
                        required: ["id", "name"],
                        properties: {
                            id: { type: "integer", minimum: 1 },
                            name: { type: "string" },
                        },
                    },
                    date: {
                        type: "string",
                        format: "date-time",
                        description: "Fecha de creación de la rutina (ISO 8601).",
                    },
                },
            },
            AcceptedRoutineValidation: {
                type: "object",
                required: ["id", "name", "validationDate", "validator"],
                properties: {
                    id: { type: "integer", minimum: 1 },
                    name: { type: "string" },
                    validationDate: {
                        type: "string",
                        format: "date-time",
                        description: "Fecha en que se registró la validación (ISO 8601).",
                    },
                    validator: {
                        type: "object",
                        required: ["id", "name"],
                        properties: {
                            id: { type: "integer", minimum: 1 },
                            name: { type: "string" },
                        },
                    },
                },
            },
            RejectedRoutineValidation: {
                type: "object",
                required: [
                    "id",
                    "name",
                    "validationDate",
                    "validator",
                    "observations",
                ],
                properties: {
                    id: { type: "integer", minimum: 1 },
                    name: { type: "string" },
                    validationDate: {
                        type: "string",
                        format: "date-time",
                        description: "Fecha en que se registró la validación (ISO 8601).",
                    },
                    validator: {
                        type: "object",
                        required: ["id", "name"],
                        properties: {
                            id: { type: "integer", minimum: 1 },
                            name: { type: "string" },
                        },
                    },
                    observations: {
                        type: "string",
                        minLength: 1,
                        description: "Motivo del rechazo indicado por el validador.",
                    },
                },
            },
            PendingValidationRoutinesResponse: {
                type: "object",
                required: [
                    "routines",
                    "total",
                    "page",
                    "limit",
                    "totalPages",
                ],
                properties: {
                    routines: {
                        type: "array",
                        items: {
                            $ref: "#/components/schemas/PendingValidationRoutine",
                        },
                    },
                    total: {
                        type: "integer",
                        minimum: 0,
                        description:
                            "Total de rutinas pendientes de validación, sin paginar.",
                    },
                    page: {
                        type: "integer",
                        minimum: 1,
                        description: "Página actual.",
                    },
                    limit: {
                        type: "integer",
                        minimum: 1,
                        description: "Rutinas por página.",
                    },
                    totalPages: {
                        type: "integer",
                        minimum: 0,
                        description:
                            "Cantidad total de páginas para el tamaño de página solicitado.",
                    },
                },
            },
        },
    },
} as const;

