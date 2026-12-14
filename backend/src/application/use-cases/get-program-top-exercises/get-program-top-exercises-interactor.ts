import type { ExerciseUsageAnalyzer } from "../../../domain/services/exercise-usage-analyzer.js";
import type { IProgramExerciseUsageGateway } from "../../gateways/program-exercise-usage-gateway.js";
import { toProgramTopExercisesResponse } from "../../models/program-exercise-usage-response.js";
import { toProgramSummaryResponse } from "../../models/program-summary-response.js";
import type { ProgramAccessChecker } from "../../services/program-access-checker.js";
import type {
    IGetProgramTopExercisesInputBoundary,
    IGetProgramTopExercisesOutputBoundary,
    IGetProgramTopExercisesRequest,
} from "./get-program-top-exercises-boundaries.js";

export class GetProgramTopExercisesInteractor
    implements IGetProgramTopExercisesInputBoundary
{
    constructor(
        private readonly accessChecker: ProgramAccessChecker,
        private readonly exerciseUsage: IProgramExerciseUsageGateway,
        private readonly analyzer: ExerciseUsageAnalyzer,
    ) {}

    async execute(
        { actor, programId, filters, sort }: IGetProgramTopExercisesRequest,
        output: IGetProgramTopExercisesOutputBoundary,
    ): Promise<void> {
        // Misma matriz de acceso que GET /api/programs/:id/routines
        const access = await this.accessChecker.check(actor, programId);
        if (!access.granted) {
            output.presentFailure(access.failure);
            return;
        }

        const usage = await this.exerciseUsage.findByProgram(programId);
        const analysis = this.analyzer.analyze(usage, filters, sort ?? {});

        output.presentSuccess(
            toProgramTopExercisesResponse(
                toProgramSummaryResponse(access.program),
                analysis,
            ),
        );
    }
}
