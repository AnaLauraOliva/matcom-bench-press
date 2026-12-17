import type { ExerciseIntensity } from "../../../domain/entities/exercises/exercise.js";
import type { IPerformanceFilters } from "../../../domain/entities/reports/intensity-performance.js";
import type { SessionAccessScope } from "../../../domain/policies/sessions/session-policy.js";

export interface IPerformanceProgramRecord {
    readonly idProgram: number;
    readonly name: string;
}

export interface IPerformanceSessionRecord {
    readonly idClient: number;
    readonly clientName: string;
    readonly idPrograms: readonly number[];
    readonly exercises: readonly {
        readonly intensity: ExerciseIntensity;
        readonly completed: boolean;
    }[];
}

export interface IIntensityPerformanceDataSource {
    programExists(idProgram: number): Promise<boolean>;
    findPrograms(scope: SessionAccessScope, idProgram?: number): Promise<readonly IPerformanceProgramRecord[]>;
    findSessions(
        idPrograms: readonly number[],
        filters: IPerformanceFilters,
    ): Promise<readonly IPerformanceSessionRecord[]>;
}
