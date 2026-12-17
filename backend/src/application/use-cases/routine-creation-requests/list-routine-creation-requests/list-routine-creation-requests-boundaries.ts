import type { RoutineCreationRequestState } from "../../../../domain/entities/routine-creation-requests/routine-creation-request.js";
import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { RoutineCreationRequestSortField } from "../../../gateways/routine-creation-requests/routine-creation-request-gateway.js";
import type { IRoutineCreationRequestResponse } from "../../../models/routine-creation-requests/routine-creation-request-response.js";

export interface IListRoutineCreationRequestsInput {
    readonly actor: IUserActor;
    // Filtros por campos visibles (nunca por ids).
    readonly search?: string | undefined;
    readonly headTrainerName?: string | undefined;
    readonly message?: string | undefined;
    readonly programName?: string | undefined;
    readonly state?: RoutineCreationRequestState | undefined;
    readonly date?: string | undefined;
    readonly dateFrom?: string | undefined;
    readonly dateTo?: string | undefined;
    readonly sortBy?: RoutineCreationRequestSortField | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
}

export interface IListRoutineCreationRequestsResponse {
    readonly requests: IRoutineCreationRequestResponse[];
}

export interface IListRoutineCreationRequestsInputBoundary {
    execute(
        request: IListRoutineCreationRequestsInput,
        output: IListRoutineCreationRequestsOutputBoundary,
    ): Promise<void>;
}

export interface IListRoutineCreationRequestsOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IListRoutineCreationRequestsResponse): void;
}
