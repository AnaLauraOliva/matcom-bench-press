import type {
    IPerformanceFilters,
    IPerformanceProgram,
    IPerformanceSession,
} from "../../../domain/entities/reports/intensity-performance.js";
import type { SessionAccessScope } from "../../../domain/policies/sessions/session-policy.js";

export interface IIntensityPerformanceGateway {
    programExists(programId: number): Promise<boolean>;
    // Programas visibles para el actor (o solo el pedido, si es visible)
    findPrograms(scope: SessionAccessScope, programId?: number): Promise<readonly IPerformanceProgram[]>;
    findSessions(
        programIds: readonly number[],
        filters: IPerformanceFilters,
    ): Promise<readonly IPerformanceSession[]>;
}
