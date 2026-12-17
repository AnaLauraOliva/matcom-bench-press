import { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import { IListRoutinesRequest } from "../../../models/routines/list-routines-request.js";
import { IRoutineSummaryResponse } from "../../../models/routines/routine-summary-response.js";
export interface IListRoutinesResponse {
    readonly routines: IRoutineSummaryResponse[];
    readonly total: number;
    readonly page: number;
    readonly limit: number;
    readonly totalPages: number;
}

export interface IListRoutinesInputBoundary {
    execute(
        request: IListRoutinesRequest,
        output: IListRoutinesOutputBoundary,
    ): Promise<void>;
}
export interface IListRoutinesOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IListRoutinesResponse): void;
}
