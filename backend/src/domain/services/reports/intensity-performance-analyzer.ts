import { EXERCISE_INTENSITIES } from "../../entities/exercises/exercise.js";
import type {
    CorrelationStrength,
    ICorrelation,
    IIntensityPerformanceSort,
    IIntensityRow,
    IPerformancePoint,
    IPerformanceProgram,
    IPerformanceSession,
    IProgramIntensityPerformance,
    IntensityComparisonSortField,
    IntensityLevelSortField,
} from "../../entities/reports/intensity-performance.js";
import type { SortDirection } from "../../entities/shared/sort.js";
import {
    compareNullableNumbers,
    compareNullableStrings,
    compareNumbers,
    compareStrings,
    resolveDirection,
} from "../shared/sorting.js";

const MIN_DATA_POINTS = 3;

const ASCENDING_BY_DEFAULT = new Set<string>([
    "programId",
    "programName",
    "intensity",
    "level",
]);

const STRENGTH_ORDER: readonly CorrelationStrength[] = [
    "NULA",
    "DEBIL",
    "MODERADA",
    "FUERTE",
];

function strengthRank(strength: CorrelationStrength | null): number | null {
    if (strength === null) return null;
    const index = STRENGTH_ORDER.indexOf(strength);
    return index === -1 ? null : index;
}

/**
 * Servicio puro. El rendimiento de un cliente en un nivel de intensidad es el % de
 * ejercicios de ese nivel que completó en sus sesiones del programa. La correlación
 * (Pearson) se calcula sobre los pares (nivel 1..3, rendimiento) de cada cliente.
 */

export class IntensityPerformanceAnalyzer {
    analyze(
        programs: readonly IPerformanceProgram[],
        sessions: readonly IPerformanceSession[],
        sort: IIntensityPerformanceSort = {},
    ): IProgramIntensityPerformance[] {
        const items = programs.map((program) =>
            analyzeProgram(
                program,
                sessions.filter((s) => s.programIds.includes(program.id)),
                sort,
            ),
        );
        return sortPrograms(items, sort);
    }
}

function analyzeProgram(
    program: IPerformanceProgram,
    sessions: readonly IPerformanceSession[],
    sort: IIntensityPerformanceSort,
): IProgramIntensityPerformance {
    const clients = new Map<number, { name: string; sessions: IPerformanceSession[] }>();
    for (const session of sessions) {
        const entry = clients.get(session.clientId) ?? { name: session.clientName, sessions: [] };
        entry.sessions.push(session);
        clients.set(session.clientId, entry);
    }

    const points: IPerformancePoint[] = [];
    const levels = EXERCISE_INTENSITIES.map((intensity, index) => {
        const level = index + 1;
        const performances: number[] = [];
        let planned = 0;
        let completed = 0;

        for (const [clientId, client] of clients) {
            const exercises = client.sessions
                .flatMap((s) => s.exercises)
                .filter((e) => e.intensity === intensity);
            if (exercises.length === 0) continue;

            const done = exercises.filter((e) => e.completed).length;
            const performance = (done / exercises.length) * 100;
            planned += exercises.length;
            completed += done;
            performances.push(performance);
            points.push({
                clientId,
                clientName: client.name,
                intensity,
                level,
                performance: round(performance, 2),
            });
        }

        return {
            intensity,
            level,
            clients: performances.length,
            plannedExercises: planned,
            completedExercises: completed,
            averagePerformance:
                performances.length === 0 ? null : round(average(performances), 2),
        };
    });

    return {
        programId: program.id,
        programName: program.name,
        sessions: sessions.length,
        clients: clients.size,
        correlation: correlate(points),
        byIntensity: sortIntensityRows(levels, sort),
        points,
    };
}

function sortPrograms(
    programs: readonly IProgramIntensityPerformance[],
    sort: IIntensityPerformanceSort,
): IProgramIntensityPerformance[] {
    const field = sort.comparisonSortBy;
    if (field === undefined) return [...programs];
    const direction = resolveDirection(
        sort.comparisonSortOrder,
        field,
        ASCENDING_BY_DEFAULT,
    );
    return [...programs].sort(
        (a, b) =>
            compareProgramField(field, a, b, direction) ||
            compareStrings(a.programName, b.programName, "asc") ||
            a.programId - b.programId,
    );
}

function compareProgramField(
    field: IntensityComparisonSortField,
    a: IProgramIntensityPerformance,
    b: IProgramIntensityPerformance,
    direction: SortDirection,
): number {
    switch (field) {
        case "programId":
            return compareNumbers(a.programId, b.programId, direction);
        case "programName":
            return compareStrings(a.programName, b.programName, direction);
        case "coefficient":
            return compareNullableNumbers(
                a.correlation.coefficient,
                b.correlation.coefficient,
                direction,
            );
        case "strength":
            return compareNullableNumbers(
                strengthRank(a.correlation.strength),
                strengthRank(b.correlation.strength),
                direction,
            );
        case "clients":
            return compareNumbers(a.clients, b.clients, direction);
        case "sessions":
            return compareNumbers(a.sessions, b.sessions, direction);
        default:
            return 0;
    }
}

function sortIntensityRows(
    rows: readonly IIntensityRow[],
    sort: IIntensityPerformanceSort,
): IIntensityRow[] {
    const field = sort.intensitySortBy;
    if (field === undefined) return [...rows];
    const direction = resolveDirection(
        sort.intensitySortOrder,
        field,
        ASCENDING_BY_DEFAULT,
    );
    return [...rows].sort(
        (a, b) =>
            compareIntensityField(field, a, b, direction) || a.level - b.level,
    );
}

function compareIntensityField(
    field: IntensityLevelSortField,
    a: IIntensityRow,
    b: IIntensityRow,
    direction: SortDirection,
): number {
    switch (field) {
        case "intensity":
            return compareStrings(a.intensity, b.intensity, direction);
        case "level":
            return compareNumbers(a.level, b.level, direction);
        case "clients":
            return compareNumbers(a.clients, b.clients, direction);
        case "plannedExercises":
            return compareNumbers(
                a.plannedExercises,
                b.plannedExercises,
                direction,
            );
        case "completedExercises":
            return compareNumbers(
                a.completedExercises,
                b.completedExercises,
                direction,
            );
        case "averagePerformance":
            return compareNullableNumbers(
                a.averagePerformance,
                b.averagePerformance,
                direction,
            );
        default:
            return 0;
    }
}

function correlate(points: readonly IPerformancePoint[]): ICorrelation {
    const unavailable = (explanation: string): ICorrelation => ({
        coefficient: null,
        strength: null,
        direction: null,
        dataPoints: points.length,
        explanation,
    });

    if (points.length < MIN_DATA_POINTS) {
        return unavailable(`Se necesitan al menos ${MIN_DATA_POINTS} datos para calcular la correlación.`);
    }
    if (new Set(points.map((p) => p.level)).size < 2) {
        return unavailable("Se necesitan al menos dos niveles de intensidad distintos.");
    }
    if (new Set(points.map((p) => p.performance)).size < 2) {
        return unavailable("El rendimiento es igual en todos los datos, no hay variación que correlacionar.");
    }

    const meanX = average(points.map((p) => p.level));
    const meanY = average(points.map((p) => p.performance));
    let covariance = 0;
    let varianceX = 0;
    let varianceY = 0;
    for (const point of points) {
        const dx = point.level - meanX;
        const dy = point.performance - meanY;
        covariance += dx * dy;
        varianceX += dx * dx;
        varianceY += dy * dy;
    }
    const coefficient = round(covariance / Math.sqrt(varianceX * varianceY), 3);
    const size = Math.abs(coefficient);
    const strength =
        size < 0.1 ? "NULA" : size < 0.4 ? "DEBIL" : size < 0.7 ? "MODERADA" : "FUERTE";
    const direction =
        strength === "NULA" ? "NINGUNA" : coefficient > 0 ? "POSITIVA" : "NEGATIVA";

    return {
        coefficient,
        strength,
        direction,
        dataPoints: points.length,
        explanation:
            direction === "NINGUNA"
                ? "No se aprecia relación lineal entre la intensidad y el rendimiento."
                : direction === "POSITIVA"
                  ? "A mayor intensidad, el rendimiento tiende a subir."
                  : "A mayor intensidad, el rendimiento tiende a bajar.",
    };
}

function average(values: readonly number[]): number {
    return values.reduce((acc, value) => acc + value, 0) / values.length;
}

function round(value: number, decimals: number): number {
    const factor = 10 ** decimals;
    return Math.round(value * factor) / factor;
}
