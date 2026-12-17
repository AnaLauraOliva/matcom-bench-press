import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IProgressReportSort } from "../../../../domain/entities/reports/progress-report.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { IProgressReportFilters } from "../../../gateways/reports/progress-report-gateway.js";
import type { IProgressReportResponse } from "../../../models/reports/progress-report-response.js";

/** Solicitud del reporte de progreso basado en sesiones ejecutadas. */
export interface IGetProgressReportRequest {
    readonly actor: IUserActor;
    readonly filters: IProgressReportFilters;
    readonly recentLimit: number;
    readonly sort?: IProgressReportSort | undefined;
}

export type IGetProgressReportResponse = IProgressReportResponse;

export interface IGetProgressReportInputBoundary {
    execute(
        request: IGetProgressReportRequest,
        output: IGetProgressReportOutputBoundary,
    ): Promise<void>;
}

export interface IGetProgressReportOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IGetProgressReportResponse): void;
}
