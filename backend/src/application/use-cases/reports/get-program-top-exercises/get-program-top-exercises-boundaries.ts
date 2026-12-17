import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IExerciseUsageFilters, IExerciseUsageSort } from "../../../../domain/entities/reports/program-exercise-usage.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { IProgramTopExercisesResponse } from "../../../models/reports/program-exercise-usage-response.js";

export interface IGetProgramTopExercisesRequest {
    readonly actor: IUserActor;
    readonly programId: number;
    readonly filters: IExerciseUsageFilters;
    readonly sort?: IExerciseUsageSort | undefined;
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
