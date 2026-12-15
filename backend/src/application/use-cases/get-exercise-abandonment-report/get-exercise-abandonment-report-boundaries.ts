import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IExerciseAbandonmentSort } from "../../../domain/entities/exercise-abandonment-report.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IExerciseAbandonmentReportResponse } from "../../models/exercise-abandonment-report-response.js";

export interface IGetExerciseAbandonmentReportRequest {
    readonly actor: IUserActor;
    readonly programId?: number;
    readonly limit: number;
    readonly sort?: IExerciseAbandonmentSort | undefined;
}

export type IGetExerciseAbandonmentReportResponse =
    IExerciseAbandonmentReportResponse;

export interface IGetExerciseAbandonmentReportInputBoundary {
    execute(
        request: IGetExerciseAbandonmentReportRequest,
        output: IGetExerciseAbandonmentReportOutputBoundary,
    ): Promise<void>;
}

export interface IGetExerciseAbandonmentReportOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IGetExerciseAbandonmentReportResponse): void;
}
