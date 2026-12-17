export const ADJUSTMENT_REQUEST_STATES = [
    "Pendiente",
    "En revisión",
    "Aplicado",
    "Rechazado",
    "Cancelada",
] as const;

export type AdjustmentRequestState = (typeof ADJUSTMENT_REQUEST_STATES)[number];

export const ADJUSTMENT_REQUEST_TARGET_STATES = [
    "En revisión",
    "Aplicado",
    "Rechazado",
    "Cancelada",
] as const;

export type AdjustmentRequestTargetState =
    (typeof ADJUSTMENT_REQUEST_TARGET_STATES)[number];

export const INITIAL_ADJUSTMENT_REQUEST_STATE: AdjustmentRequestState =
    "Pendiente";

export const OPEN_ADJUSTMENT_REQUEST_STATES: readonly AdjustmentRequestState[] = [
    "Pendiente",
    "En revisión",
];

export function isAdjustmentRequestState(
    value: unknown,
): value is AdjustmentRequestState {
    return (
        typeof value === "string" &&
        (ADJUSTMENT_REQUEST_STATES as readonly string[]).includes(value)
    );
}

export function isOpenAdjustmentRequestState(
    state: AdjustmentRequestState,
): boolean {
    return (OPEN_ADJUSTMENT_REQUEST_STATES as readonly string[]).includes(
        state,
    );
}

/** Devuelve la fecha actual truncada al inicio del día en UTC (compatible con columnas DATE). */
export function todayUtcDate(): Date {
    const now = new Date();
    return new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
}

export interface IAdjustmentRequest {
    readonly id: number;
    readonly clientId: number;
    readonly clientName: string;
    readonly trainerId: number;
    readonly trainerName: string;
    readonly routineId: number;
    readonly routineName: string;
    readonly reason: string | null;
    readonly result: string | null;
    readonly state: AdjustmentRequestState;
    readonly date: Date;
    readonly resolvedAt: Date | null;
}

export interface IAdjustmentTrainerOption {
    readonly trainerId: number;
    readonly name: string;
    readonly specialty: string;
    readonly isHeadTrainer: boolean;
}
