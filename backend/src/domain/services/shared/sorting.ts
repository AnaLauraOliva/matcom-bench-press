import type { SortDirection } from "../../entities/shared/sort.js";

/** Compara números en la dirección pedida. */
export function compareNumbers(
    a: number,
    b: number,
    direction: SortDirection,
): number {
    return direction === "asc" ? a - b : b - a;
}

/** Compara números, dejando los nulos siempre al final. */
export function compareNullableNumbers(
    a: number | null,
    b: number | null,
    direction: SortDirection,
): number {
    if (a === null && b === null) return 0;
    if (a === null) return 1;
    if (b === null) return -1;
    return compareNumbers(a, b, direction);
}

/** Compara textos en español sin distinguir mayúsculas ni acentos. */
export function compareStrings(
    a: string,
    b: string,
    direction: SortDirection,
): number {
    const result = a.localeCompare(b, "es", { sensitivity: "base" });
    return direction === "asc" ? result : -result;
}

/** Compara textos, dejando los nulos siempre al final. */
export function compareNullableStrings(
    a: string | null,
    b: string | null,
    direction: SortDirection,
): number {
    if (a === null && b === null) return 0;
    if (a === null) return 1;
    if (b === null) return -1;
    return compareStrings(a, b, direction);
}

/** Compara fechas por instante. */
export function compareDates(
    a: Date,
    b: Date,
    direction: SortDirection,
): number {
    return compareNumbers(a.getTime(), b.getTime(), direction);
}

/** Compara fechas, dejando los nulos siempre al final. */
export function compareNullableDates(
    a: Date | null,
    b: Date | null,
    direction: SortDirection,
): number {
    if (a === null && b === null) return 0;
    if (a === null) return 1;
    if (b === null) return -1;
    return compareDates(a, b, direction);
}

/**
 * Resuelve la dirección de un ordenamiento: usa la enviada o, si falta,
 * la dirección natural del campo (ascendente para ids, nombres y etiquetas;
 * descendente para métricas y fechas).
 */
export function resolveDirection(
    direction: SortDirection | undefined,
    field: string,
    ascendingByDefault: ReadonlySet<string>,
): SortDirection {
    return direction ?? (ascendingByDefault.has(field) ? "asc" : "desc");
}
