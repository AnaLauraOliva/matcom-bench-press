import { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import { IRoutineDetailsResponse } from "../../../models/routines/routine-details-response.js";
import { IGetRoutineRequest } from "../../../models/routines/target-routine-request.js";

export interface IGetRoutineResponse {
    readonly routine: IRoutineDetailsResponse;
}

export interface IGetRoutineInputBoundary {
    execute(
        request: IGetRoutineRequest,
        output: IGetRoutineOutputBoundary,
    ): Promise<void>;
}

export interface IGetRoutineOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IGetRoutineResponse): void;
}
