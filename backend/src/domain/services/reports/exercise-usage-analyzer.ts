import {
    EXERCISE_INTENSITIES,
} from "../../entities/exercises/exercise.js";
import type {
    ExerciseUsageSortField,
    IExerciseUsage,
    IExerciseUsageAnalysis,
    IExerciseUsageFilters,
    IExerciseUsageItem,
    IExerciseUsageSort,
    IProgramExerciseUsage,
    IUsageByIntensity,
    IUsageByMuscleGroup,
    UsageIntensitySortField,
    UsageMuscleGroupSortField,
} from "../../entities/reports/program-exercise-usage.js";
import type { SortDirection } from "../../entities/shared/sort.js";
import {
    compareNumbers,
    compareStrings,
    resolveDirection,
} from "../shared/sorting.js";

const ASCENDING_BY_DEFAULT = new Set<string>([
    "exerciseId",
    "name",
    "intensity",
    "muscleGroupId",
]);

/**
 * Servicio puro: ordena los ejercicios más utilizados de un programa y los clasifica
 * por nivel de intensidad y por grupo muscular. No consulta nada.
 */
export class ExerciseUsageAnalyzer {
    analyze(
        data: IProgramExerciseUsage,
        filters: IExerciseUsageFilters,
        sort: IExerciseUsageSort = {},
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
                    a.name.localeCompare(b.name, "es", {
                        sensitivity: "base",
                    }),
            );

        // Primero se elige el top por uso (el ranking real) y después se ordena
        // esa selección para mostrarla. `rank` refleja la posición visual.
        const toItems = (
            list: readonly IExerciseUsage[],
            mode: "general" | "inner",
        ): IExerciseUsageItem[] =>
            sortUsageItems(
                list,
                filters.limit,
                mode === "general" ? sort.sortBy : sort.exerciseSortBy,
                mode === "general" ? sort.sortOrder : sort.exerciseSortOrder,
                total,
            );

        // ---- Por intensidad ----
        const levels = filters.intensity
            ? [filters.intensity]
            : EXERCISE_INTENSITIES;
        const intensityGroups: IUsageByIntensity[] = levels.map((intensity) => {
            const list = sorted.filter(
                (usage) => usage.intensity === intensity,
            );
            return {
                intensity,
                distinctExercises: list.length,
                totalUses: sum(list.map((usage) => usage.routinesCount)),
                exercises: toItems(list, "inner"),
            };
        });

        // ---- Por grupo muscular (un ejercicio cuenta en cada uno de sus grupos) ----
        const groups = new Map<
            number,
            { name: string; list: IExerciseUsage[] }
        >();
        for (const usage of sorted) {
            for (const group of usage.muscleGroups) {
                if (
                    filters.muscleGroupId !== undefined &&
                    group.id !== filters.muscleGroupId
                ) {
                    continue;
                }
                const entry = groups.get(group.id) ?? {
                    name: group.name,
                    list: [],
                };
                entry.list.push(usage);
                groups.set(group.id, entry);
            }
        }
        const muscleGroups: IUsageByMuscleGroup[] = [...groups.entries()]
            .map(([muscleGroupId, { name, list }]) => ({
                muscleGroupId,
                name,
                distinctExercises: list.length,
                totalUses: sum(list.map((usage) => usage.routinesCount)),
                exercises: toItems(list, "inner"),
            }))
            .sort(
                (a, b) =>
                    b.totalUses - a.totalUses ||
                    a.name.localeCompare(b.name, "es", {
                        sensitivity: "base",
                    }),
            );

        // ---- Resumen para gráficos (sobre todo el conjunto filtrado, antes de `limit`) ----
        const totalUses = sum(sorted.map((usage) => usage.routinesCount));
        const groupUsesTotal = sum(
            muscleGroups.map((group) => group.totalUses),
        );

        return {
            totalFinalRoutines: total,
            exercises: toItems(sorted, "general"),
            byIntensity: sortIntensityGroups(intensityGroups, sort),
            byMuscleGroup: sortMuscleGroups(muscleGroups, sort),
            // El resumen conserva el orden natural: no es una tabla ordenable.
            summary: {
                totalFinalRoutines: total,
                distinctExercises: sorted.length,
                totalUses,
                usageByIntensity: intensityGroups.map((level) => ({
                    intensity: level.intensity,
                    exercises: level.distinctExercises,
                    uses: level.totalUses,
                    percentage: percent(level.totalUses, totalUses),
                })),
                usageByMuscleGroup: muscleGroups.map((group) => ({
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

function sortUsageItems(
    list: readonly IExerciseUsage[],
    limit: number,
    field: ExerciseUsageSortField | undefined,
    order: SortDirection | undefined,
    total: number,
): IExerciseUsageItem[] {
    const top = list.slice(0, limit);
    const ordered =
        field === undefined
            ? top
            : [...top].sort(
                  (a, b) =>
                      compareUsageField(field, a, b, order, total) ||
                      compareStrings(a.name, b.name, "asc") ||
                      a.exerciseId - b.exerciseId,
              );
    return ordered.map((usage, index) => ({
        rank: index + 1,
        exerciseId: usage.exerciseId,
        name: usage.name,
        intensity: usage.intensity,
        muscleGroups: usage.muscleGroups,
        routinesCount: usage.routinesCount,
        usagePercentage: percent(usage.routinesCount, total),
    }));
}

function sortIntensityGroups(
    groups: readonly IUsageByIntensity[],
    sort: IExerciseUsageSort,
): IUsageByIntensity[] {
    const field = sort.intensitySortBy;
    if (field === undefined) return [...groups];
    const direction = resolveDirection(
        sort.intensitySortOrder,
        field,
        ASCENDING_BY_DEFAULT,
    );
    return [...groups].sort(
        (a, b) =>
            compareIntensityGroupField(field, a, b, direction) ||
            compareStrings(a.intensity, b.intensity, "asc"),
    );
}

function sortMuscleGroups(
    groups: readonly IUsageByMuscleGroup[],
    sort: IExerciseUsageSort,
): IUsageByMuscleGroup[] {
    const field = sort.muscleGroupSortBy;
    if (field === undefined) return [...groups];
    const direction = resolveDirection(
        sort.muscleGroupSortOrder,
        field,
        ASCENDING_BY_DEFAULT,
    );
    return [...groups].sort(
        (a, b) =>
            compareMuscleGroupField(field, a, b, direction) ||
            a.name.localeCompare(b.name, "es", { sensitivity: "base" }),
    );
}

function compareUsageField(
    field: ExerciseUsageSortField,
    a: IExerciseUsage,
    b: IExerciseUsage,
    direction: SortDirection | undefined,
    total: number,
): number {
    const dir = resolveDirection(direction, field, ASCENDING_BY_DEFAULT);
    switch (field) {
        case "exerciseId":
            return compareNumbers(a.exerciseId, b.exerciseId, dir);
        case "name":
            return compareStrings(a.name, b.name, dir);
        case "intensity":
            return compareStrings(a.intensity, b.intensity, dir);
        case "routinesCount":
            return compareNumbers(a.routinesCount, b.routinesCount, dir);
        case "usagePercentage":
            return compareNumbers(
                percent(a.routinesCount, total),
                percent(b.routinesCount, total),
                dir,
            );
        default:
            return 0;
    }
}

function compareIntensityGroupField(
    field: UsageIntensitySortField,
    a: IUsageByIntensity,
    b: IUsageByIntensity,
    direction: SortDirection,
): number {
    switch (field) {
        case "intensity":
            return compareStrings(a.intensity, b.intensity, direction);
        case "distinctExercises":
            return compareNumbers(
                a.distinctExercises,
                b.distinctExercises,
                direction,
            );
        case "totalUses":
            return compareNumbers(a.totalUses, b.totalUses, direction);
        default:
            return 0;
    }
}

function compareMuscleGroupField(
    field: UsageMuscleGroupSortField,
    a: IUsageByMuscleGroup,
    b: IUsageByMuscleGroup,
    direction: SortDirection,
): number {
    switch (field) {
        case "muscleGroupId":
            return compareNumbers(
                a.muscleGroupId,
                b.muscleGroupId,
                direction,
            );
        case "name":
            return compareStrings(a.name, b.name, direction);
        case "distinctExercises":
            return compareNumbers(
                a.distinctExercises,
                b.distinctExercises,
                direction,
            );
        case "totalUses":
            return compareNumbers(a.totalUses, b.totalUses, direction);
        default:
            return 0;
    }
}

function sum(values: readonly number[]): number {
    return values.reduce((acc, value) => acc + value, 0);
}

function percent(part: number, total: number): number {
    return total > 0 ? Math.round((part / total) * 1000) / 10 : 0;
}
