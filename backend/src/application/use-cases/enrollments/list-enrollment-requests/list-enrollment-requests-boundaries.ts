import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { IEnrollmentRequestResponse } from "../../../models/enrollments/enrollment-request-response.js";
import type {
    EnrollmentRequestSortField,
} from "../../../gateways/enrollments/enrollment-request-gateway.js";
import type { EnrollmentRequestType } from "../../../../domain/entities/enrollments/enrollment-request.js";

export interface IListEnrollmentRequestsRequest {
    readonly actor: IUserActor;
    // Día en formato YYYY-MM-DD para filtrar por fecha de solicitud.
    readonly date?: string | undefined;
    // Rango de fechas YYYY-MM-DD, ambos inclusive.
    readonly dateFrom?: string | undefined;
    readonly dateTo?: string | undefined;
    // Texto libre sobre los nombres de cliente y programa.
    readonly search?: string | undefined;
    readonly type?: EnrollmentRequestType | undefined;
    readonly sortBy?: EnrollmentRequestSortField | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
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
