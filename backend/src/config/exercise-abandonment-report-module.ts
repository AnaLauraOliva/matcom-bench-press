import type { IExerciseAbandonmentReportGateway } from "../application/gateways/exercise-abandonment-report-gateway.js";
import { GetExerciseAbandonmentReportInteractor } from "../application/use-cases/get-exercise-abandonment-report/get-exercise-abandonment-report-interactor.js";
import { ExerciseAbandonmentReportPolicy } from "../domain/policies/exercise-abandonment-report-policy.js";
import { GetExerciseAbandonmentReportController } from "../interfaces/controllers/get-exercise-abandonment-report-controller.js";
import type { SessionResolver } from "../interfaces/http/session-resolver.js";

export interface ExerciseAbandonmentReportModuleDependencies {
    readonly report: IExerciseAbandonmentReportGateway;
    readonly sessions: SessionResolver;
}

/** Cableado del reporte de abandono de ejercicios. */
export function createExerciseAbandonmentReportControllers({
    report,
    sessions,
}: ExerciseAbandonmentReportModuleDependencies) {
    const getExerciseAbandonmentReport =
        new GetExerciseAbandonmentReportInteractor(
            report,
            new ExerciseAbandonmentReportPolicy(),
        );

    return {
        getExerciseAbandonmentReport: new GetExerciseAbandonmentReportController(
            sessions,
            getExerciseAbandonmentReport,
        ),
    };
}
