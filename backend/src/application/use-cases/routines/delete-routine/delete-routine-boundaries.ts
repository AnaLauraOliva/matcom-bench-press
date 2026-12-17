import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";

export interface DeleteRoutineRequest {
    readonly actor: IUserActor;
    readonly routineId: number;
}

export interface DeleteRoutineInputBoundary {
    execute(
        request: DeleteRoutineRequest,
        output: DeleteRoutineOutputBoundary,
    ): Promise<void>;
}

export interface DeleteRoutineOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(): void;
}
