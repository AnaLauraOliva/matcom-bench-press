import { ApplicationError } from "../shared/application-errors.js";

// El actor no puede crear, consultar o rechazar solicitudes de inscripción.
export class EnrollmentRequestAccessDeniedError extends ApplicationError {
    readonly code = "ENROLLMENT_REQUEST_ACCESS_DENIED";

    constructor(
        message = "No tienes permiso para esta operación sobre solicitudes de inscripción.",
    ) {
        super(message);
    }
}

// El par cliente-programa ya tiene una solicitud pendiente.
export class EnrollmentRequestAlreadyExistsError extends ApplicationError {
    readonly code = "ENROLLMENT_REQUEST_ALREADY_EXISTS";

    constructor() {
        super(
            "El cliente ya tiene una solicitud pendiente para el programa.",
        );
    }
}

// No existe la solicitud que se intenta aceptar o rechazar.
export class EnrollmentRequestNotFoundError extends ApplicationError {
    readonly code = "ENROLLMENT_REQUEST_NOT_FOUND";

    constructor() {
        super("No existe la solicitud de inscripción solicitada.");
    }
}

// Un cliente solo puede pedir la baja o la reasignación de su propia inscripción.
export class EnrollmentRequestStateNotAllowedError extends ApplicationError {
    readonly code = "ENROLLMENT_REQUEST_STATE_NOT_ALLOWED";

    constructor(state: string) {
        super(
            `Un cliente no puede solicitar el estado "${state}" de su inscripción. Solo puede pedir la baja ("Inactivo") o la reasignación ("Activo").`,
        );
    }
}
