import { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import { IGenerationParametersResponse } from "../../models/generation-parameters-response.js";
import { ITargetRoutineRequest } from "../../models/target-routine-request.js";

export interface IGetRoutineParametersResponse {
    readonly parameters: IGenerationParametersResponse;
}

export interface IGetRoutineParametersInputBoundary {
    execute(
        request: ITargetRoutineRequest,
        output: IGetRoutineParametersOutputBoundary,
    ): Promise<void>;
}
export interface IGetRoutineParametersOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IGetRoutineParametersResponse): void;
}
