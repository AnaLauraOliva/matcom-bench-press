import { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import { IListRoutinesRequest } from "../../models/list-routines-request.js";
import { IRoutineSummaryResponse } from "../../models/routine-summary-response.js";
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
