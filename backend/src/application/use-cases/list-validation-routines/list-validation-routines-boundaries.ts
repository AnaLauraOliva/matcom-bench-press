import { IUserActor } from "../../../domain/entities/user-actor.js";
import { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IPendingRoutineSort } from "../../gateways/routine-gateway.js";
import { IPendingRoutineResponse } from "../../models/pending-routine-response.js";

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
