import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IExerciseUsageFilters } from "../../../domain/entities/program-exercise-usage.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IProgramTopExercisesResponse } from "../../models/program-exercise-usage-response.js";

export interface IGetProgramTopExercisesRequest {
    readonly actor: IUserActor;
    readonly programId: number;
    readonly filters: IExerciseUsageFilters;
}

export type IGetProgramTopExercisesResponse = IProgramTopExercisesResponse;

export interface IGetProgramTopExercisesInputBoundary {
    execute(
        request: IGetProgramTopExercisesRequest,
        output: IGetProgramTopExercisesOutputBoundary,
    ): Promise<void>;
}

export interface IGetProgramTopExercisesOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IGetProgramTopExercisesResponse): void;
}
