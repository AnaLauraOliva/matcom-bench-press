import type { AssignmentState } from "../../../../domain/entities/assignments/assignment-state.js";
import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";

export interface IChangeAssignmentStateRequest {
    readonly actor: IUserActor;
    readonly routineId: number;
    readonly clientId: number;
    readonly state: AssignmentState;
}

export interface IChangeAssignmentStateResponse {
    readonly routineId: number;
    readonly clientId: number;
    readonly state: AssignmentState;
}

export interface IChangeAssignmentStateInputBoundary {
    execute(
        request: IChangeAssignmentStateRequest,
        output: IChangeAssignmentStateOutputBoundary,
    ): Promise<void>;
}
export interface IChangeAssignmentStateOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IChangeAssignmentStateResponse): void;
}
