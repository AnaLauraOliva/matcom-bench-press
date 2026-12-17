import { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { IPendingRoutineSort } from "../../../gateways/routines/routine-gateway.js";
import { IPendingRoutineResponse } from "../../../models/validation/pending-routine-response.js";

export interface IListValidationRoutinesRequest {
    readonly actor: IUserActor;
    readonly page: number;
    readonly limit: number;
    readonly order?: IPendingRoutineSort | undefined;
}

export interface IListValidationRoutinesResponse {
    readonly routines: IPendingRoutineResponse[];
    readonly total: number;
    readonly page: number;
    readonly limit: number;
    readonly totalPages: number;
}

export interface IListValidationRoutinesInputBoundary {
    execute(
        request: IListValidationRoutinesRequest,
        output: IListValidationRoutinesOutputBoundary,
    ): Promise<void>;
}

export interface IListValidationRoutinesOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IListValidationRoutinesResponse): void;
}
