import type {
    IValidationDailyCount,
    IValidationSummary,
} from "../../entities/validation/validated-routine.js";

// Función pura: agrega los conteos diarios en el resumen que consume el frontend
export function buildValidationSummary(
    counts: readonly IValidationDailyCount[],
): IValidationSummary {
    const months = new Map<string, { approved: number; rejected: number }>();
    let approved = 0;
    let rejected = 0;

    for (const { date, state, count } of counts) {
        // Las fechas son columnas DATE (UTC 00:00), así que el corte por mes es exacto
        const month = date.toISOString().slice(0, 7);
        const bucket = months.get(month) ?? { approved: 0, rejected: 0 };
        if (state === "Aprobada") {
            bucket.approved += count;
            approved += count;
        } else {
            bucket.rejected += count;
            rejected += count;
        }
        months.set(month, bucket);
    }

    return {
        total: approved + rejected,
        approved,
        rejected,
        byMonth: [...months.entries()]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([month, bucket]) => ({ month, ...bucket })),
    };
}
