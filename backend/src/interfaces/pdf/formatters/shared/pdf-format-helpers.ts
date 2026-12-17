import { formatPdfRate } from "../../report-pdf-formatter.js";

const COMPARISON_STATUS_LABELS: Readonly<Record<string, string>> = {
    POR_ENCIMA: "Por encima",
    IGUAL: "Igual",
    POR_DEBAJO: "Por debajo",
    SIN_DATOS: "Sin datos",
    MET: "Cumplido",
    NOT_MET: "No cumplido",
    NOT_EVALUABLE: "No evaluable",
    Pendiente: "Pendiente",
    Aprobada: "Aprobada",
    Rechazada: "Rechazada",
};

const BOOLEAN_LABELS: Readonly<Record<string, string>> = {
    true: "Sí",
    false: "No",
};

/** Traduce códigos de estado internos a etiquetas legibles para el PDF. */
export function formatPdfStatus(status: string): string {
    return COMPARISON_STATUS_LABELS[status] ?? status;
}

/** Formatea una diferencia porcentual con signo explícito. */
export function formatPdfSignedRate(value: number | null | undefined): string {
    if (value === null || value === undefined) return "Sin datos";
    const prefix = value > 0 ? "+" : "";
    return `${prefix}${value}%`;
}

/** Formatea una lista de programas `{ name }` separados por coma. */
export function formatProgramNames(
    programs: readonly { readonly name: string }[],
): string {
    return programs.length > 0 ? programs.map((p) => p.name).join(", ") : "-";
}

/** Formatea un booleano en español. */
export function formatPdfBoolean(value: boolean): string {
    return BOOLEAN_LABELS[String(value)] ?? String(value);
}

/** Formatea un porcentaje opcional o valor numérico directo. */
export function formatPdfCorrelation(value: number | null | undefined): string {
    return value === null || value === undefined ? "Sin datos" : value.toFixed(2);
}

export function formatIntensityShareList(
    items: readonly {
        readonly intensity: string;
        readonly completionRate: number | null;
    }[],
): string {
    if (items.length === 0) return "-";
    return items
        .map((item) => `${item.intensity}: ${formatPdfRate(item.completionRate)}`)
        .join(" | ");
}

/** Formatea proporciones declaradas (`0..1` o `0..100`) a porcentajes legibles. */
export function formatDeclaredParameters(params: {
    readonly strength: number;
    readonly flexibility: number;
    readonly cardio: number;
}): {
    readonly strength: string;
    readonly flexibility: string;
    readonly cardio: string;
} {
    const sum = params.strength + params.flexibility + params.cardio;
    const isFraction = sum > 0 && sum <= 1.05;
    const toPercent = (value: number): string => {
        const scaled = isFraction ? value * 100 : value;
        return `${Math.round(scaled * 100) / 100}%`;
    };
    return {
        strength: toPercent(params.strength),
        flexibility: toPercent(params.flexibility),
        cardio: toPercent(params.cardio),
    };
}
