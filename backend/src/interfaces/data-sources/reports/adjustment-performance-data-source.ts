import type { IAdjustmentPerformanceFilters } from "../../../domain/entities/reports/adjustment-performance.js";
import type { SessionAccessScope } from "../../../domain/policies/sessions/session-policy.js";

export interface IAdjustedClientRecord {
    readonly idClient: number;
    readonly clientName: string;
    readonly idLocation: number;
    readonly locationName: string;
    readonly idProgram: number;
    readonly programName: string;
    readonly adjustmentRequests: number;
}

export interface ILocationSessionRecord {
    readonly idClient: number;
    readonly idLocation: number;
    readonly idProgram: number;
    readonly completionRate: number;
}

export interface IAdjustmentPerformanceDataSource {
    programExists(idProgram: number): Promise<boolean>;
    findProgramIds(scope: SessionAccessScope, idProgram?: number): Promise<readonly number[]>;
    findAdjustedClients(
        idPrograms: readonly number[],
        filters: IAdjustmentPerformanceFilters,
    ): Promise<readonly IAdjustedClientRecord[]>;
    findSessions(
        idPrograms: readonly number[],
        idLocations: readonly number[],
        filters: IAdjustmentPerformanceFilters,
    ): Promise<readonly ILocationSessionRecord[]>;
}
