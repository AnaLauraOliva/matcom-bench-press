import { ApplicationError } from "../shared/application-errors.js";

// El actor no puede crear, consultar o gestionar solicitudes de creación de rutinas.
export class RoutineCreationRequestAccessDeniedError extends ApplicationError {
    readonly code = "ROUTINE_CREATION_REQUEST_ACCESS_DENIED";

    constructor(
        message = "No tienes permiso para esta operación sobre solicitudes de creación de rutinas.",
    ) {
        super(message);
    }
}

// La solicitud indicada no existe.
export class RoutineCreationRequestNotFoundError extends ApplicationError {
    readonly code = "ROUTINE_CREATION_REQUEST_NOT_FOUND";

    constructor() {
        super("No existe la solicitud de creación de rutina solicitada.");
    }
}

// La solicitud ya fue aceptada o cancelada y no admite otra transición.
export class RoutineCreationRequestInvalidTransitionError extends ApplicationError {
    readonly code = "ROUTINE_CREATION_REQUEST_INVALID_TRANSITION";

    constructor() {
        super(
            "La solicitud de creación de rutina ya fue resuelta; solo se pueden gestionar solicitudes pendientes.",
        );
    }
}
