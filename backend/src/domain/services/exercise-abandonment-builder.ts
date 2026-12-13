import {
    ABANDONMENT_PERIOD_MONTHS,
    type IExerciseAbandonmentData,
    type IExerciseAbandonmentReport,
    type IExerciseAbandonmentRow,
    type IExerciseAbandonmentSummary,
} from "../entities/exercise-abandonment-report.js";

export interface IExerciseAbandonmentOptions {
    // Si es true, solo se devuelven ejercicios con clientes que los abandonaron.
    readonly onlyAbandoned?: boolean;
}

/**
 * Servicio puro: calcula el top de ejercicios con mayor tasa de abandono.
 * No consulta la base de datos.
 *
 * Una relación cliente-ejercicio está abandonada cuando el cliente realizó el
 * ejercicio alguna vez, pero no lo ha registrado desde la fecha de corte. Si el
 * cliente nunca lo ejecutó, no se considera abandono: no hay una conducta que
 * se haya dejado de repetir.
 *
 * `onlyAbandoned` deja únicamente los ejercicios con al menos un cliente que
 * los abandonó; se usa para la vista de un cliente, que solo ve su top de
 * ejercicios abandonados.
 */
export function buildExerciseAbandonmentReport(
    data: readonly IExerciseAbandonmentData[],
    referenceDate: Date,
    limit: number,
    { onlyAbandoned = false }: IExerciseAbandonmentOptions = {},
): IExerciseAbandonmentReport {
    const generatedAt = referenceDate;
    const cutoffDate = startOfUtcDay(
        monthsBefore(startOfUtcDay(referenceDate), ABANDONMENT_PERIOD_MONTHS),
    );

    const rows = data
        .map((exercise) => analyzeExercise(exercise, cutoffDate))
        .filter(
            (row) =>
                row.assignedClients > 0 &&
                (!onlyAbandoned || row.abandonedClients > 0),
        )
        .sort(compareRows)
        .map((row, index) => ({ ...row, rank: index + 1 }));

    return {
        generatedAt,
        period: { months: ABANDONMENT_PERIOD_MONTHS, cutoffDate },
        summary: buildSummary(rows),
        exercises: rows.slice(0, limit),
    };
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
    cutoffDate: Date,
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
        if (lastPerformed.getTime() < cutoffDate.getTime()) {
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
    rows: readonly IExerciseAbandonmentRow[],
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
