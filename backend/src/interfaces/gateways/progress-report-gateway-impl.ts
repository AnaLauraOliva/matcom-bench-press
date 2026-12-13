import type {
    IProgressReportFilters,
    IProgressReportGateway,
} from "../../application/gateways/progress-report-gateway.js";
import type {
    IProgressClientInfo,
    IProgressProgram,
    IProgressSession,
} from "../../domain/entities/progress-report.js";
import { utcTimeDateToMinutes } from "../../domain/entities/training-session.js";
import type { SessionAccessScope } from "../../domain/policies/session-policy.js";
import type {
    IProgressReportDataSource,
    IProgressSessionRecord,
} from "../data-sources/progress-report-data-source.js";

/** Implementación del gateway del reporte de progreso. */
export class ProgressReportGatewayImpl implements IProgressReportGateway {
    constructor(private readonly dataSource: IProgressReportDataSource) {}

    async findClient(
        scope: SessionAccessScope,
        clientId: number,
    ): Promise<IProgressClientInfo | null> {
        const record = await this.dataSource.findClient(scope, clientId);
        if (record === null) return null;
        return { id: record.idClient, name: record.name };
    }

    async findSessions(
        scope: SessionAccessScope,
        filters: IProgressReportFilters,
    ): Promise<readonly IProgressSession[]> {
        const records = await this.dataSource.findSessions(scope, filters);
        return records.map(toProgressSession);
    }

    async findPrograms(
        scope: SessionAccessScope,
        filters: IProgressReportFilters,
    ): Promise<readonly IProgressProgram[]> {
        const records = await this.dataSource.findPrograms(scope, filters);
        return records.map((record) => ({
            id: record.id,
            name: record.name,
        }));
    }
}

function toProgressSession(
    record: IProgressSessionRecord,
): IProgressSession {
    return {
        sessionId: record.idSession,
        clientId: record.idClient,
        clientName: record.clientName,
        routineId: record.idRoutine,
        routineName: record.routineName,
        programs: record.programs,
        date: record.date,
        durationMinutes: utcTimeDateToMinutes(record.duration),
        completionRate: record.completionRate,
        executedExercises: record.executedExercises,
        completedExercises: record.completedExercises,
        totalRoutineExercises: record.totalRoutineExercises,
    };
}
