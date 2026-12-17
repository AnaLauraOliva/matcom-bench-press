import type { ITrainingSession } from "../../../domain/entities/sessions/training-session.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import type { SessionAccessScope } from "../../../domain/policies/sessions/session-policy.js";

/** Datos persistibles por ejercicio ejecutado dentro de una sesión. */
export interface INewSessionExerciseData {
    readonly exerciseId: number;
    readonly completed: boolean;
    readonly notes: string | null;
}

/** Datos persistibles para crear una nueva sesión de entrenamiento. */
export interface INewTrainingSessionData {
    readonly clientId: number;
    readonly routineId: number;
    readonly date: Date;
    readonly durationMinutes: number;
    readonly observations: string | null;
    readonly exercises: readonly INewSessionExerciseData[];
    readonly totalRoutineExercises: number;
    readonly completionRate: number;
}

export const SESSION_SORT_FIELDS = [
    "id",
    "clientName",
    "routineName",
    "date",
    "durationMinutes",
    "observations",
    "executedExercisesCount",
    "completedExercisesCount",
    "totalRoutineExercises",
    "completionRate",
] as const;
export type SessionSortField = (typeof SESSION_SORT_FIELDS)[number];

/** Filtros y paginación para consultar el historial de sesiones. */
export interface ISessionFilters {
    readonly clientId?: number;
    readonly routineId?: number;
    readonly programId?: number;
    readonly dateFrom?: Date;
    readonly dateTo?: Date;
    readonly sortBy?: SessionSortField | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
    readonly page: number;
    readonly limit: number;
}

/** Página de sesiones devuelta por el gateway. */
export interface ISessionPage {
    readonly items: readonly ITrainingSession[];
    readonly total: number;
}

/** Sesión consultada junto con los hechos de acceso del actor sobre sus programas. */
export interface ISessionWithAccess {
    readonly session: ITrainingSession;
    readonly hasGenerationPermission: boolean;
    readonly hasValidationPermission: boolean;
}

/** Contrato de persistencia y consulta de sesiones de entrenamiento. */
export interface ITrainingSessionGateway {
    getRoutineExerciseIds(routineId: number): Promise<readonly number[]>;
    create(data: INewTrainingSessionData): Promise<ITrainingSession>;
    findManyByScope(
        scope: SessionAccessScope,
        filters: ISessionFilters,
    ): Promise<ISessionPage>;
    findByIdWithAccess(
        actor: IUserActor,
        sessionId: number,
    ): Promise<ISessionWithAccess | null>;
}
