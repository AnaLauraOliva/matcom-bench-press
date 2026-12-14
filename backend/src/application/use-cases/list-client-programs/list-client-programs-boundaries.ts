import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { EnrollmentState } from "../../../domain/entities/enrollment-state.js";
import type { IClientEnrollmentSort } from "../../gateways/client-gateway.js";
import type { IClientProgramEnrollmentResponse } from "../../models/client-response.js";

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
