import { ZodError } from "zod";
import { UserDeletedError } from "../../application/errors/application-errors.js";
import type { ApplicationError } from "../../application/errors/application-errors.js";
import type { IHttpResponse } from "./http-types.js";

const STATUS_BY_ERROR_CODE: Readonly<Record<string, number>> = {
    INVALID_CREDENTIALS: 401,
    INACTIVE_USER: 403,
    REGISTRATION_NOT_ALLOWED: 403,
    INVALID_USER_DATA: 400,
    USER_ACCESS_DENIED: 403,
    USER_NOT_FOUND: 404,
    USER_DELETED: 404,
    AMBIGUOUS_NAME: 409,
    LAST_ADMIN: 409,
    EMAIL_ALREADY_EXISTS: 409,
    PHONE_ALREADY_EXISTS: 409,
    INVALID_LOCATION: 422,
    ROUTINE_NOT_FOUND: 404,
    ROUTINE_ACCESS_DENIED: 403,
    ROUTINE_IN_USE: 409,
    ROUTINE_INACTIVE: 409,
    ROUTINE_STRUCTURE_NOT_FOUND: 409,
    PROGRAM_NOT_FOUND: 404,
    PROGRAM_ACCESS_DENIED: 403,
    VALIDATION_ACCESS_DENIED: 403,
    ROUTINE_ALREADY_ACCEPTED: 409,
    ROUTINE_ALREADY_REJECTED: 409,
    ROUTINE_ALREADY_VALIDATED: 409,
    LOCATION_ACCESS_DENIED: 403,
    LOCATION_ALREADY_EXISTS: 409,
    LOCATION_IN_USE: 409,
    LOCATION_NOT_FOUND: 404,
    PROGRAM_NAME_ALREADY_EXISTS: 409,
    PROGRAM_INACTIVE: 409,
    TRAINER_NOT_FOUND: 404,
    CLIENT_NOT_FOUND: 404,
    INVALID_PROGRAM_PERMISSION: 422,
    TRAINER_ACCESS_DENIED: 403,
    CLIENT_ACCESS_DENIED: 403,
    ADMIN_ACCESS_DENIED: 403,
    ENROLLMENT_NOT_FOUND: 404,
    ROUTINE_GENERATION_FORBIDDEN: 403,
    INVALID_ROUTINE_DATA: 400,
    INSUFFICIENT_EXERCISES: 422,
    INSUFFICIENT_MUSCLE_COVERAGE: 422,
    MUSCLE_GROUP_NOT_FOUND: 422,
    EXERCISE_NOT_FOUND: 404,
    ROUTINE_ASSIGNMENT_NOT_ALLOWED: 403,
    ROUTINE_NOT_APPROVED: 409,
    CLIENT_INACTIVE: 409,
    ROUTINE_ALREADY_ASSIGNED: 409,
    ENROLLMENT_REQUEST_ACCESS_DENIED: 403,
    ENROLLMENT_REQUEST_ALREADY_EXISTS: 409,
    ENROLLMENT_REQUEST_NOT_FOUND: 404,
    ENROLLMENT_REQUEST_STATE_NOT_ALLOWED: 422,
    ROUTINE_CREATION_REQUEST_ACCESS_DENIED: 403,
    ROUTINE_CREATION_REQUEST_NOT_FOUND: 404,
    ROUTINE_CREATION_REQUEST_INVALID_TRANSITION: 409,
    ROUTINE_ASSIGNMENT_NOT_FOUND: 404,
    CLIENT_ROUTINES_ACCESS_DENIED: 403,
    SESSION_ACCESS_DENIED: 403,
    SESSION_NOT_FOUND: 404,
    INVALID_SESSION_DATA: 400,
    ADJUSTMENT_REQUEST_ACCESS_DENIED: 403,
    ADJUSTMENT_REQUEST_NOT_FOUND: 404,
    ADJUSTMENT_REQUEST_ALREADY_EXISTS: 409,
    ADJUSTMENT_REQUEST_INVALID_STATE_TRANSITION: 409,
    ROUTINE_ASSIGNMENT_NOT_ACTIVE: 409,
    TRAINER_INACTIVE: 409,
    TRAINER_NOT_ELIGIBLE_FOR_ROUTINE: 422,
    SAME_ROUTINE_ADJUSTMENT: 422,
    INVALID_ADJUSTMENT_DATA: 400,
    ROUTINE_ASSIGNMENT_REQUEST_ACCESS_DENIED: 403,
    ROUTINE_ASSIGNMENT_REQUEST_ALREADY_EXISTS: 409,
    ROUTINE_ASSIGNMENT_REQUEST_NOT_FOUND: 404,
    ROUTINE_NOT_SHARED_WITH_CLIENT: 409,
    ROUTINE_ASSIGNMENT_PERMISSION_DENIED: 403,
    ROUTINE_COMPARISON_NOT_ALLOWED: 403,
    VALIDATOR_NOT_FOUND: 404,
    AUTOMATIC_ROUTINE_REPORT_ACCESS_DENIED: 403,
};

/*
 * Información de los códigos usados:
 * 401 es Unauthorized indica que la petición del cliente no puede completarse por credenciales de autenticación inválidas;
 * 403 es Forbidden significa que el server entiende la petición pero no puede autorizarla;
 * 404 es Not Found, indica que el server no puede encontrar el recurso solicitado
 * 409 es Conflict indica un conflicto entre la solicitud y el estado actual del recurso de destino
 * 422 es Unprocessable Entity: el server entiende el tipo de contenido de la entidad de la solicitud, y que la sintaxis de dicha entidad es correcta, pero que no ha podido procesar las instrucciones que contiene
 * fuente https://http.cat
 */
export function errorResponse(
    status: number,
    code: string,
    message: string,
    details?: unknown,
): IHttpResponse {
    return {
        status,
        body: {
            error: {
                code,
                message,
                ...(details === undefined ? {} : { details }),
            },
        },
    };
}
export function fromApplicationError(error: ApplicationError): IHttpResponse {
    return errorResponse(
        STATUS_BY_ERROR_CODE[error.code] ?? 400,
        error.code,
        error.message,
    );
}
export function validationError(error: ZodError): IHttpResponse {
    const details = error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
    }));
    return errorResponse(
        400,
        "INVALID_DATA",
        "Los datos enviados no son válidos.",
        details,
    );
}
export function authenticationRequired(): IHttpResponse {
    return errorResponse(
        401,
        "AUTHENTICATION_REQUIRED",
        "Debes iniciar sesión.",
    );
}
export function invalidToken(): IHttpResponse {
    return errorResponse(
        401,
        "INVALID_TOKEN",
        "El token es inválido o ha expirado.",
    );
}
// La sesión existe pero el dueño del token ya no está activo
// (fue desactivado o borrado después de iniciar sesión).
export function inactiveSession(): IHttpResponse {
    return errorResponse(403, "INACTIVE_USER", "La cuenta ya no está activa.");
}
// La sesión existe pero el dueño del token fue ELIMINADO (borrado suave).
export function deletedSession(): IHttpResponse {
    return fromApplicationError(new UserDeletedError());
}
export const ok = (body: unknown): IHttpResponse => ({ status: 200, body });
export const created = (body: unknown): IHttpResponse => ({
    status: 201,
    body,
});
export const noContent = (): IHttpResponse => ({ status: 204 });

/*
 * 200 es OK: la solicitud se ha realizado correctamente
 * 201 es Created: la solicitud se ha realizado correctamente y ha dado lugar a la creación de un recurso
 * 204 es No Content: una solicitud se ha realizado correctamente, pero que el cliente no necesita abandonar la página actual
 */
