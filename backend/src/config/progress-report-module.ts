import type { IProgressReportGateway } from "../application/gateways/progress-report-gateway.js";
import { GetProgressReportInteractor } from "../application/use-cases/get-progress-report/get-progress-report-interactor.js";
import { SessionPolicy } from "../domain/policies/session-policy.js";
import { GetProgressReportController } from "../interfaces/controllers/get-progress-report-controller.js";
import type { SessionResolver } from "../interfaces/http/session-resolver.js";

export interface ProgressReportModuleDependencies {
    readonly report: IProgressReportGateway;
    readonly sessions: SessionResolver;
}

/** Cableado del reporte de progreso basado en sesiones ejecutadas. */
export function createProgressReportControllers({
    report,
    sessions,
}: ProgressReportModuleDependencies) {
    const getProgressReport = new GetProgressReportInteractor(
        report,
        new SessionPolicy(),
    );

    return {
        getProgressReport: new GetProgressReportController(
            sessions,
            getProgressReport,
        ),
    };
}
