import { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import { IRoutineFilters } from "../../../gateways/routines/routine-gateway.js";
import { IProgramSummaryResponse } from "../../../models/programs/program-summary-response.js";
import { IRoutineSummaryResponse } from "../../../models/routines/routine-summary-response.js";

export interface IListProgramRoutinesRequest {
    readonly actor: IUserActor;
    readonly programId: number;
    readonly filters: IRoutineFilters;
    readonly page: number;
    readonly limit: number;
}

export interface IProgramRoutinesResponse {
    readonly program: IProgramSummaryResponse;
    readonly routines: IRoutineSummaryResponse[];
    readonly total: number;
    readonly page: number;
    readonly limit: number;
    readonly totalPages: number;
}

export interface IProgramRoutinesInputBoundary {
    execute(
        request: IListProgramRoutinesRequest,
        output: IProgramRoutinesOutputBoundary,
    ): Promise<void>;
}
export interface IProgramRoutinesOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IProgramRoutinesResponse): void;
}
