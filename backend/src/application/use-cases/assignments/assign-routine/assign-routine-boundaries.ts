import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";

export interface IAssignRoutineRequest {
    readonly actor: IUserActor;
    readonly routineId: number;
    readonly clientId: number;
}

export interface IAssignRoutineResponse {
    readonly routineId: number;
    readonly clientId: number;
}

export interface IAssignRoutineInputBoundary {
    execute(
        request: IAssignRoutineRequest,
        output: IAssignRoutineOutputBoundary,
    ): Promise<void>;
}
export interface IAssignRoutineOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IAssignRoutineResponse): void;
}
