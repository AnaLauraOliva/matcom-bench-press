import { IUserActor } from "../../../domain/entities/user-actor.js";
import { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import { IRoutineFilters } from "../../gateways/routine-gateway.js";
import { IProgramSummaryResponse } from "../../models/program-summary-response.js";
import { IRoutineSummaryResponse } from "../../models/routine-summary-response.js";

export interface IListProgramRoutinesRequest {
    readonly actor: IUserActor;
    readonly programId: number;
    readonly filters: IRoutineFilters;
}

export interface IProgramRoutinesResponse {
    readonly program: IProgramSummaryResponse;
    readonly routines: IRoutineSummaryResponse[];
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
