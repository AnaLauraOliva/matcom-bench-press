import type {
    IRoutineCreationRequest,
    RoutineCreationRequestState,
} from "../../../domain/entities/routine-creation-requests/routine-creation-request.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";

// Campos visibles por los que se puede ordenar. Los ids (solicitud, jefe de
// sala y programa) se excluyen a propósito.
export const ROUTINE_CREATION_REQUEST_SORT_FIELDS = [
    "headTrainerName",
    "message",
    "programName",
    "state",
    "date",
] as const;
export type RoutineCreationRequestSortField =
    (typeof ROUTINE_CREATION_REQUEST_SORT_FIELDS)[number];

export interface IRoutineCreationRequestDateFilter {
    // Primer instante del día solicitado (inclusive).
    readonly gte: Date;
    // Primer instante del día siguiente (exclusive).
    readonly lt: Date;
}

export interface IRoutineCreationRequestDateRangeFilter {
    // Primer instante del rango (inclusive). Si falta, no hay cota inferior.
    readonly from?: Date;
    // Primer instante del día siguiente al último incluido (exclusive).
    readonly to?: Date;
}

export interface IRoutineCreationRequestFilters {
    // Texto libre sobre el nombre del jefe de sala, el mensaje y los programas.
    readonly search?: string | undefined;
    readonly headTrainerName?: string | undefined;
    readonly message?: string | undefined;
    readonly programName?: string | undefined;
    readonly state?: RoutineCreationRequestState | undefined;
    // Filtro por un día concreto.
    readonly date?: IRoutineCreationRequestDateFilter | undefined;
    // Rango de fechas; `to` es exclusivo (inicio del día siguiente).
    readonly dateRange?: IRoutineCreationRequestDateRangeFilter | undefined;
    readonly sortBy?: RoutineCreationRequestSortField | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
}

export interface IProgramStatus {
    readonly id: number;
    readonly name: string;
    readonly active: boolean;
}

// Operaciones de persistencia de las solicitudes para crear rutinas.
export interface IRoutineCreationRequestGateway {
    // Programas solicitados, con su nombre y si siguen activos.
    findPrograms(programIds: readonly number[]): Promise<IProgramStatus[]>;
    // El jefe de sala puede validar rutinas en TODOS los programas indicados.
    hasValidationPermissionInAll(
        headTrainerId: number,
        programIds: readonly number[],
    ): Promise<boolean>;
    // El entrenador/jefe de sala puede generar rutinas en TODOS los programas solicitados.
    hasGenerationPermissionInAll(
        trainerId: number,
        programIds: readonly number[],
    ): Promise<boolean>;
    create(
        headTrainerId: number,
        message: string,
        programIds: readonly number[],
        date: Date,
    ): Promise<IRoutineCreationRequest>;
    // Aplica la visibilidad del actor: admin -> todas; creador -> todas las
    // suyas; otros entrenadores/jefes -> solo pendientes con permiso de
    // generación en todos los programas.
    findVisible(
        actor: IUserActor,
        filters: IRoutineCreationRequestFilters,
    ): Promise<IRoutineCreationRequest[]>;
    findById(id: number): Promise<IRoutineCreationRequest | null>;
    // Cambia el estado solo si la solicitud sigue en `expectedState`.
    // Devuelve null si no había ninguna fila en ese estado (carrera o ya resuelta).
    changeState(
        id: number,
        expectedState: RoutineCreationRequestState,
        newState: RoutineCreationRequestState,
    ): Promise<IRoutineCreationRequest | null>;
}
