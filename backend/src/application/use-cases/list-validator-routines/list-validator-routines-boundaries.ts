import type {
    IValidatedRoutineFilters,
} from "../../../domain/entities/validated-routine.js";
import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IValidatorRoutinesResponse } from "../../models/validator-routines-response.js";

export interface IListValidatorRoutinesRequest {
    readonly actor: IUserActor;
    readonly validatorId: number;
    readonly filters: IValidatedRoutineFilters;
}

export type IListValidatorRoutinesResponse = IValidatorRoutinesResponse;

export interface IListValidatorRoutinesInputBoundary {
    execute(
        request: IListValidatorRoutinesRequest,
        output: IListValidatorRoutinesOutputBoundary,
    ): Promise<void>;
}

export interface IListValidatorRoutinesOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IListValidatorRoutinesResponse): void;
}
