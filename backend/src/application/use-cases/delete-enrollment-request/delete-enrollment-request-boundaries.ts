import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";

export interface IDeleteEnrollmentRequestRequest {
    readonly actor: IUserActor;
    readonly requestId: number;
}

export interface IDeleteEnrollmentRequestInputBoundary {
    execute(
        request: IDeleteEnrollmentRequestRequest,
        output: IDeleteEnrollmentRequestOutputBoundary,
    ): Promise<void>;
}

export interface IDeleteEnrollmentRequestOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(): void;
}
