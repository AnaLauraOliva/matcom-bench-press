import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IEnrollmentRequestResponse } from "../../models/enrollment-request-response.js";

export interface ICreateEnrollmentRequestRequest {
    readonly actor: IUserActor;
    readonly clientId: number;
    readonly programId: number;
}

export interface ICreateEnrollmentRequestResponse {
    readonly request: IEnrollmentRequestResponse;
}

export interface ICreateEnrollmentRequestInputBoundary {
    execute(
        request: ICreateEnrollmentRequestRequest,
        output: ICreateEnrollmentRequestOutputBoundary,
    ): Promise<void>;
}

export interface ICreateEnrollmentRequestOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: ICreateEnrollmentRequestResponse): void;
}
