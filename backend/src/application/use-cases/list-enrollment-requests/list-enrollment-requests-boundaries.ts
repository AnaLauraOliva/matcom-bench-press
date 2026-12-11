import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IEnrollmentRequestResponse } from "../../models/enrollment-request-response.js";

export interface IListEnrollmentRequestsRequest {
    readonly actor: IUserActor;
    // Día en formato YYYY-MM-DD para filtrar por fecha de solicitud.
    readonly date?: string | undefined;
}

export interface IListEnrollmentRequestsResponse {
    readonly requests: IEnrollmentRequestResponse[];
}

export interface IListEnrollmentRequestsInputBoundary {
    execute(
        request: IListEnrollmentRequestsRequest,
        output: IListEnrollmentRequestsOutputBoundary,
    ): Promise<void>;
}

export interface IListEnrollmentRequestsOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IListEnrollmentRequestsResponse): void;
}
