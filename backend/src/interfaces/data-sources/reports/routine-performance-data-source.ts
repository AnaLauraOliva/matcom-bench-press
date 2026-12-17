import type { ExerciseIntensity } from "../../../domain/entities/exercises/exercise.js";
import type { IRoutinePerformanceFilters } from "../../../domain/entities/reports/routine-performance.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import type { IRoutineAccessFacts } from "../../../domain/policies/routines/routine-access-policy.js";
import type { SessionAccessScope } from "../../../domain/policies/sessions/session-policy.js";

export interface IRoutineAccessCheckRecord {
    readonly exists: boolean;
    readonly facts: IRoutineAccessFacts;
}

export interface IRoutinePerformanceProgramRecord {
    readonly idProgram: number;
    readonly name: string;
}

export interface IRoutinePerformanceExerciseRecord {
    readonly idExercise: number;
    readonly name: string;
    readonly intensity: ExerciseIntensity;
}

export interface IRoutinePerformanceRoutineRecord {
    readonly idRoutine: number;
    readonly name: string;
    readonly programs: readonly IRoutinePerformanceProgramRecord[];
    readonly exercises: readonly IRoutinePerformanceExerciseRecord[];
}

export interface IRoutinePerformanceSessionRecord {
    readonly idSession: number;
    readonly idRoutine: number;
    readonly idClient: number;
    readonly clientName: string;
    readonly exercises: readonly {
        readonly idExercise: number;
        readonly exerciseName: string;
        readonly intensity: ExerciseIntensity;
        readonly completed: boolean;
    }[];
}

export interface IRoutinePerformanceDataSource {
    programExists(idProgram: number): Promise<boolean>;
    hasProgramAccess(scope: SessionAccessScope, idProgram: number): Promise<boolean>;
    checkRoutineAccess(
        actor: IUserActor,
        idRoutine: number,
    ): Promise<IRoutineAccessCheckRecord>;
    clientExistsInScope(scope: SessionAccessScope, idClient: number): Promise<boolean>;
    findRoutines(
        scope: SessionAccessScope,
        filters: IRoutinePerformanceFilters,
    ): Promise<readonly IRoutinePerformanceRoutineRecord[]>;
    findSessions(
        scope: SessionAccessScope,
        routineIds: readonly number[],
        filters: IRoutinePerformanceFilters,
    ): Promise<readonly IRoutinePerformanceSessionRecord[]>;
}
