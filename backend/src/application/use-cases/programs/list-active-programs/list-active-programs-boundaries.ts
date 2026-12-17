import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { IRequestOptionResponse } from "../../../models/enrollments/request-option-response.js";

export interface IListActiveProgramsRequest {
    readonly actor: IUserActor;
    readonly clientId: number;
}

export interface IListActiveProgramsResponse {
    readonly clientId: number;
    readonly programs: readonly IRequestOptionResponse[];
}

export interface IListActiveProgramsInputBoundary {
    execute(
        request: IListActiveProgramsRequest,
        output: IListActiveProgramsOutputBoundary,
    ): Promise<void>;
}

export interface IListActiveProgramsOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IListActiveProgramsResponse): void;
}
