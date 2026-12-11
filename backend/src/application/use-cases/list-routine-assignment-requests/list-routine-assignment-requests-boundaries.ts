import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IRoutineAssignmentRequestResponse } from "../../models/routine-assignment-request-response.js";
import type {
    RoutineAssignmentRequestSortField,
} from "../../gateways/routine-assignment-request-gateway.js";
import type { RoutineAssignmentRequestType } from "../../../domain/entities/routine-assignment-request.js";

export interface IListRoutineAssignmentRequestsRequest {
    readonly actor: IUserActor;
    // Día en formato YYYY-MM-DD para filtrar por fecha de solicitud.
    readonly date?: string | undefined;
    // Rango de fechas YYYY-MM-DD, ambos inclusive.
    readonly dateFrom?: string | undefined;
    readonly dateTo?: string | undefined;
    // Texto libre sobre los nombres de cliente y rutina.
    readonly search?: string | undefined;
    readonly type?: RoutineAssignmentRequestType | undefined;
    readonly sortBy?: RoutineAssignmentRequestSortField | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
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
