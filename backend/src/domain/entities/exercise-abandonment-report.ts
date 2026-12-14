import type { SortDirection } from "./sort.js";

// Un ejercicio se considera abandonado por un cliente cuando lo realizó alguna
// vez, pero no lo ha hecho en este periodo. Por ahora el periodo es de un mes;
// vive aquí para que el resto del reporte no repita el valor.
export const ABANDONMENT_PERIOD_MONTHS = 1;

export const MIN_ABANDONMENT_LIMIT = 1;
// Máximo de filas que se puede pedir, para futuras implementaciones
export const MAX_ABANDONMENT_LIMIT = 10;
export const DEFAULT_ABANDONMENT_LIMIT = 10;

// Un CLIENT solo puede consultar su propio top de ejercicios abandonados y,
// como máximo, estos 10. No es configurable por el cliente.
export const CLIENT_ABANDONMENT_LIMIT = 10;

// Programa de entrenamiento al que pertenece alguna rutina del ejercicio.
export interface IAbandonmentProgram {
    readonly id: number;
    readonly name: string;
}

// Entrenador que creó el ejercicio.
export interface IAbandonmentCreator {
    readonly id: number;
    readonly name: string;
}

// Relación cliente-ejercicio: el cliente tiene el ejercicio en alguna rutina
// asignada en estado Activo. `lastPerformedDate` es la última sesión en la que
// ejecutó ese ejercicio, o null si nunca lo hizo (y entonces no hay abandono).
export interface IExerciseAbandonmentPairData {
    readonly clientId: number;
    readonly lastPerformedDate: Date | null;
}

// Datos crudos de un ejercicio antes de calcular su tasa de abandono.
export interface IExerciseAbandonmentData {
    readonly exerciseId: number;
    readonly name: string;
    readonly creator: IAbandonmentCreator;
    readonly programs: readonly IAbandonmentProgram[];
    readonly pairs: readonly IExerciseAbandonmentPairData[];
}

// Una fila del top de ejercicios con mayor tasa de abandono.
export interface IExerciseAbandonmentRow {
    readonly rank: number;
    readonly exerciseId: number;
    readonly name: string;
    readonly creator: IAbandonmentCreator;
    readonly programs: readonly IAbandonmentProgram[];
    // Clientes con el ejercicio en una rutina asignada Activa.
    readonly assignedClients: number;
    // De esos clientes, los que habiéndolo realizado alguna vez no lo han
    // hecho en el periodo. Los que nunca lo ejecutaron no cuentan.
    readonly abandonedClients: number;
    // Porcentaje (0-100) de clientes que lo abandonaron.
    readonly abandonmentRate: number;
}

// Campos ordenables de la tabla del top de abandono. `rank` es derivado: se
// recalcula según el orden visual, no se puede usar como criterio.
export const EXERCISE_ABANDONMENT_SORT_FIELDS = [
    "exerciseId",
    "name",
    "creatorId",
    "creatorName",
    "assignedClients",
    "abandonedClients",
    "abandonmentRate",
] as const;
export type ExerciseAbandonmentSortField =
    (typeof EXERCISE_ABANDONMENT_SORT_FIELDS)[number];

export interface IExerciseAbandonmentSort {
    readonly sortBy?: ExerciseAbandonmentSortField | undefined;
    readonly sortOrder?: SortDirection | undefined;
}

export interface IExerciseAbandonmentSummary {
    // Ejercicios con al menos un cliente asignado.
    readonly exercisesAnalyzed: number;
    // Suma de relaciones cliente-ejercicio (un cliente cuenta una vez por ejercicio).
    readonly assignments: number;
    readonly abandonedAssignments: number;
    // Porcentaje (0-100) sobre todas las relaciones cliente-ejercicio.
    readonly abandonmentRate: number;
}

export interface IExerciseAbandonmentPeriod {
    readonly months: number;
    // Fecha de corte: lo último ejecutado antes de este instante cuenta como
    // abandono, siempre que el cliente haya realizado el ejercicio alguna vez.
    readonly cutoffDate: Date;
}

export interface IExerciseAbandonmentReport {
    readonly generatedAt: Date;
    readonly period: IExerciseAbandonmentPeriod;
    readonly summary: IExerciseAbandonmentSummary;
    readonly exercises: readonly IExerciseAbandonmentRow[];
}
