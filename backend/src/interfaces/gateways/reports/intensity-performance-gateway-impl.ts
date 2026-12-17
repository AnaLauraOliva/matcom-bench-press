import type { IIntensityPerformanceGateway } from "../../../application/gateways/reports/intensity-performance-gateway.js";
import type {
    IPerformanceFilters,
    IPerformanceProgram,
    IPerformanceSession,
} from "../../../domain/entities/reports/intensity-performance.js";
import type { SessionAccessScope } from "../../../domain/policies/sessions/session-policy.js";
import type { IIntensityPerformanceDataSource } from "../../data-sources/reports/intensity-performance-data-source.js";

export class IntensityPerformanceGatewayImpl implements IIntensityPerformanceGateway {
    constructor(private readonly dataSource: IIntensityPerformanceDataSource) {}

    programExists(programId: number): Promise<boolean> {
        return this.dataSource.programExists(programId);
    }

    async findPrograms(
        scope: SessionAccessScope,
        programId?: number,
    ): Promise<readonly IPerformanceProgram[]> {
        const records = await this.dataSource.findPrograms(scope, programId);
        return records.map(({ idProgram, name }) => ({ id: idProgram, name }));
    }

    async findSessions(
        programIds: readonly number[],
        filters: IPerformanceFilters,
    ): Promise<readonly IPerformanceSession[]> {
        const records = await this.dataSource.findSessions(programIds, filters);
        return records.map((record) => ({
            clientId: record.idClient,
            clientName: record.clientName,
            programIds: record.idPrograms,
            exercises: record.exercises,
        }));
    }
}
