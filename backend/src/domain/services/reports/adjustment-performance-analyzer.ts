import type {
    AdjustmentLocationProgramSortField,
    AdjustmentRowSortField,
    IAdjustedClient,
    IAdjustmentPerformanceReport,
    IAdjustmentPerformanceSort,
    IClientComparison,
    ILocationProgramComparison,
    ILocationSession,
    PerformanceStatus,
} from "../../entities/reports/adjustment-performance.js";
import type { SortDirection } from "../../entities/shared/sort.js";
import {
    compareNullableNumbers,
    compareNumbers,
    compareStrings,
    resolveDirection,
} from "../shared/sorting.js";

const ASCENDING_BY_DEFAULT = new Set<string>([
    "clientId",
    "clientName",
    "locationId",
    "locationName",
    "programId",
    "programName",
]);

const STATUS_ORDER: readonly PerformanceStatus[] = [
    "POR_DEBAJO",
    "IGUAL",
    "POR_ENCIMA",
    "SIN_DATOS",
];

function statusRank(status: PerformanceStatus): number {
    return STATUS_ORDER.indexOf(status);
}

/**
 * Servicio puro. El desempeño es el promedio de completionRate de las sesiones.
 * El promedio de la sede incluye a TODOS sus clientes en ese programa
 * (también a los que pidieron ajuste).
 */
export class AdjustmentPerformanceAnalyzer {
    analyze(
        clients: readonly IAdjustedClient[],
        sessions: readonly ILocationSession[],
        sort: IAdjustmentPerformanceSort = {},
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
            rows: sortRows(rows, sort),
            byLocationProgram: sortLocationPrograms(byLocationProgram, sort),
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

function sortRows(
    rows: readonly IClientComparison[],
    sort: IAdjustmentPerformanceSort,
): IClientComparison[] {
    const field = sort.sortBy;
    if (field === undefined) return [...rows];
    const direction = resolveDirection(
        sort.sortOrder,
        field,
        ASCENDING_BY_DEFAULT,
    );
    return [...rows].sort(
        (a, b) =>
            compareRowField(field, a, b, direction) ||
            compareStrings(a.clientName, b.clientName, "asc") ||
            a.clientId - b.clientId,
    );
}

function compareRowField(
    field: AdjustmentRowSortField,
    a: IClientComparison,
    b: IClientComparison,
    direction: SortDirection,
): number {
    switch (field) {
        case "clientId":
            return compareNumbers(a.clientId, b.clientId, direction);
        case "clientName":
            return compareStrings(a.clientName, b.clientName, direction);
        case "locationId":
            return compareNumbers(a.locationId, b.locationId, direction);
        case "locationName":
            return compareStrings(a.locationName, b.locationName, direction);
        case "programId":
            return compareNumbers(a.programId, b.programId, direction);
        case "programName":
            return compareStrings(a.programName, b.programName, direction);
        case "adjustmentRequests":
            return compareNumbers(
                a.adjustmentRequests,
                b.adjustmentRequests,
                direction,
            );
        case "clientSessions":
            return compareNumbers(
                a.clientSessions,
                b.clientSessions,
                direction,
            );
        case "clientAverage":
            return compareNullableNumbers(
                a.clientAverage,
                b.clientAverage,
                direction,
            );
        case "locationSessions":
            return compareNumbers(
                a.locationSessions,
                b.locationSessions,
                direction,
            );
        case "locationAverage":
            return compareNullableNumbers(
                a.locationAverage,
                b.locationAverage,
                direction,
            );
        case "difference":
            return compareNullableNumbers(
                a.difference,
                b.difference,
                direction,
            );
        case "status":
            return compareNumbers(
                statusRank(a.status),
                statusRank(b.status),
                direction,
            );
        default:
            return 0;
    }
}

function sortLocationPrograms(
    groups: readonly ILocationProgramComparison[],
    sort: IAdjustmentPerformanceSort,
): ILocationProgramComparison[] {
    const field = sort.locationProgramSortBy;
    if (field === undefined) return [...groups];
    const direction = resolveDirection(
        sort.locationProgramSortOrder,
        field,
        ASCENDING_BY_DEFAULT,
    );
    return [...groups].sort(
        (a, b) =>
            compareLocationProgramField(field, a, b, direction) ||
            compareStrings(a.locationName, b.locationName, "asc") ||
            compareStrings(a.programName, b.programName, "asc"),
    );
}

function compareLocationProgramField(
    field: AdjustmentLocationProgramSortField,
    a: ILocationProgramComparison,
    b: ILocationProgramComparison,
    direction: SortDirection,
): number {
    switch (field) {
        case "locationId":
            return compareNumbers(a.locationId, b.locationId, direction);
        case "locationName":
            return compareStrings(a.locationName, b.locationName, direction);
        case "programId":
            return compareNumbers(a.programId, b.programId, direction);
        case "programName":
            return compareStrings(a.programName, b.programName, direction);
        case "adjustedClients":
            return compareNumbers(
                a.adjustedClients,
                b.adjustedClients,
                direction,
            );
        case "adjustedAverage":
            return compareNullableNumbers(
                a.adjustedAverage,
                b.adjustedAverage,
                direction,
            );
        case "locationAverage":
            return compareNullableNumbers(
                a.locationAverage,
                b.locationAverage,
                direction,
            );
        case "difference":
            return compareNullableNumbers(
                a.difference,
                b.difference,
                direction,
            );
        default:
            return 0;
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
