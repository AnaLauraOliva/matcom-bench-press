import { ApplicationError } from "./application-errors.js";

/** Error cuando el actor no tiene permisos para registrar o consultar sesiones. */
export class SessionAccessDeniedError extends ApplicationError {
    readonly code = "SESSION_ACCESS_DENIED";
    constructor(
        message = "No tienes permiso para realizar esta acción sobre las sesiones de entrenamiento.",
    ) {
        super(message);
    }
}

/** Error cuando no existe la sesión solicitada. */
export class SessionNotFoundError extends ApplicationError {
    readonly code = "SESSION_NOT_FOUND";
    constructor(sessionId: number) {
        super(`No existe la sesión de entrenamiento con id ${sessionId}.`);
    }
}

/** Error cuando la rutina no está asignada en estado Activo al cliente. */
export class SessionRoutineNotActiveError extends ApplicationError {
    readonly code = "ROUTINE_ASSIGNMENT_NOT_ACTIVE";
    constructor(routineId: number) {
        super(
            `La rutina ${routineId} no está asignada en estado Activo para registrar una sesión.`,
        );
    }
}

/** Error de consistencia o reglas de negocio en los datos de una sesión. */
export class InvalidSessionDataError extends ApplicationError {
    readonly code = "INVALID_SESSION_DATA";
    readonly problems: readonly string[];

    constructor(problems: readonly string[]) {
        super(problems[0] ?? "Los datos de la sesión no son consistentes.");
        this.problems = problems;
    }
}
