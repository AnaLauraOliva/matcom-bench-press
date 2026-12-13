import type { AdjustmentRequestState } from "./adjustment-request.js";

// Un cliente que pidió ajuste de una rutina de un programa
export interface IAdjustedClient {
    readonly clientId: number;
    readonly clientName: string;
    readonly locationId: number;
    readonly locationName: string;
    readonly programId: number;
    readonly programName: string;
    readonly adjustmentRequests: number;
}

// Una sesión de cualquier cliente, ya atribuida a un programa
export interface ILocationSession {
    readonly clientId: number;
    readonly locationId: number;
    readonly programId: number;
    readonly completionRate: number;
}

export interface IAdjustmentPerformanceFilters {
    readonly programId?: number | undefined;
    readonly locationId?: number | undefined;
    readonly state?: AdjustmentRequestState | undefined;
    readonly dateFrom?: Date | undefined;
    readonly dateTo?: Date | undefined;
}

export type PerformanceStatus = "POR_ENCIMA" | "IGUAL" | "POR_DEBAJO" | "SIN_DATOS";

// Fila de la tabla: un cliente frente al promedio de su sede en ese programa
export interface IClientComparison extends IAdjustedClient {
    readonly clientSessions: number;
    readonly clientAverage: number | null;
    readonly locationSessions: number;
    readonly locationAverage: number | null;
    // Puntos porcentuales: cliente menos sede
    readonly difference: number | null;
    readonly status: PerformanceStatus;
}

// Grupo sede + programa, para la gráfica de barras agrupadas
export interface ILocationProgramComparison {
    readonly locationId: number;
    readonly locationName: string;
    readonly programId: number;
    readonly programName: string;
    readonly adjustedClients: number;
    readonly adjustedAverage: number | null;
    readonly locationAverage: number | null;
    readonly difference: number | null;
}

export interface IAdjustmentPerformanceReport {
    readonly rows: readonly IClientComparison[];
    readonly byLocationProgram: readonly ILocationProgramComparison[];
    // Conteo de filas por resultado, para una gráfica circular
    readonly summary: {
        readonly total: number;
        readonly above: number;
        readonly equal: number;
        readonly below: number;
        readonly noData: number;
    };
}
