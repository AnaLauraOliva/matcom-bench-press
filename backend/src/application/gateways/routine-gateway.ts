import {
    AcceptRoutineOutcome,
    IAcceptedRoutine,
} from "../../domain/entities/accepted-routine.js";
import { IPendingRoutine } from "../../domain/entities/pending-routine.js";
import { IRoutineSummary } from "../../domain/entities/routine-summary.js";
import { IUserActor } from "../../domain/entities/user-actor.js";
import {
    IRoutineAccessFacts,
    RoutineAccessScope,
} from "../../domain/policies/routine-access-policy.js";

export interface IRoutineWithAccess {
    readonly routine: IRoutineSummary;
    readonly facts: IRoutineAccessFacts;
}
export interface IRoutinePagination {
    readonly page: number;
    readonly limit: number;
}

export interface IListRoutinesPage {
    readonly routines: readonly IRoutineSummary[];
    readonly total: number;
}

export interface IListPendingRoutinesPage {
    readonly routines: readonly IPendingRoutine[];
    readonly total: number;
}

export interface IAcceptRoutineResult {
    readonly outcome: AcceptRoutineOutcome;
    readonly routine: IAcceptedRoutine | null;
}

// Filtros de rutina por programa
// Todos los filtros son opcionales, si no se especifica ninguno, se devolverán todas las rutinas
export interface IRoutineFilters {
    // Filtros de identidad y texto
    readonly search?: string;
    readonly creatorId?: number;
    readonly creatorName?: string;
    // Filtos de validación
    readonly validationStatus?: "Pendiente" | "Aprobada" | "Rechazada";
    readonly validatorId?: number;
    readonly validationDateTo?: Date;
    readonly validationDateFrom?: Date;
    // Filtros de fecha de la rutina
    readonly dateFrom?: Date;
    readonly dateTo?: Date;
    // Filtros de asignación de la rutina
    readonly assignedClientId?: number;
    // Filtros de parámetros de generación de la rutina
    readonly minStrength?: number;
    readonly maxStrength?: number;
    readonly minCardio?: number;
    readonly maxCardio?: number;
    readonly minFlexibility?: number;
    readonly maxFlexibility?: number;
    readonly minExercisesNumber?: number;
    readonly maxExercisesNumber?: number;
    // Orden
    readonly sortBy?: RoutineSortField;
    readonly sortOrder?: "asc" | "desc";
}

export type RoutineSortField =
    | "date"
    | "name"
    | "strength"
    | "cardio"
    | "flexibility"
    | "exercisesNumber"
    | "validationDate";
export interface IRoutineGateway {
    findByIdWithAccess(
        actor: IUserActor,
        routineId: number,
    ): Promise<IRoutineWithAccess | null>;
    findManyByScope(
        scope: RoutineAccessScope,
        pagination: IRoutinePagination,
    ): Promise<IListRoutinesPage>;
    findManyByProgram(
        programId: number,
        filters: IRoutineFilters,
        pagination: IRoutinePagination,
    ): Promise<IListRoutinesPage>;
    findPendingByValidationPermission(
        idTrainer: number,
        pagination: IRoutinePagination,
    ): Promise<IListPendingRoutinesPage>;
    acceptRoutine(
        idRoutine: number,
        idTrainer: number,
    ): Promise<IAcceptRoutineResult>;
}
