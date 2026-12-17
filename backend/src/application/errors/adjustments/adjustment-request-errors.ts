import { ApplicationError } from "../shared/application-errors.js";

export class AdjustmentRequestAccessDeniedError extends ApplicationError {
    readonly code = "ADJUSTMENT_REQUEST_ACCESS_DENIED";
    constructor(
        message = "No tienes permiso para realizar esta acción sobre la solicitud de ajuste.",
    ) {
        super(message);
    }
}

export class AdjustmentRequestNotFoundError extends ApplicationError {
    readonly code = "ADJUSTMENT_REQUEST_NOT_FOUND";
    constructor() {
        super("No existe la solicitud de ajuste solicitada.");
    }
}

export class AdjustmentRequestAlreadyExistsError extends ApplicationError {
    readonly code = "ADJUSTMENT_REQUEST_ALREADY_EXISTS";
    constructor() {
        super(
            "Ya existe una solicitud de ajuste abierta para la rutina.",
        );
    }
}

export class AdjustmentRequestInvalidTransitionError extends ApplicationError {
    readonly code = "ADJUSTMENT_REQUEST_INVALID_STATE_TRANSITION";
    constructor(fromState: string, toState: string) {
        super(
            `No se puede cambiar una solicitud de ajuste de estado "${fromState}" a "${toState}".`,
        );
    }
}

export class RoutineAssignmentNotActiveError extends ApplicationError {
    readonly code = "ROUTINE_ASSIGNMENT_NOT_ACTIVE";
    constructor() {
        super(
            "La rutina no está asignada en estado Activo para solicitar un ajuste.",
        );
    }
}

export class TrainerInactiveError extends ApplicationError {
    readonly code = "TRAINER_INACTIVE";
    constructor() {
        super("El entrenador no tiene la cuenta activa.");
    }
}

export class TrainerNotEligibleForRoutineError extends ApplicationError {
    readonly code = "TRAINER_NOT_ELIGIBLE_FOR_ROUTINE";
    constructor() {
        super(
            "El entrenador no tiene permisos en ninguno de los programas de la rutina.",
        );
    }
}

export class SameRoutineAdjustmentError extends ApplicationError {
    readonly code = "SAME_ROUTINE_ADJUSTMENT";
    constructor() {
        super(
            "La nueva rutina no puede ser la misma rutina original.",
        );
    }
}

export class InvalidAdjustmentDataError extends ApplicationError {
    readonly code = "INVALID_ADJUSTMENT_DATA";
    constructor(message: string) {
        super(message);
    }
}
