import type { Role } from "../../../domain/entities/users/role.js";
import { ApplicationError } from "../shared/application-errors.js";

export class RoutineAssignmentNotAllowedError extends ApplicationError {
    readonly code = "ROUTINE_ASSIGNMENT_NOT_ALLOWED";
    constructor(actorRole: Role) {
        super(`Un ${actorRole} no tiene permiso para gestionar asignaciones de rutinas.`);
    }
}

export class RoutineNotApprovedError extends ApplicationError {
    readonly code = "ROUTINE_NOT_APPROVED";
    constructor() {
        super(
            "La rutina no está aprobada; solo se pueden asignar rutinas aprobadas.",
        );
    }
}

export class AssignmentClientNotFoundError extends ApplicationError {
    readonly code = "CLIENT_NOT_FOUND";
    constructor() {
        super("No existe el cliente solicitado.");
    }
}

export class ClientNotActiveError extends ApplicationError {
    readonly code = "CLIENT_INACTIVE";
    constructor() {
        super("El cliente no tiene la cuenta activa.");
    }
}

export class RoutineAlreadyAssignedError extends ApplicationError {
    readonly code = "ROUTINE_ALREADY_ASSIGNED";
    constructor() {
        super("La rutina ya está asignada al cliente.");
    }
}

export class RoutineAssignmentNotFoundError extends ApplicationError {
    readonly code = "ROUTINE_ASSIGNMENT_NOT_FOUND";
    constructor() {
        super("La rutina no está asignada al cliente.");
    }
}

export class ClientRoutinesAccessDeniedError extends ApplicationError {
    readonly code = "CLIENT_ROUTINES_ACCESS_DENIED";
    constructor(actorRole: Role) {
        super(
            `Un ${actorRole} no tiene permiso para consultar las rutinas asignadas a un cliente.`,
        );
    }
}
