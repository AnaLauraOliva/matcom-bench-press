import type { IRoutineValidationHistoryEntry } from "../../../../domain/entities/validation/routine-validation-history.js";
import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { IRoutineValidationHistoryFilters } from "../../../gateways/routines/routine-gateway.js";

export interface IGetRoutineValidationHistoryRequest {
    readonly actor: IUserActor;
    readonly routineId: number;
    readonly filters: IRoutineValidationHistoryFilters;
}

export interface IGetRoutineValidationHistoryResponse {
    readonly routineId: number;
    readonly history: readonly IRoutineValidationHistoryEntry[];
    readonly total: number;
    readonly page: number;
    readonly limit: number;
}

export interface IGetRoutineValidationHistoryInputBoundary {
    execute(
        request: IGetRoutineValidationHistoryRequest,
        output: IGetRoutineValidationHistoryOutputBoundary,
    ): Promise<void>;
}

export interface IGetRoutineValidationHistoryOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IGetRoutineValidationHistoryResponse): void;
}
