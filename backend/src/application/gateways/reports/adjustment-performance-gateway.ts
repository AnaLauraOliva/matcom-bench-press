import type {
    IAdjustedClient,
    IAdjustmentPerformanceFilters,
    ILocationSession,
} from "../../../domain/entities/reports/adjustment-performance.js";
import type { SessionAccessScope } from "../../../domain/policies/sessions/session-policy.js";

export interface IAdjustmentPerformanceGateway {
    programExists(programId: number): Promise<boolean>;
    // Programas visibles para el actor (o solo el pedido, si es visible)
    findProgramIds(scope: SessionAccessScope, programId?: number): Promise<readonly number[]>;
    findAdjustedClients(
        programIds: readonly number[],
        filters: IAdjustmentPerformanceFilters,
    ): Promise<readonly IAdjustedClient[]>;
    // Sesiones de todos los clientes de esas sedes en esos programas
    findSessions(
        programIds: readonly number[],
        locationIds: readonly number[],
        filters: IAdjustmentPerformanceFilters,
    ): Promise<readonly ILocationSession[]>;
}
