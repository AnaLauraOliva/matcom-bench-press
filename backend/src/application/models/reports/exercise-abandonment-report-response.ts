import type {
    IAbandonmentCreator,
    IAbandonmentProgram,
    IExerciseAbandonmentReport,
    IExerciseAbandonmentRow,
} from "../../../domain/entities/reports/exercise-abandonment-report.js";

export type IExerciseAbandonmentRowResponse = IExerciseAbandonmentRow;

export interface IExerciseAbandonmentReportResponse {
    readonly generatedAt: Date;
    readonly period: {
        readonly months: number;
        readonly cutoffDate: Date;
    };
    readonly summary: {
        readonly exercisesAnalyzed: number;
        readonly assignments: number;
        readonly abandonedAssignments: number;
        readonly abandonmentRate: number;
    };
    readonly exercises: readonly IExerciseAbandonmentRowResponse[];
}

// Copia campo por campo: lo que no está aquí, no sale hacia el front.
export function toExerciseAbandonmentReportResponse(
    report: IExerciseAbandonmentReport,
): IExerciseAbandonmentReportResponse {
    return {
        generatedAt: report.generatedAt,
        period: {
            months: report.period.months,
            cutoffDate: report.period.cutoffDate,
        },
        summary: {
            exercisesAnalyzed: report.summary.exercisesAnalyzed,
            assignments: report.summary.assignments,
            abandonedAssignments: report.summary.abandonedAssignments,
            abandonmentRate: report.summary.abandonmentRate,
        },
        exercises: report.exercises.map(toRowResponse),
    };
}

function toRowResponse(
    row: IExerciseAbandonmentRow,
): IExerciseAbandonmentRowResponse {
    return {
        rank: row.rank,
        exerciseId: row.exerciseId,
        name: row.name,
        creator: toCreator(row.creator),
        programs: row.programs.map(toProgram),
        assignedClients: row.assignedClients,
        abandonedClients: row.abandonedClients,
        abandonmentRate: row.abandonmentRate,
    };
}

function toCreator(creator: IAbandonmentCreator): IAbandonmentCreator {
    return { id: creator.id, name: creator.name };
}

function toProgram(program: IAbandonmentProgram): IAbandonmentProgram {
    return { id: program.id, name: program.name };
}
