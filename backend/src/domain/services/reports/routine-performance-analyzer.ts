import { EXERCISE_INTENSITIES, type ExerciseIntensity } from "../../entities/exercises/exercise.js";
import type {
    ClientPerformanceSortField,
    ExercisePerformanceSortField,
    IIntensityCompletionSummary,
    IIntensityExercisePerformance,
    IntensityBreakdownSortField,
    IRoutineClientPerformance,
    IRoutineComparisonRow,
    IRoutineIntensityBreakdown,
    IRoutinePerformanceItem,
    IRoutinePerformanceReport,
    IRoutinePerformanceRoutine,
    IRoutinePerformanceSession,
    IRoutinePerformanceSort,
    IRoutineSessionExercise,
    RoutineClientComparisonStatus,
    RoutinePerformanceSortField,
    SortDirection,
} from "../../entities/reports/routine-performance.js";

const ASC_DEFAULT_FIELDS = new Set<string>([
    "routineId",
    "routineName",
    "clientId",
    "clientName",
    "level",
    "intensity",
    "exerciseId",
    "exerciseName",
]);

function defaultOrderFor(field: string): SortDirection {
    return ASC_DEFAULT_FIELDS.has(field) ? "asc" : "desc";
}

function round2(value: number): number {
    const rounded = Math.round(value * 100) / 100;
    return rounded === 0 ? 0 : rounded;
}

function completionRateOf(completed: number, planned: number): number | null {
    return planned === 0 ? null : round2((completed / planned) * 100);
}

function comparisonStatusOf(difference: number): RoutineClientComparisonStatus {
    if (difference === 0) return "IGUAL";
    return difference > 0 ? "POR_ENCIMA" : "POR_DEBAJO";
}

function compareNumbers(a: number, b: number, dir: SortDirection): number {
    return dir === "asc" ? a - b : b - a;
}

function compareNullableNumbers(
    a: number | null,
    b: number | null,
    dir: SortDirection,
): number {
    if (a === null && b === null) return 0;
    if (a === null) return 1;
    if (b === null) return -1;
    return dir === "asc" ? a - b : b - a;
}

function compareStrings(a: string, b: string, dir: SortDirection): number {
    return dir === "asc" ? a.localeCompare(b) : b.localeCompare(a);
}

function intensityRate(
    byIntensity: readonly { readonly intensity: ExerciseIntensity; readonly completionRate: number | null }[],
    target: ExerciseIntensity,
): number | null {
    return byIntensity.find((row) => row.intensity === target)?.completionRate ?? null;
}

const EXERCISE_COMPARATORS: Record<
    ExercisePerformanceSortField,
    (a: IIntensityExercisePerformance, b: IIntensityExercisePerformance, dir: SortDirection) => number
> = {
    exerciseId: (a, b, dir) => compareNumbers(a.exerciseId, b.exerciseId, dir),
    exerciseName: (a, b, dir) => compareStrings(a.exerciseName, b.exerciseName, dir),
    plannedExecutions: (a, b, dir) =>
        compareNumbers(a.plannedExecutions, b.plannedExecutions, dir),
    completedExecutions: (a, b, dir) =>
        compareNumbers(a.completedExecutions, b.completedExecutions, dir),
    completionRate: (a, b, dir) =>
        compareNullableNumbers(a.completionRate, b.completionRate, dir),
};

const INTENSITY_COMPARATORS: Record<
    IntensityBreakdownSortField,
    (a: IRoutineIntensityBreakdown, b: IRoutineIntensityBreakdown, dir: SortDirection) => number
> = {
    level: (a, b, dir) => compareNumbers(a.level, b.level, dir),
    intensity: (a, b, dir) => compareStrings(a.intensity, b.intensity, dir),
    routineExercises: (a, b, dir) =>
        compareNumbers(a.routineExercises, b.routineExercises, dir),
    plannedExecutions: (a, b, dir) =>
        compareNumbers(a.plannedExecutions, b.plannedExecutions, dir),
    completedExecutions: (a, b, dir) =>
        compareNumbers(a.completedExecutions, b.completedExecutions, dir),
    completionRate: (a, b, dir) =>
        compareNullableNumbers(a.completionRate, b.completionRate, dir),
};

const CLIENT_COMPARATORS: Record<
    ClientPerformanceSortField,
    (a: IRoutineClientPerformance, b: IRoutineClientPerformance, dir: SortDirection) => number
> = {
    clientId: (a, b, dir) => compareNumbers(a.clientId, b.clientId, dir),
    clientName: (a, b, dir) => compareStrings(a.clientName, b.clientName, dir),
    sessions: (a, b, dir) => compareNumbers(a.sessions, b.sessions, dir),
    plannedExercises: (a, b, dir) =>
        compareNumbers(a.plannedExercises, b.plannedExercises, dir),
    completedExercises: (a, b, dir) =>
        compareNumbers(a.completedExercises, b.completedExercises, dir),
    averageCompletionRate: (a, b, dir) =>
        compareNumbers(a.averageCompletionRate, b.averageCompletionRate, dir),
    differenceFromRoutineAverage: (a, b, dir) =>
        compareNumbers(a.differenceFromRoutineAverage, b.differenceFromRoutineAverage, dir),
    lowCompletionRate: (a, b, dir) =>
        compareNullableNumbers(
            intensityRate(a.byIntensity, "BAJA"),
            intensityRate(b.byIntensity, "BAJA"),
            dir,
        ),
    mediumCompletionRate: (a, b, dir) =>
        compareNullableNumbers(
            intensityRate(a.byIntensity, "MEDIA"),
            intensityRate(b.byIntensity, "MEDIA"),
            dir,
        ),
    highCompletionRate: (a, b, dir) =>
        compareNullableNumbers(
            intensityRate(a.byIntensity, "ALTA"),
            intensityRate(b.byIntensity, "ALTA"),
            dir,
        ),
};

const ROUTINE_COMPARATORS: Record<
    RoutinePerformanceSortField,
    (a: IRoutinePerformanceItem, b: IRoutinePerformanceItem, dir: SortDirection) => number
> = {
    routineId: (a, b, dir) => compareNumbers(a.routineId, b.routineId, dir),
    routineName: (a, b, dir) => compareStrings(a.routineName, b.routineName, dir),
    sessions: (a, b, dir) => compareNumbers(a.sessions, b.sessions, dir),
    clientCount: (a, b, dir) => compareNumbers(a.clientCount, b.clientCount, dir),
    exerciseCount: (a, b, dir) => compareNumbers(a.exerciseCount, b.exerciseCount, dir),
    plannedExercises: (a, b, dir) =>
        compareNumbers(a.plannedExercises, b.plannedExercises, dir),
    completedExercises: (a, b, dir) =>
        compareNumbers(a.completedExercises, b.completedExercises, dir),
    averageCompletionRate: (a, b, dir) =>
        compareNullableNumbers(a.averageCompletionRate, b.averageCompletionRate, dir),
    lowCompletionRate: (a, b, dir) =>
        compareNullableNumbers(
            intensityRate(a.byIntensity, "BAJA"),
            intensityRate(b.byIntensity, "BAJA"),
            dir,
        ),
    mediumCompletionRate: (a, b, dir) =>
        compareNullableNumbers(
            intensityRate(a.byIntensity, "MEDIA"),
            intensityRate(b.byIntensity, "MEDIA"),
            dir,
        ),
    highCompletionRate: (a, b, dir) =>
        compareNullableNumbers(
            intensityRate(a.byIntensity, "ALTA"),
            intensityRate(b.byIntensity, "ALTA"),
            dir,
        ),
};

function sortExercises(
    rows: readonly IIntensityExercisePerformance[],
    sort: IRoutinePerformanceSort,
): IIntensityExercisePerformance[] {
    const field = sort.exerciseSortBy ?? "exerciseName";
    const dir = sort.exerciseSortOrder ?? defaultOrderFor(field);
    const comparator = EXERCISE_COMPARATORS[field];
    return [...rows].sort(
        (a, b) =>
            comparator(a, b, dir) ||
            a.exerciseName.localeCompare(b.exerciseName) ||
            a.exerciseId - b.exerciseId,
    );
}

function sortIntensityRows(
    rows: readonly IRoutineIntensityBreakdown[],
    sort: IRoutinePerformanceSort,
): IRoutineIntensityBreakdown[] {
    const field = sort.intensitySortBy ?? "level";
    const dir = sort.intensitySortOrder ?? defaultOrderFor(field);
    const comparator = INTENSITY_COMPARATORS[field];
    return [...rows].sort((a, b) => comparator(a, b, dir) || a.level - b.level);
}

function sortIntensitySummaries(
    rows: readonly IIntensityCompletionSummary[],
    sort: IRoutinePerformanceSort,
): IIntensityCompletionSummary[] {
    const field = sort.intensitySortBy ?? "level";
    const dir = sort.intensitySortOrder ?? defaultOrderFor(field);
    const comparator = INTENSITY_COMPARATORS[field];
    return [...rows].sort(
        (a, b) =>
            comparator(
                { ...a, routineExercises: 0, exercises: [] },
                { ...b, routineExercises: 0, exercises: [] },
                dir,
            ) || a.level - b.level,
    );
}

function sortClientPerformances(
    rows: readonly IRoutineClientPerformance[],
    sort: IRoutinePerformanceSort,
): IRoutineClientPerformance[] {
    const field = sort.clientSortBy ?? "averageCompletionRate";
    const dir = sort.clientSortOrder ?? defaultOrderFor(field);
    const comparator = CLIENT_COMPARATORS[field];
    return [...rows].sort(
        (a, b) =>
            comparator(a, b, dir) ||
            b.sessions - a.sessions ||
            a.clientName.localeCompare(b.clientName) ||
            a.clientId - b.clientId,
    );
}

function sortRoutineItems(
    rows: readonly IRoutinePerformanceItem[],
    field: RoutinePerformanceSortField,
    dir: SortDirection,
): IRoutinePerformanceItem[] {
    const comparator = ROUTINE_COMPARATORS[field];
    return [...rows].sort(
        (a, b) =>
            comparator(a, b, dir) ||
            b.sessions - a.sessions ||
            a.routineName.localeCompare(b.routineName) ||
            a.routineId - b.routineId,
    );
}

function buildIntensitySummaries(
    exercises: readonly IRoutineSessionExercise[],
    sort: IRoutinePerformanceSort,
): IIntensityCompletionSummary[] {
    const summaries = EXERCISE_INTENSITIES.map((intensity, index) => {
        const matching = exercises.filter((exercise) => exercise.intensity === intensity);
        const plannedExecutions = matching.length;
        const completedExecutions = matching.filter((exercise) => exercise.completed).length;

        return {
            intensity,
            level: index + 1,
            plannedExecutions,
            completedExecutions,
            completionRate: completionRateOf(completedExecutions, plannedExecutions),
        };
    });

    return sortIntensitySummaries(summaries, sort);
}

function buildRoutineIntensityBreakdown(
    routine: IRoutinePerformanceRoutine,
    exercises: readonly IRoutineSessionExercise[],
    sort: IRoutinePerformanceSort,
): IRoutineIntensityBreakdown[] {
    const rows = EXERCISE_INTENSITIES.map((intensity, index) => {
        const routineExercisesForLevel = routine.exercises.filter(
            (exercise) => exercise.intensity === intensity,
        );
        const exerciseStats = new Map<
            number,
            { readonly name: string; planned: number; completed: number }
        >();

        for (const exercise of routineExercisesForLevel) {
            exerciseStats.set(exercise.id, {
                name: exercise.name,
                planned: 0,
                completed: 0,
            });
        }

        let plannedExecutions = 0;
        let completedExecutions = 0;

        for (const item of exercises) {
            if (item.intensity !== intensity) continue;
            plannedExecutions += 1;
            if (item.completed) completedExecutions += 1;

            const current = exerciseStats.get(item.exerciseId) ?? {
                name: item.exerciseName,
                planned: 0,
                completed: 0,
            };
            current.planned += 1;
            if (item.completed) current.completed += 1;
            exerciseStats.set(item.exerciseId, current);
        }

        const exerciseRows: IIntensityExercisePerformance[] = sortExercises(
            [...exerciseStats.entries()].map(([exerciseId, stat]) => ({
                exerciseId,
                exerciseName: stat.name,
                plannedExecutions: stat.planned,
                completedExecutions: stat.completed,
                completionRate: completionRateOf(stat.completed, stat.planned),
            })),
            sort,
        );

        return {
            intensity,
            level: index + 1,
            routineExercises: routineExercisesForLevel.length,
            plannedExecutions,
            completedExecutions,
            completionRate: completionRateOf(completedExecutions, plannedExecutions),
            exercises: exerciseRows,
        };
    });

    return sortIntensityRows(rows, sort);
}

function buildClientPerformances(
    sessions: readonly IRoutinePerformanceSession[],
    routineAverage: number | null,
    sort: IRoutinePerformanceSort,
): IRoutineClientPerformance[] {
    const byClient = new Map<
        number,
        { readonly clientName: string; readonly sessions: IRoutinePerformanceSession[] }
    >();

    for (const session of sessions) {
        const entry = byClient.get(session.clientId) ?? {
            clientName: session.clientName,
            sessions: [],
        };
        entry.sessions.push(session);
        byClient.set(session.clientId, entry);
    }

    const baseRoutineAverage = routineAverage ?? 0;

    return sortClientPerformances(
        [...byClient.entries()].map(([clientId, entry]) => {
            const clientExercises = entry.sessions.flatMap((session) => session.exercises);
            const plannedExercises = clientExercises.length;
            const completedExercises = clientExercises.filter((e) => e.completed).length;
            const averageCompletionRate =
                completionRateOf(completedExercises, plannedExercises) ?? 0;
            const difference = round2(averageCompletionRate - baseRoutineAverage);

            return {
                clientId,
                clientName: entry.clientName,
                sessions: entry.sessions.length,
                plannedExercises,
                completedExercises,
                averageCompletionRate,
                differenceFromRoutineAverage: difference,
                status: comparisonStatusOf(difference),
                byIntensity: buildIntensitySummaries(clientExercises, sort),
            };
        }),
        sort,
    );
}

function analyzeRoutine(
    routine: IRoutinePerformanceRoutine,
    sessions: readonly IRoutinePerformanceSession[],
    sort: IRoutinePerformanceSort,
): IRoutinePerformanceItem {
    const allExercises = sessions.flatMap((session) => session.exercises);
    const plannedExercises = allExercises.length;
    const completedExercises = allExercises.filter((e) => e.completed).length;
    const averageCompletionRate = completionRateOf(completedExercises, plannedExercises);
    const clients = buildClientPerformances(sessions, averageCompletionRate, sort);

    return {
        routineId: routine.id,
        routineName: routine.name,
        programs: routine.programs,
        sessions: sessions.length,
        clientCount: clients.length,
        exerciseCount: routine.exercises.length,
        plannedExercises,
        completedExercises,
        averageCompletionRate,
        byIntensity: buildRoutineIntensityBreakdown(routine, allExercises, sort),
        clients,
    };
}

function toComparisonRow(item: IRoutinePerformanceItem): IRoutineComparisonRow {
    return {
        routineId: item.routineId,
        routineName: item.routineName,
        programs: item.programs,
        sessions: item.sessions,
        clientCount: item.clientCount,
        exerciseCount: item.exerciseCount,
        averageCompletionRate: item.averageCompletionRate,
        byIntensity: item.byIntensity.map((row) => ({
            intensity: row.intensity,
            level: row.level,
            completionRate: row.completionRate,
        })),
    };
}

/**
 * Servicio puro de dominio. Clasifica los ejercicios de cada rutina por nivel de
 * intensidad (BAJA, MEDIA, ALTA) y compara las tasas de finalización por intensidad,
 * por cliente dentro de la rutina y entre rutinas, permitiendo ordenar cualquier columna.
 */
export class RoutinePerformanceAnalyzer {
    analyze(
        routines: readonly IRoutinePerformanceRoutine[],
        sessions: readonly IRoutinePerformanceSession[],
        sort: IRoutinePerformanceSort = {},
    ): IRoutinePerformanceReport {
        const sessionsByRoutine = new Map<number, IRoutinePerformanceSession[]>();
        for (const session of sessions) {
            const list = sessionsByRoutine.get(session.routineId) ?? [];
            list.push(session);
            sessionsByRoutine.set(session.routineId, list);
        }

        const analyzed = routines.map((routine) =>
            analyzeRoutine(routine, sessionsByRoutine.get(routine.id) ?? [], sort),
        );

        const hasExplicitRoutineSort =
            sort.sortBy !== undefined || sort.sortOrder !== undefined;

        const orderedRoutines = hasExplicitRoutineSort
            ? sortRoutineItems(
                  analyzed,
                  sort.sortBy ?? "routineId",
                  sort.sortOrder ?? defaultOrderFor(sort.sortBy ?? "routineId"),
              )
            : sortRoutineItems(analyzed, "routineId", "asc");

        const orderedComparison = hasExplicitRoutineSort
            ? orderedRoutines.map(toComparisonRow)
            : sortRoutineItems(
                  analyzed,
                  "averageCompletionRate",
                  "desc",
              ).map(toComparisonRow);

        const allExercises = sessions.flatMap((session) => session.exercises);
        const totalPlanned = allExercises.length;
        const totalCompleted = allExercises.filter((e) => e.completed).length;
        const totalClients = new Set(sessions.map((session) => session.clientId)).size;

        return {
            summary: {
                totalRoutines: orderedRoutines.length,
                totalSessions: sessions.length,
                totalClients,
                averageCompletionRate: completionRateOf(totalCompleted, totalPlanned),
                byIntensity: buildIntensitySummaries(allExercises, sort),
            },
            routines: orderedRoutines,
            comparison: orderedComparison,
        };
    }
}

export type RoutineIntensityOrder = ExerciseIntensity;
