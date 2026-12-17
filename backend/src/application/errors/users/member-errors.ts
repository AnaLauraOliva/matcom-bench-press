import { ApplicationError } from "../shared/application-errors.js";

// El actor no puede consultar la lista de todos los usuarios
export class UserListAccessDeniedError extends ApplicationError {
    readonly code = "USER_ACCESS_DENIED";
    constructor() {
        super("El usuario no tiene permiso para consultar la lista de usuarios.");
    }
}
// El actor no puede consultar esa información de entrenadores
export class TrainerAccessDeniedError extends ApplicationError {
    readonly code = "TRAINER_ACCESS_DENIED";
    constructor() {
        super("El usuario no tiene permiso para consultar esa información del entrenador.");
    }
}
// El actor no puede consultar o gestionar esa información de clientes
export class ClientAccessDeniedError extends ApplicationError {
    readonly code = "CLIENT_ACCESS_DENIED";
    constructor() {
        super("El usuario no tiene permiso para esta operación sobre clientes.");
    }
}
// El cliente no está inscrito en el programa
export class EnrollmentNotFoundError extends ApplicationError {
    readonly code = "ENROLLMENT_NOT_FOUND";
    constructor() {
        super("El cliente no está inscrito en el programa.");
    }
}
