import { ApplicationError } from "../shared/application-errors.js";

// El actor no puede crear, consultar o rechazar solicitudes de asignación.
export class RoutineAssignmentRequestAccessDeniedError extends ApplicationError {
    readonly code = "ROUTINE_ASSIGNMENT_REQUEST_ACCESS_DENIED";

    constructor(
        message = "No tienes permiso para esta operación sobre solicitudes de asignación de rutinas.",
    ) {
        super(message);
    }
}

// El par cliente-rutina ya tiene una solicitud pendiente.
export class RoutineAssignmentRequestAlreadyExistsError extends ApplicationError {
    readonly code = "ROUTINE_ASSIGNMENT_REQUEST_ALREADY_EXISTS";

    constructor() {
        super(
            "El cliente ya tiene una solicitud pendiente para la rutina.",
        );
    }
}

// No existe la solicitud que se intenta aceptar o rechazar.
export class RoutineAssignmentRequestNotFoundError extends ApplicationError {
    readonly code = "ROUTINE_ASSIGNMENT_REQUEST_NOT_FOUND";

    constructor() {
        super("No existe la solicitud de asignación solicitada.");
    }
}

// La rutina no comparte ningún programa activo con una inscripción activa del cliente.
export class RoutineNotSharedWithClientError extends ApplicationError {
    readonly code = "ROUTINE_NOT_SHARED_WITH_CLIENT";

    constructor() {
        super(
            "La rutina no comparte ningún programa activo con una inscripción activa del cliente.",
        );
    }
}

// El entrenador o jefe de sala no atiende todos los programas compartidos.
export class RoutineAssignmentPermissionDeniedError extends ApplicationError {
    readonly code = "ROUTINE_ASSIGNMENT_PERMISSION_DENIED";

    constructor() {
        super(
            "No tienes permiso en todos los programas que comparten el cliente y la rutina.",
        );
    }
}
