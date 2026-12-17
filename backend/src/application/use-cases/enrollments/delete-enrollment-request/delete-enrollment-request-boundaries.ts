import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";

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
