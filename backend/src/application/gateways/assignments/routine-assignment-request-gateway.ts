import type {
    IRoutineAssignmentRequest,
    RoutineAssignmentRequestType,
} from "../../../domain/entities/assignments/routine-assignment-request.js";
import type { IRequestableRoutine } from "../../../domain/entities/assignments/requestable-routine.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";

export const ROUTINE_ASSIGNMENT_REQUEST_SORT_FIELDS = [
    "id",
    "clientName",
    "routineName",
    "date",
    "type",
] as const;
export type RoutineAssignmentRequestSortField =
    (typeof ROUTINE_ASSIGNMENT_REQUEST_SORT_FIELDS)[number];

export interface IRoutineAssignmentRequestDateFilter {
    // Primer instante del día solicitado (inclusive).
    readonly gte: Date;
    // Primer instante del día siguiente (exclusive).
    readonly lt: Date;
}

export interface IRoutineAssignmentRequestDateRangeFilter {
    // Primer instante del rango (inclusive). Si falta, no hay cota inferior.
    readonly from?: Date;
    // Primer instante del día siguiente al último incluido (exclusive).
    readonly to?: Date;
}

export interface IRoutineAssignmentRequestFilters {
    // Texto libre sobre los campos de nombre (cliente y rutina).
    readonly search?: string | undefined;
    readonly type?: RoutineAssignmentRequestType | undefined;
    // Filtro por un día concreto (compatibilidad con la versión anterior).
    readonly date?: IRoutineAssignmentRequestDateFilter | undefined;
    // Rango de fechas; `to` es exclusivo (inicio del día siguiente).
    readonly dateRange?: IRoutineAssignmentRequestDateRangeFilter | undefined;
    readonly sortBy?: RoutineAssignmentRequestSortField | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
}

export interface IRoutineAssignmentRequestStatus {
    readonly approved: boolean;
    readonly isDeleted: boolean;
}

// Operaciones de persistencia de las solicitudes de asignación de rutinas.
export interface IRoutineAssignmentRequestGateway {
    isActiveClient(clientId: number): Promise<boolean>;
    // Rutinas que comparten al menos un programa activo con una inscripción
    // activa del cliente, para que este pueda solicitar su asignación. Se
    // devuelve un resumen ligero con sus ejercicios y programas compartidos.
    findRoutinesSharingActiveProgram(
        clientId: number,
    ): Promise<readonly IRequestableRoutine[]>;
    findRoutine(
        routineId: number,
    ): Promise<IRoutineAssignmentRequestStatus | null>;
    isRoutineAssigned(clientId: number, routineId: number): Promise<boolean>;
    // Programas en los que el cliente está inscrito y a los que pertenece la rutina.
    findSharedPrograms(
        clientId: number,
        routineId: number,
    ): Promise<number[]>;
    // El entrenador o jefe de sala atiende (genera o valida) todos los programas.
    hasPermissionInAllPrograms(
        trainerId: number,
        programIds: readonly number[],
    ): Promise<boolean>;
    exists(clientId: number, routineId: number): Promise<boolean>;
    // Devuelve null si el par cliente-rutina ya estaba registrado.
    create(
        clientId: number,
        routineId: number,
        date: Date,
        type: RoutineAssignmentRequestType,
    ): Promise<IRoutineAssignmentRequest | null>;
    // Aplica la visibilidad del actor: cliente -> propias; entrenador/jefe -> solicitudes
    // que puede atender en todos los programas compartidos; admin -> todas.
    findVisible(
        actor: IUserActor,
        filters: IRoutineAssignmentRequestFilters,
    ): Promise<IRoutineAssignmentRequest[]>;
    deleteById(requestId: number, actor: IUserActor): Promise<boolean>;
}
