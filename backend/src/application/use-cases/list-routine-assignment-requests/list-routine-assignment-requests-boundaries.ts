import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IRoutineAssignmentRequestResponse } from "../../models/routine-assignment-request-response.js";

export interface IListRoutineAssignmentRequestsRequest {
    readonly actor: IUserActor;
    // Día en formato YYYY-MM-DD para filtrar por fecha de solicitud.
    readonly date?: string | undefined;
}

export interface IListRoutineAssignmentRequestsResponse {
    readonly requests: IRoutineAssignmentRequestResponse[];
}

export interface IListRoutineAssignmentRequestsInputBoundary {
    execute(
        request: IListRoutineAssignmentRequestsRequest,
        output: IListRoutineAssignmentRequestsOutputBoundary,
    ): Promise<void>;
}

export interface IListRoutineAssignmentRequestsOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IListRoutineAssignmentRequestsResponse): void;
}
