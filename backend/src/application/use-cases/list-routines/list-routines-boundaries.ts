import { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import { IListRoutinesRequest } from "../../models/list-routines-response.js";
import { IRoutineSummaryResponse } from "../../models/routine-summary-response.js";
//Como aun no se decide si va a haber paginación o no entonces las cosas necesarias para la paginación irán comentadas
export interface IListRoutinesResponse {
    readonly routines: IRoutineSummaryResponse[];
    // readonly total: number;
    // readonly page: number;
    // readonly limit: number;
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
