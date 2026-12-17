import type {
    IPdfDocumentSpec,
    IPdfKeyValueItem,
} from "../../application/gateways/shared/pdf-document-generator.js";

export interface IReportPdfContext {
    readonly params: Readonly<Record<string, string | undefined>>;
    readonly query: Readonly<Record<string, string | undefined>>;
}

/** Estrategia que convierte la salida de un reporte en una especificación PDF. */
export interface IReportPdfFormatter<T = unknown> {
    format(data: T, context: IReportPdfContext): IPdfDocumentSpec;
}

export function formatPdfDate(value: Date | string | null | undefined): string {
    if (value === null || value === undefined) return "-";
    const iso = value instanceof Date ? value.toISOString() : String(value);
    return iso.slice(0, 10);
}

export function formatPdfRate(value: number | null | undefined): string {
    return value === null || value === undefined ? "Sin datos" : `${value}%`;
}

export function formatPdfNumber(value: number | null | undefined): string {
    return value === null || value === undefined ? "Sin datos" : String(value);
}

export interface ICommonMetadataOptions {
    readonly generatedAt?: Date | string | null | undefined;
    readonly skipQueryKeys?: readonly string[] | undefined;
}

export function buildCommonMetadata(
    context: IReportPdfContext,
    extra: readonly IPdfKeyValueItem[] = [],
    options: ICommonMetadataOptions = {},
): IPdfKeyValueItem[] {
    const generatedValue = formatPdfDate(options.generatedAt ?? new Date());
    const items: IPdfKeyValueItem[] = [
        { label: "Generado", value: generatedValue },
        ...extra,
    ];
    const skip = new Set(options.skipQueryKeys ?? []);

    const dateFrom = context.query.dateFrom;
    const dateTo = context.query.dateTo;
    if (dateFrom && dateTo && !skip.has("dateFrom") && !skip.has("dateTo")) {
        items.push({ label: "Rango de fechas", value: `${dateFrom} a ${dateTo}` });
    } else if (dateFrom && !skip.has("dateFrom")) {
        items.push({ label: "Desde", value: dateFrom });
    } else if (dateTo && !skip.has("dateTo")) {
        items.push({ label: "Hasta", value: dateTo });
    }

    const queryLabels: readonly (readonly [string, string])[] = [
        ["programId", "Programa ID"],
        ["routineId", "Rutina ID"],
        ["clientId", "Cliente ID"],
        ["locationId", "Sede ID"],
        ["creatorName", "Creador"],
        ["state", "Estado"],
        ["intensity", "Intensidad"],
        ["muscleGroupId", "Grupo muscular ID"],
    ];

    for (const [key, label] of queryLabels) {
        if (skip.has(key)) continue;
        const value = context.query[key];
        if (value !== undefined && value.length > 0) {
            items.push({ label, value });
        }
    }

    const sortBy = context.query.sortBy;
    if (sortBy && !skip.has("sortBy")) {
        const sortOrder = context.query.sortOrder;
        items.push({
            label: "Orden",
            value: sortOrder ? `${sortBy} (${sortOrder})` : sortBy,
        });
    }

    return items;
}
