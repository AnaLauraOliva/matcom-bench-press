import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IRoutineComparisonResponse } from "../../models/routine-comparison-response.js";

export interface ICompareRoutinesRequest {
    readonly actor: IUserActor;
    // Ids ya validados: entre 2 y 5, sin repetidos. Se conserva el orden pedido.
    readonly routineIds: readonly number[];
}

export type ICompareRoutinesResponse = IRoutineComparisonResponse;

export interface ICompareRoutinesInputBoundary {
    execute(
        request: ICompareRoutinesRequest,
        output: ICompareRoutinesOutputBoundary,
    ): Promise<void>;
}
export interface ICompareRoutinesOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: ICompareRoutinesResponse): void;
}
