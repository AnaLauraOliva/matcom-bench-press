import {
    IGeneratedRoutineDailyCount,
    IGenerationSummary,
} from "../../entities/reports/automatic-generated-routine.js";

// Agrega los conteos diarios en el resumen que consume el frontend
export function buildRoutineSummary(
    counts: readonly IGeneratedRoutineDailyCount[],
): IGenerationSummary {
    const months = new Map<string,{ creatorsSummary: Record<number, number> }>();
    let total = 0;
    let creatorsSummary: Record<number, number> = {}
    for (const { date, creator, count } of counts) {
        const month = date.toISOString().slice(0, 7);
        const bucket = months.get(month) ?? { creatorsSummary: {} };
        bucket.creatorsSummary[creator.id] =
            (bucket.creatorsSummary[creator.id] ?? 0) + count;
        creatorsSummary[creator.id] =
            (creatorsSummary[creator.id] ?? 0) + count;
        total += count;
        months.set(month, bucket);
    }
    return {
        total,
        creatorsSummary,
        byMonth: [...months.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, bucket])=>({month, ...bucket})),
    };
}
