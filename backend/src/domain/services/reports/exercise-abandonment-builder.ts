import {
    ABANDONMENT_PERIOD_MONTHS,
    type IExerciseAbandonmentData,
    type IExerciseAbandonmentReport,
    type IExerciseAbandonmentRow,
    type IExerciseAbandonmentSort,
    type IExerciseAbandonmentSummary,
} from "../../entities/reports/exercise-abandonment-report.js";
import type { SortDirection } from "../../entities/shared/sort.js";
import {
    compareNumbers,
    compareStrings,
    resolveDirection,
} from "../shared/sorting.js";

export interface IExerciseAbandonmentOptions {
    // Si es true, solo se devuelven ejercicios con clientes que los abandonaron.
    readonly onlyAbandoned?: boolean;
    // Orden visual del top ya seleccionado.
    readonly sort?: IExerciseAbandonmentSort | undefined;
}

const ASCENDING_BY_DEFAULT = new Set<string>([
    "exerciseId",
    "name",
    "creatorId",
    "creatorName",
]);

/**
 * Servicio puro: calcula el top de ejercicios con mayor tasa de abandono.
 * No consulta la base de datos.
 *
 * Una relación cliente-ejercicio está abandonada cuando el cliente completó el
 * ejercicio alguna vez, pero no lo ha hecho en el último mes contado desde la
 * fecha de corte (la fecha actual) hacia atrás. Si el cliente nunca lo
 * completó, no se considera abandono: no hay una conducta que se haya dejado
 * de repetir.
 *
 * `onlyAbandoned` deja únicamente los ejercicios con al menos un cliente que
 * los abandonó; se usa para la vista de un cliente, que solo ve su top de
 * ejercicios abandonados.
 */
export function buildExerciseAbandonmentReport(
    data: readonly IExerciseAbandonmentData[],
    referenceDate: Date,
    limit: number,
    { onlyAbandoned = false, sort = {} }: IExerciseAbandonmentOptions = {},
): IExerciseAbandonmentReport {
    const generatedAt = referenceDate;
    // La fecha de corte es la fecha actual (inicio del día UTC). El periodo de
    // abandono abarca el último mes hacia atrás desde esa fecha de corte.
    const cutoffDate = startOfUtcDay(referenceDate);
    const abandonmentStartDate = monthsBefore(
        cutoffDate,
        ABANDONMENT_PERIOD_MONTHS,
    );

    const analyzed = data
        .map((exercise) => analyzeExercise(exercise, abandonmentStartDate))
        .filter(
            (row) =>
                row.assignedClients > 0 &&
                (!onlyAbandoned || row.abandonedClients > 0),
        )
        .sort(compareRows);

    // Primero se elige el top por la métrica del ranking (tasa de abandono) y
    // después se ordena esa selección para mostrarla. `rank` refleja la
    // posición visual, no la del ranking original.
    const top = analyzed.slice(0, limit);
    const rows = sortExerciseRows(top, sort).map((row, index) => ({
        ...row,
        rank: index + 1,
    }));

    return {
        generatedAt,
        period: { months: ABANDONMENT_PERIOD_MONTHS, cutoffDate },
        summary: buildSummary(analyzed),
        exercises: rows,
    };
}

function sortExerciseRows(
    rows: readonly Omit<IExerciseAbandonmentRow, "rank">[],
    sort: IExerciseAbandonmentSort,
): readonly Omit<IExerciseAbandonmentRow, "rank">[] {
    const field = sort.sortBy;
    if (field === undefined) return rows;
    const direction = resolveDirection(
        sort.sortOrder,
        field,
        ASCENDING_BY_DEFAULT,
    );
    return [...rows].sort(
        (a, b) =>
            compareExerciseField(field, a, b, direction) ||
            a.name.localeCompare(b.name, "es", { sensitivity: "base" }) ||
            a.exerciseId - b.exerciseId,
    );
}

function compareExerciseField(
    field: NonNullable<IExerciseAbandonmentSort["sortBy"]>,
    a: Omit<IExerciseAbandonmentRow, "rank">,
    b: Omit<IExerciseAbandonmentRow, "rank">,
    direction: SortDirection,
): number {
    switch (field) {
        case "exerciseId":
            return compareNumbers(a.exerciseId, b.exerciseId, direction);
        case "name":
            return compareStrings(a.name, b.name, direction);
        case "creatorId":
            return compareNumbers(a.creator.id, b.creator.id, direction);
        case "creatorName":
            return compareStrings(a.creator.name, b.creator.name, direction);
        case "assignedClients":
            return compareNumbers(
                a.assignedClients,
                b.assignedClients,
                direction,
            );
        case "abandonedClients":
            return compareNumbers(
                a.abandonedClients,
                b.abandonedClients,
                direction,
            );
        case "abandonmentRate":
            return compareNumbers(
                a.abandonmentRate,
                b.abandonmentRate,
                direction,
            );
        default:
            return 0;
    }
}

// Fecha normalizada al inicio del día UTC: las sesiones se guardan como DATE.
export function startOfUtcDay(date: Date): Date {
    return new Date(
        Date.UTC(
            date.getUTCFullYear(),
            date.getUTCMonth(),
            date.getUTCDate(),
        ),
    );
}

// Resta meses conservando el día cuando existe; si no, usa el último del mes.
// Ejemplo: 31 de marzo menos un mes = 28/29 de febrero.
export function monthsBefore(date: Date, months: number): Date {
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const day = date.getUTCDate();

    const target = new Date(Date.UTC(year, month - months, 1));
    const lastDayOfTargetMonth = new Date(
        Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
    ).getUTCDate();
    target.setUTCDate(Math.min(day, lastDayOfTargetMonth));
    return target;
}

function analyzeExercise(
    exercise: IExerciseAbandonmentData,
    abandonmentStartDate: Date,
): Omit<IExerciseAbandonmentRow, "rank"> {
    // Un cliente puede tener el ejercicio en varias rutinas: se deduplica.
    const lastPerformedByClient = new Map<number, Date | null>();
    for (const pair of exercise.pairs) {
        const current = lastPerformedByClient.get(pair.clientId);
        if (
            !lastPerformedByClient.has(pair.clientId) ||
            (pair.lastPerformedDate !== null &&
                (current === null ||
                    current === undefined ||
                    pair.lastPerformedDate.getTime() > current.getTime()))
        ) {
            lastPerformedByClient.set(
                pair.clientId,
                pair.lastPerformedDate,
            );
        }
    }

    let abandonedClients = 0;
    for (const lastPerformed of lastPerformedByClient.values()) {
        // Nunca realizado: no hay abandono que medir.
        if (lastPerformed === null) continue;
        if (lastPerformed.getTime() < abandonmentStartDate.getTime()) {
            abandonedClients += 1;
        }
    }

    const assignedClients = lastPerformedByClient.size;
    return {
        exerciseId: exercise.exerciseId,
        name: exercise.name,
        creator: exercise.creator,
        programs: exercise.programs,
        assignedClients,
        abandonedClients,
        abandonmentRate: percent(abandonedClients, assignedClients),
    };
}

function compareRows(
    a: Omit<IExerciseAbandonmentRow, "rank">,
    b: Omit<IExerciseAbandonmentRow, "rank">,
): number {
    return (
        b.abandonmentRate - a.abandonmentRate ||
        b.abandonedClients - a.abandonedClients ||
        b.assignedClients - a.assignedClients ||
        a.name.localeCompare(b.name) ||
        a.exerciseId - b.exerciseId
    );
}

function buildSummary(
    rows: readonly Omit<IExerciseAbandonmentRow, "rank">[],
): IExerciseAbandonmentSummary {
    const assignments = rows.reduce(
        (total, row) => total + row.assignedClients,
        0,
    );
    const abandonedAssignments = rows.reduce(
        (total, row) => total + row.abandonedClients,
        0,
    );
    return {
        exercisesAnalyzed: rows.length,
        assignments,
        abandonedAssignments,
        abandonmentRate: percent(abandonedAssignments, assignments),
    };
}

function percent(part: number, total: number): number {
    return total > 0 ? Math.round((part / total) * 1000) / 10 : 0;
}
