import type { IAdjustmentPerformanceGateway } from "../../../application/gateways/reports/adjustment-performance-gateway.js";
import type {
    IAdjustedClient,
    IAdjustmentPerformanceFilters,
    ILocationSession,
} from "../../../domain/entities/reports/adjustment-performance.js";
import type { SessionAccessScope } from "../../../domain/policies/sessions/session-policy.js";
import type { IAdjustmentPerformanceDataSource } from "../../data-sources/reports/adjustment-performance-data-source.js";

export class AdjustmentPerformanceGatewayImpl implements IAdjustmentPerformanceGateway {
    constructor(private readonly dataSource: IAdjustmentPerformanceDataSource) {}

    programExists(programId: number): Promise<boolean> {
        return this.dataSource.programExists(programId);
    }

    findProgramIds(scope: SessionAccessScope, programId?: number): Promise<readonly number[]> {
        return this.dataSource.findProgramIds(scope, programId);
    }

    async findAdjustedClients(
        programIds: readonly number[],
        filters: IAdjustmentPerformanceFilters,
    ): Promise<readonly IAdjustedClient[]> {
        const records = await this.dataSource.findAdjustedClients(programIds, filters);
        return records.map(({ idClient, idLocation, idProgram, ...rest }) => ({
            ...rest,
            clientId: idClient,
            locationId: idLocation,
            programId: idProgram,
        }));
    }

    async findSessions(
        programIds: readonly number[],
        locationIds: readonly number[],
        filters: IAdjustmentPerformanceFilters,
    ): Promise<readonly ILocationSession[]> {
        const records = await this.dataSource.findSessions(programIds, locationIds, filters);
        return records.map((record) => ({
            clientId: record.idClient,
            locationId: record.idLocation,
            programId: record.idProgram,
            completionRate: record.completionRate,
        }));
    }
}
