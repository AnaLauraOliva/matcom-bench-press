import { ApplicationError } from "./application-errors.js";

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

    constructor(id: number) {
        super(`No existe la solicitud de creación de rutina con id ${id}.`);
    }
}

// La solicitud ya fue aceptada o cancelada y no admite otra transición.
export class RoutineCreationRequestInvalidTransitionError extends ApplicationError {
    readonly code = "ROUTINE_CREATION_REQUEST_INVALID_TRANSITION";

    constructor(id: number) {
        super(
            `La solicitud de creación de rutina ${id} ya fue resuelta; solo se pueden gestionar solicitudes pendientes.`,
        );
    }
}
