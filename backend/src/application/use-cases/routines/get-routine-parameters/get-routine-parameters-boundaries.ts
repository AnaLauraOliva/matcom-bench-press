import { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import { IGenerationParametersResponse } from "../../../models/routines/generation-parameters-response.js";
import { ITargetRoutineRequest } from "../../../models/routines/target-routine-request.js";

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
