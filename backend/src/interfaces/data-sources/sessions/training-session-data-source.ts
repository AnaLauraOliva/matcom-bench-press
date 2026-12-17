import type { ISessionFilters } from "../../../application/gateways/sessions/training-session-gateway.js";
import type { ISessionProgramInfo } from "../../../domain/entities/sessions/training-session.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import type { SessionAccessScope } from "../../../domain/policies/sessions/session-policy.js";

/** Registro crudo de un ejercicio ejecutado dentro de una sesión. */
export interface ISessionExerciseRecord {
    readonly idExercise: number;
    readonly exerciseName: string;
    readonly completed: boolean;
    readonly notes: string | null;
}

/** Datos crudos para insertar un ejercicio ejecutado dentro de una sesión. */
export interface INewSessionExerciseRecordData {
    readonly idExercise: number;
    readonly completed: boolean;
    readonly notes: string | null;
}

/** Registro crudo de una sesión de entrenamiento proveniente de persistencia. */
export interface ITrainingSessionRecord {
    readonly idSession: number;
    readonly idClient: number;
    readonly clientName: string;
    readonly idRoutine: number;
    readonly routineName: string;
    readonly programs: readonly ISessionProgramInfo[];
    readonly date: Date;
    readonly duration: Date;
    readonly observations: string | null;
    readonly exercises: readonly ISessionExerciseRecord[];
    readonly totalRoutineExercises: number;
    readonly completionRate: number;
}

/** Datos crudos para insertar una sesión en la fuente de datos. */
export interface INewTrainingSessionRecordData {
    readonly idClient: number;
    readonly idRoutine: number;
    readonly date: Date;
    readonly duration: Date;
    readonly observations: string | null;
    readonly exercises: readonly INewSessionExerciseRecordData[];
    readonly totalRoutineExercises: number;
    readonly completionRate: number;
}

/** Página de registros crudos de sesiones. */
export interface ITrainingSessionRecordPage {
    readonly items: readonly ITrainingSessionRecord[];
    readonly total: number;
}

/** Registro crudo de sesión junto con permisos del actor sobre sus programas. */
export interface ITrainingSessionWithAccessRecord {
    readonly record: ITrainingSessionRecord;
    readonly hasGenerationPermission: boolean;
    readonly hasValidationPermission: boolean;
}

/** Contrato de acceso a datos para sesiones de entrenamiento. */
export interface ITrainingSessionDataSource {
    findRoutineExerciseIds(idRoutine: number): Promise<readonly number[]>;
    insert(
        data: INewTrainingSessionRecordData,
    ): Promise<ITrainingSessionRecord>;
    findManyByScope(
        scope: SessionAccessScope,
        filters: ISessionFilters,
    ): Promise<ITrainingSessionRecordPage>;
    findByIdWithAccess(
        actor: IUserActor,
        idSession: number,
    ): Promise<ITrainingSessionWithAccessRecord | null>;
}
