import type {
    IProgressClientInfo,
    IProgressProgram,
    IProgressSession,
} from "../../../domain/entities/reports/progress-report.js";
import type { SessionAccessScope } from "../../../domain/policies/sessions/session-policy.js";

// Filtros que acotan las sesiones que forman el reporte de progreso.
export interface IProgressReportFilters {
    readonly clientId?: number;
    readonly programId?: number;
    readonly routineId?: number;
    readonly dateFrom?: Date;
    readonly dateTo?: Date;
}

export interface IProgressReportGateway {
    // Cliente visible para el alcance del actor; null si no existe o no es accesible.
    findClient(
        scope: SessionAccessScope,
        clientId: number,
    ): Promise<IProgressClientInfo | null>;
    // Programas recibidos o accesibles, incluidos los que no tienen sesiones.
    findPrograms(
        scope: SessionAccessScope,
        filters: IProgressReportFilters,
    ): Promise<readonly IProgressProgram[]>;
    // Solo devuelve las sesiones visibles para el alcance del actor.
    findSessions(
        scope: SessionAccessScope,
        filters: IProgressReportFilters,
    ): Promise<readonly IProgressSession[]>;
}
