import {
    EXERCISE_INTENSITIES,
} from "../entities/exercise.js";
import type {
    IExerciseUsage,
    IExerciseUsageAnalysis,
    IExerciseUsageFilters,
    IExerciseUsageItem,
    IProgramExerciseUsage,
    IUsageByMuscleGroup,
} from "../entities/program-exercise-usage.js";

/**
 * Servicio puro: ordena los ejercicios más utilizados de un programa y los clasifica
 * por nivel de intensidad y por grupo muscular. No consulta nada.
 */
export class ExerciseUsageAnalyzer {
    analyze(
        data: IProgramExerciseUsage,
        filters: IExerciseUsageFilters,
    ): IExerciseUsageAnalysis {
        const total = data.totalFinalRoutines;

        // Filtros: la intensidad restringe los ejercicios; el grupo, también
        const sorted = data.usages
            .filter(
                (usage) =>
                    (filters.intensity === undefined ||
                        usage.intensity === filters.intensity) &&
                    (filters.muscleGroupId === undefined ||
                        usage.muscleGroups.some(
                            (group) => group.id === filters.muscleGroupId,
                        )),
            )
            .sort(
                (a, b) =>
                    b.routinesCount - a.routinesCount ||
                    a.name.localeCompare(b.name),
            );

        // El puesto (rank) cuenta dentro de cada lista; `limit` recorta cada lista
        const toItems = (list: readonly IExerciseUsage[]): IExerciseUsageItem[] =>
            list.slice(0, filters.limit).map((usage, index) => ({
                rank: index + 1,
                exerciseId: usage.exerciseId,
                name: usage.name,
                intensity: usage.intensity,
                muscleGroups: usage.muscleGroups,
                routinesCount: usage.routinesCount,
                usagePercentage: percent(usage.routinesCount, total),
            }));

        // ---- Por intensidad ----
        const levels = filters.intensity ? [filters.intensity] : EXERCISE_INTENSITIES;
        const byIntensity = levels.map((intensity) => {
            const list = sorted.filter((usage) => usage.intensity === intensity);
            return {
                intensity,
                distinctExercises: list.length,
                totalUses: sum(list.map((usage) => usage.routinesCount)),
                exercises: toItems(list),
            };
        });

        // ---- Por grupo muscular (un ejercicio cuenta en cada uno de sus grupos) ----
        const groups = new Map<number, { name: string; list: IExerciseUsage[] }>();
        for (const usage of sorted) {
            for (const group of usage.muscleGroups) {
                if (
                    filters.muscleGroupId !== undefined &&
                    group.id !== filters.muscleGroupId
                ) {
                    continue;
                }
                const entry = groups.get(group.id) ?? { name: group.name, list: [] };
                entry.list.push(usage);
                groups.set(group.id, entry);
            }
        }
        const byMuscleGroup: IUsageByMuscleGroup[] = [...groups.entries()]
            .map(([muscleGroupId, { name, list }]) => ({
                muscleGroupId,
                name,
                distinctExercises: list.length,
                totalUses: sum(list.map((usage) => usage.routinesCount)),
                exercises: toItems(list),
            }))
            .sort(
                (a, b) =>
                    b.totalUses - a.totalUses || a.name.localeCompare(b.name),
            );

        // ---- Resumen para gráficos (sobre todo el conjunto filtrado, antes de `limit`) ----
        const totalUses = sum(sorted.map((usage) => usage.routinesCount));
        const groupUsesTotal = sum(byMuscleGroup.map((group) => group.totalUses));

        return {
            totalFinalRoutines: total,
            exercises: toItems(sorted),
            byIntensity,
            byMuscleGroup,
            summary: {
                totalFinalRoutines: total,
                distinctExercises: sorted.length,
                totalUses,
                usageByIntensity: byIntensity.map((level) => ({
                    intensity: level.intensity,
                    exercises: level.distinctExercises,
                    uses: level.totalUses,
                    percentage: percent(level.totalUses, totalUses),
                })),
                usageByMuscleGroup: byMuscleGroup.map((group) => ({
                    muscleGroupId: group.muscleGroupId,
                    name: group.name,
                    exercises: group.distinctExercises,
                    uses: group.totalUses,
                    percentage: percent(group.totalUses, groupUsesTotal),
                })),
            },
        };
    }
}

function sum(values: readonly number[]): number {
    return values.reduce((acc, value) => acc + value, 0);
}

function percent(part: number, total: number): number {
    return total > 0 ? Math.round((part / total) * 1000) / 10 : 0;
}
