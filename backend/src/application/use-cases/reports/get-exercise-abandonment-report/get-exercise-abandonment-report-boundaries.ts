import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IExerciseAbandonmentSort } from "../../../../domain/entities/reports/exercise-abandonment-report.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { IExerciseAbandonmentReportResponse } from "../../../models/reports/exercise-abandonment-report-response.js";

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
