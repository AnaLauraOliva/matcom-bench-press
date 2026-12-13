import type {
    IAdjustedClient,
    IAdjustmentPerformanceReport,
    IClientComparison,
    ILocationProgramComparison,
    ILocationSession,
    PerformanceStatus,
} from "../entities/adjustment-performance.js";

/**
 * Servicio puro. El desempeño es el promedio de completionRate de las sesiones.
 * El promedio de la sede incluye a TODOS sus clientes en ese programa
 * (también a los que pidieron ajuste).
 */
export class AdjustmentPerformanceAnalyzer {
    analyze(
        clients: readonly IAdjustedClient[],
        sessions: readonly ILocationSession[],
    ): IAdjustmentPerformanceReport {
        const rows: IClientComparison[] = clients.map((client) => {
            const location = sessions.filter(
                (s) => s.locationId === client.locationId && s.programId === client.programId,
            );
            const own = location.filter((s) => s.clientId === client.clientId);
            const clientAverage = average(own);
            const locationAverage = average(location);
            const difference = subtract(clientAverage, locationAverage);
            return {
                ...client,
                clientSessions: own.length,
                clientAverage,
                locationSessions: location.length,
                locationAverage,
                difference,
                status: statusOf(difference),
            };
        });

        const groups = new Map<string, IClientComparison[]>();
        for (const row of rows) {
            const key = `${row.locationId}-${row.programId}`;
            groups.set(key, [...(groups.get(key) ?? []), row]);
        }

        const byLocationProgram: ILocationProgramComparison[] = [...groups.values()].map((group) => {
            const first = group[0]!;
            const ids = new Set(group.map((row) => row.clientId));
            const adjustedAverage = average(
                sessions.filter(
                    (s) =>
                        s.locationId === first.locationId &&
                        s.programId === first.programId &&
                        ids.has(s.clientId),
                ),
            );
            return {
                locationId: first.locationId,
                locationName: first.locationName,
                programId: first.programId,
                programName: first.programName,
                adjustedClients: group.length,
                adjustedAverage,
                locationAverage: first.locationAverage,
                difference: subtract(adjustedAverage, first.locationAverage),
            };
        });

        const count = (status: PerformanceStatus) =>
            rows.filter((row) => row.status === status).length;

        return {
            rows,
            byLocationProgram,
            summary: {
                total: rows.length,
                above: count("POR_ENCIMA"),
                equal: count("IGUAL"),
                below: count("POR_DEBAJO"),
                noData: count("SIN_DATOS"),
            },
        };
    }
}

function round2(value: number): number {
    return Math.round(value * 100) / 100;
}

function average(sessions: readonly ILocationSession[]): number | null {
    if (sessions.length === 0) return null;
    return round2(sessions.reduce((acc, s) => acc + s.completionRate, 0) / sessions.length);
}

function subtract(a: number | null, b: number | null): number | null {
    return a === null || b === null ? null : round2(a - b);
}

function statusOf(difference: number | null): PerformanceStatus {
    if (difference === null) return "SIN_DATOS";
    if (difference === 0) return "IGUAL";
    return difference > 0 ? "POR_ENCIMA" : "POR_DEBAJO";
}
