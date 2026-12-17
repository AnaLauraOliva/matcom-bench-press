// "Validada" = el revisor ya tomó una decisión: aprobó o rechazó la rutina
// El evento "Pendiente" no es una validación
export const VALIDATED_STATES = ["Aprobada", "Rechazada"] as const;
export type ValidatedState = (typeof VALIDATED_STATES)[number];

export function isValidatedState(value: unknown): value is ValidatedState {
    return (
        typeof value === "string" &&
        (VALIDATED_STATES as readonly string[]).includes(value)
    );
}

export type ValidationSortOrder = "asc" | "desc";

export const VALIDATED_ROUTINE_SORT_FIELDS = [
    "validationId",
    "routineName",
    "programs",
    "state",
    "date",
    "observations",
] as const;
export type ValidatedRoutineSortField =
    (typeof VALIDATED_ROUTINE_SORT_FIELDS)[number];

// El revisor (jefe de sala) cuyas validaciones se consultan
export interface IValidatorInfo {
    readonly id: number;
    // null si la cuenta fue eliminada (se anonimiza el nombre)
    readonly name: string | null;
}

// Una validación concreta: un evento del historial hecho por el revisor
export interface IValidatedRoutineEntry {
    readonly validationId: number;
    readonly routineId: number;
    readonly routineName: string;
    readonly programs: readonly { readonly id: number; readonly name: string }[];
    readonly state: ValidatedState;
    readonly date: Date;
    readonly observations: string;
}

// Filtros que acotan el conjunto de validaciones (tabla y resumen usan los mismos)
export interface IValidatedRoutineRange {
    readonly state?: ValidatedState;
    readonly dateFrom?: Date;
    readonly dateTo?: Date;
}

export interface IValidatedRoutineFilters extends IValidatedRoutineRange {
    readonly sortBy?: ValidatedRoutineSortField | undefined;
    readonly sortOrder: ValidationSortOrder;
    readonly page: number;
    readonly limit: number;
}

// Cuántas validaciones de cada estado hubo en un día
export interface IValidationDailyCount {
    readonly date: Date;
    readonly state: ValidatedState;
    readonly count: number;
}

// Datos listos para graficar
export interface IValidationSummary {
    readonly total: number;
    readonly approved: number;
    readonly rejected: number;
    // Solo los meses con validaciones, en orden cronológico 
    readonly byMonth: readonly {
        readonly month: string;
        readonly approved: number;
        readonly rejected: number;
    }[];
}
