import type {
    IExerciseAbandonmentReportFilters,
    IExerciseAbandonmentReportGateway,
} from "../../application/gateways/exercise-abandonment-report-gateway.js";
import type { IExerciseAbandonmentData } from "../../domain/entities/exercise-abandonment-report.js";
import type { SessionAccessScope } from "../../domain/policies/session-policy.js";
import type {
    IExerciseAbandonmentRecord,
    IExerciseAbandonmentReportDataSource,
} from "../data-sources/exercise-abandonment-report-data-source.js";

export class ExerciseAbandonmentReportGatewayImpl
    implements IExerciseAbandonmentReportGateway
{
    constructor(
        private readonly dataSource: IExerciseAbandonmentReportDataSource,
    ) {}

    async findExercises(
        scope: SessionAccessScope,
        filters: IExerciseAbandonmentReportFilters,
    ): Promise<readonly IExerciseAbandonmentData[]> {
        const records = await this.dataSource.findExercises(scope, filters);
        return records.map(toExerciseAbandonmentData);
    }
}

function toExerciseAbandonmentData(
    record: IExerciseAbandonmentRecord,
): IExerciseAbandonmentData {
    return {
        exerciseId: record.idExercise,
        name: record.name,
        creator: {
            id: record.creator.idTrainer,
            name: record.creator.name,
        },
        programs: record.programs.map((program) => ({
            id: program.idProgram,
            name: program.name,
        })),
        pairs: record.pairs.map((pair) => ({
            clientId: pair.idClient,
            lastPerformedDate: pair.lastPerformedDate,
        })),
    };
}
