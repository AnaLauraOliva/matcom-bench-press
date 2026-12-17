import type { ExerciseIntensity } from "../../../domain/entities/exercises/exercise.js";
import type {
    IExerciseUsageAnalysis,
    IExerciseUsageItem,
    IExerciseUsageSummary,
} from "../../../domain/entities/reports/program-exercise-usage.js";
import type { IProgramSummaryResponse } from "../programs/program-summary-response.js";

export interface IExerciseUsageItemResponse {
    readonly rank: number;
    readonly exerciseId: number;
    readonly name: string;
    readonly intensity: ExerciseIntensity;
    readonly muscleGroups: readonly { readonly id: number; readonly name: string }[];
    readonly routinesCount: number;
    readonly usagePercentage: number;
}

export interface IProgramTopExercisesResponse {
    readonly program: IProgramSummaryResponse;
    readonly totalFinalRoutines: number;
    readonly exercises: readonly IExerciseUsageItemResponse[];
    readonly byIntensity: readonly {
        readonly intensity: ExerciseIntensity;
        readonly distinctExercises: number;
        readonly totalUses: number;
        readonly exercises: readonly IExerciseUsageItemResponse[];
    }[];
    readonly byMuscleGroup: readonly {
        readonly muscleGroupId: number;
        readonly name: string;
        readonly distinctExercises: number;
        readonly totalUses: number;
        readonly exercises: readonly IExerciseUsageItemResponse[];
    }[];
    readonly summary: IExerciseUsageSummary;
}

function toItemResponse(item: IExerciseUsageItem): IExerciseUsageItemResponse {
    return {
        rank: item.rank,
        exerciseId: item.exerciseId,
        name: item.name,
        intensity: item.intensity,
        muscleGroups: item.muscleGroups.map(({ id, name }) => ({ id, name })),
        routinesCount: item.routinesCount,
        usagePercentage: item.usagePercentage,
    };
}

// Copia campo por campo: lo que no está aquí, no sale hacia el front
export function toProgramTopExercisesResponse(
    program: IProgramSummaryResponse,
    analysis: IExerciseUsageAnalysis,
): IProgramTopExercisesResponse {
    return {
        program,
        totalFinalRoutines: analysis.totalFinalRoutines,
        exercises: analysis.exercises.map(toItemResponse),
        byIntensity: analysis.byIntensity.map((level) => ({
            intensity: level.intensity,
            distinctExercises: level.distinctExercises,
            totalUses: level.totalUses,
            exercises: level.exercises.map(toItemResponse),
        })),
        byMuscleGroup: analysis.byMuscleGroup.map((group) => ({
            muscleGroupId: group.muscleGroupId,
            name: group.name,
            distinctExercises: group.distinctExercises,
            totalUses: group.totalUses,
            exercises: group.exercises.map(toItemResponse),
        })),
        summary: {
            totalFinalRoutines: analysis.summary.totalFinalRoutines,
            distinctExercises: analysis.summary.distinctExercises,
            totalUses: analysis.summary.totalUses,
            usageByIntensity: analysis.summary.usageByIntensity.map((u) => ({
                intensity: u.intensity,
                exercises: u.exercises,
                uses: u.uses,
                percentage: u.percentage,
            })),
            usageByMuscleGroup: analysis.summary.usageByMuscleGroup.map((u) => ({
                muscleGroupId: u.muscleGroupId,
                name: u.name,
                exercises: u.exercises,
                uses: u.uses,
                percentage: u.percentage,
            })),
        },
    };
}
