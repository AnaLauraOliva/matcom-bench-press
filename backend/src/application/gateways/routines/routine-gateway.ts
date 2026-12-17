import { IPendingRoutine } from "../../../domain/entities/validation/pending-routine.js";
import { IProgramGenerationTarget } from "../../../domain/entities/routines/routine-generation.js";
import { IRegisterRoutineValidationResult } from "../../../domain/entities/validation/routine-validation-result.js";
import { IRoutineValidationHistoryEntry } from "../../../domain/entities/validation/routine-validation-history.js";
import {
    IGenerationParameters,
    IRoutineSummary,
    RoutineValidationStatus,
} from "../../../domain/entities/routines/routine-summary.js";
import { IUserActor } from "../../../domain/entities/users/user-actor.js";
import {
    IRoutineAccessFacts,
    RoutineAccessScope,
} from "../../../domain/policies/routines/routine-access-policy.js";

export interface INewRoutineData {
    readonly name: string;
    readonly creatorId: number;
    readonly parameters: IGenerationParameters;
    readonly programIds: readonly number[];
    readonly exerciseIds: readonly number[];
}

// Datos que se reemplazan al modificar manualmente una rutina. El creador y la
// fecha no cambian.
export interface IUpdateRoutineData {
    readonly name: string;
    readonly parameters: IGenerationParameters;
    readonly programIds: readonly number[];
    readonly exerciseIds: readonly number[];
}

export interface IRoutineEditState {
    readonly routine: IRoutineSummary;
    readonly programIds: readonly number[];
    readonly exerciseIds: readonly number[];
}

// Campos ordenables del historial de validación. `id` es el identificador del
// evento, que mantiene el orden real aunque dos eventos compartan fecha.
export const ROUTINE_VALIDATION_HISTORY_SORT_FIELDS = [
    "id",
    "date",
    "state",
    "actorName",
] as const;

export type RoutineValidationHistorySortField =
    (typeof ROUTINE_VALIDATION_HISTORY_SORT_FIELDS)[number];

export interface IRoutineValidationHistoryFilters {
    // Texto libre sobre el nombre del actor y las observaciones.
    readonly search?: string;
    readonly state?: RoutineValidationStatus;
    readonly actorId?: number;
    readonly dateFrom?: Date;
    readonly dateTo?: Date;
    readonly sortBy?: RoutineValidationHistorySortField;
    readonly sortOrder?: "asc" | "desc";
    readonly page: number;
    readonly limit: number;
}

export interface IRoutineValidationHistoryPage {
    readonly entries: readonly IRoutineValidationHistoryEntry[];
    readonly total: number;
}

export interface IRoutineWithAccess {
    readonly routine: IRoutineSummary;
    readonly facts: IRoutineAccessFacts;
}
export interface IRoutinePagination {
    readonly page: number;
    readonly limit: number;
    readonly sortBy?: RoutineSortField | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
}

export interface IListRoutinesPage {
    readonly routines: readonly IRoutineSummary[];
    readonly total: number;
}

export interface IListPendingRoutinesPage {
    readonly routines: readonly IPendingRoutine[];
    readonly total: number;
}

// Vista de las rutinas de un programa para un cliente:
// - assigned: solo las que tiene asignadas (valor por defecto)
// - all: todas las rutinas del programa
// - not_assigned: solo las que todavía no tiene asignadas
export const ROUTINE_ASSIGNMENT_FILTERS = [
    "assigned",
    "all",
    "not_assigned",
] as const;

export type RoutineAssignmentFilter =
    (typeof ROUTINE_ASSIGNMENT_FILTERS)[number];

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
    // Solo lo usa el cliente: decide qué rutinas ve del programa. El interactor
    // completa assignmentClientId con el id del actor.
    readonly assignment?: RoutineAssignmentFilter;
    readonly assignmentClientId?: number;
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

export const ROUTINE_SORT_FIELDS = [
    "id",
    "date",
    "name",
    "strength",
    "cardio",
    "flexibility",
    "exercisesNumber",
    "validationDate",
    "validationStatus",
    "validatorName",
    "validationObservations",
    "creatorName",
    "creatorSpecialty",
    "assignedClientsCount",
    "automaticGeneration",
    "is_deleted",
    "assignmentState",
    "active",
] as const;

export type RoutineSortField = (typeof ROUTINE_SORT_FIELDS)[number];

export const PENDING_ROUTINE_SORT_FIELDS = [
    "id",
    "name",
    "date",
    "creatorName",
    "programName",
] as const;
export type PendingRoutineSortField =
    (typeof PENDING_ROUTINE_SORT_FIELDS)[number];
export interface IPendingRoutineSort {
    readonly sortBy?: PendingRoutineSortField | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
}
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
        order?: IPendingRoutineSort,
    ): Promise<IListPendingRoutinesPage>;
    registerRoutineValidation(
        idRoutine: number,
        idTrainer: number,
        approved: boolean,
        observations: string,
    ): Promise<IRegisterRoutineValidationResult>;
    findValidationHistory(
        idRoutine: number,
        filters: IRoutineValidationHistoryFilters,
    ): Promise<IRoutineValidationHistoryPage>;
    // Indica si el actor registró algún evento de validación (Aprobada o
    // Rechazada) en la rutina. Se usa para el alcance del historial.
    hasValidationAction(idRoutine: number, actorId: number): Promise<boolean>;
    // Si la rutina estaba rechazada, borra su fila de Validar_Rutina y deja el
    // evento Pendiente en el historial. Si está pendiente no hace nada.
    markModifiedRoutineAsPending(
        idRoutine: number,
        idActor: number,
    ): Promise<void>;
    findProgramsForGeneration(
        trainerId: number,
        programIds: readonly number[],
    ): Promise<readonly IProgramGenerationTarget[]>;
    findByIdForEdit(routineId: number): Promise<IRoutineEditState | null>;
    create(data: INewRoutineData, automatic: boolean): Promise<IRoutineSummary>;
    update(routineId: number, data: IUpdateRoutineData): Promise<IRoutineSummary>;
    // Indica si la rutina tiene al menos una asignación en estado Activo. Una
    // rutina con asignaciones activas no puede eliminarse.
    hasActiveAssignment(routineId: number): Promise<boolean>;
    deactivateById(routineId: number): Promise<void>;
    deleteById(routineId: number): Promise<void>;
    // Identificadores de todas las rutinas. Permite comparar PostgreSQL con
    // las estructuras de MongoDB y detectar huérfanas.
    listRoutineIds(): Promise<readonly number[]>;
}
