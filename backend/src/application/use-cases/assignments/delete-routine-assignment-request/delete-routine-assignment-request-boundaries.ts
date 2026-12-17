import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";

export interface IDeleteRoutineAssignmentRequestRequest {
    readonly actor: IUserActor;
    readonly requestId: number;
}

export interface IDeleteRoutineAssignmentRequestInputBoundary {
    execute(
        request: IDeleteRoutineAssignmentRequestRequest,
        output: IDeleteRoutineAssignmentRequestOutputBoundary,
    ): Promise<void>;
}

export interface IDeleteRoutineAssignmentRequestOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(): void;
}
