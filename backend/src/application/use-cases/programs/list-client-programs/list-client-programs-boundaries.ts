import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { EnrollmentState } from "../../../../domain/entities/enrollments/enrollment-state.js";
import type { IClientEnrollmentSort } from "../../../gateways/clients/client-gateway.js";
import type { IClientProgramEnrollmentResponse } from "../../../models/clients/client-response.js";

export interface IListClientProgramsRequest {
    readonly actor: IUserActor;
    readonly clientId: number;
    readonly state?: EnrollmentState | undefined;
    readonly order?: IClientEnrollmentSort | undefined;
}
export interface IListClientProgramsResponse {
    readonly clientId: number;
    readonly enrollments: IClientProgramEnrollmentResponse[];
}
export interface IListClientProgramsInputBoundary {
    execute(request: IListClientProgramsRequest, output: IListClientProgramsOutputBoundary): Promise<void>;
}
export interface IListClientProgramsOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IListClientProgramsResponse): void;
}
