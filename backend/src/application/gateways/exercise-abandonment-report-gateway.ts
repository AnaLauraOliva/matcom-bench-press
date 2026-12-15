import type { IExerciseAbandonmentData } from "../../domain/entities/exercise-abandonment-report.js";
import type { SessionAccessScope } from "../../domain/policies/session-policy.js";

export interface IExerciseAbandonmentReportFilters {
    readonly programId?: number;
}

export interface IExerciseAbandonmentReportGateway {
    // Ejercicios con asignaciones activas dentro del alcance del actor.
    findExercises(
        scope: SessionAccessScope,
        filters: IExerciseAbandonmentReportFilters,
    ): Promise<readonly IExerciseAbandonmentData[]>;
}
