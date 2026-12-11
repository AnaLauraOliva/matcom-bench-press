import type { Role } from "../../domain/entities/role.js";
import { ApplicationError } from "./application-errors.js";

export class RoutineAssignmentNotAllowedError extends ApplicationError {
    readonly code = "ROUTINE_ASSIGNMENT_NOT_ALLOWED";
    constructor(actorRole: Role) {
        super(`Un ${actorRole} no tiene permiso para gestionar asignaciones de rutinas.`);
    }
}

export class RoutineNotApprovedError extends ApplicationError {
    readonly code = "ROUTINE_NOT_APPROVED";
    constructor(routineId: number) {
        super(
            `La rutina ${routineId} no está aprobada, solo se pueden asignar rutinas aprobadas.`,
        );
    }
}

export class AssignmentClientNotFoundError extends ApplicationError {
    readonly code = "CLIENT_NOT_FOUND";
    constructor(clientId: number) {
        super(`No existe el cliente con id ${clientId}.`);
    }
}

export class ClientNotActiveError extends ApplicationError {
    readonly code = "CLIENT_INACTIVE";
    constructor(clientId: number) {
        super(`El cliente ${clientId} no tiene la cuenta activa.`);
    }
}

export class RoutineAlreadyAssignedError extends ApplicationError {
    readonly code = "ROUTINE_ALREADY_ASSIGNED";
    constructor(routineId: number, clientId: number) {
        super(`La rutina ${routineId} ya está asignada al cliente ${clientId}.`);
    }
}

export class RoutineAssignmentNotFoundError extends ApplicationError {
    readonly code = "ROUTINE_ASSIGNMENT_NOT_FOUND";
    constructor(routineId: number, clientId: number) {
        super(`La rutina ${routineId} no está asignada al cliente ${clientId}.`);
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
