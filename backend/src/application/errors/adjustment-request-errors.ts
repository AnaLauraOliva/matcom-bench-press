import { ApplicationError } from "./application-errors.js";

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
    constructor(requestId: number) {
        super(`No existe la solicitud de ajuste con id ${requestId}.`);
    }
}

export class AdjustmentRequestAlreadyExistsError extends ApplicationError {
    readonly code = "ADJUSTMENT_REQUEST_ALREADY_EXISTS";
    constructor(routineId: number) {
        super(
            `Ya existe una solicitud de ajuste abierta para la rutina ${routineId}.`,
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
    constructor(routineId: number) {
        super(
            `La rutina ${routineId} no está asignada en estado Activo para solicitar un ajuste.`,
        );
    }
}

export class TrainerInactiveError extends ApplicationError {
    readonly code = "TRAINER_INACTIVE";
    constructor(trainerId: number) {
        super(`El entrenador ${trainerId} no tiene la cuenta activa.`);
    }
}

export class TrainerNotEligibleForRoutineError extends ApplicationError {
    readonly code = "TRAINER_NOT_ELIGIBLE_FOR_ROUTINE";
    constructor(trainerId: number, routineId: number) {
        super(
            `El entrenador ${trainerId} no tiene permisos en ninguno de los programas de la rutina ${routineId}.`,
        );
    }
}

export class SameRoutineAdjustmentError extends ApplicationError {
    readonly code = "SAME_ROUTINE_ADJUSTMENT";
    constructor(routineId: number) {
        super(
            `La nueva rutina no puede ser la misma rutina original (${routineId}).`,
        );
    }
}

export class InvalidAdjustmentDataError extends ApplicationError {
    readonly code = "INVALID_ADJUSTMENT_DATA";
    constructor(message: string) {
        super(message);
    }
}
