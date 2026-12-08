import { IUserActor } from "../../../domain/entities/user-actor.js";
import { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import { IProgramFilters } from "../../gateways/program-gateway.js";
import { IProgramSummaryResponse } from "../../models/program-summary-response.js";

export interface IListProgramsRequest {
    readonly actor: IUserActor;
    readonly filters: IProgramFilters;
}

export interface IListProgramsResponse {
    readonly programs: IProgramSummaryResponse[];
}

export interface IListProgramsInputBoundary {
    execute(
        request: IListProgramsRequest,
        output: IListProgramsOutputBoundary,
    ): Promise<void>;
}
export interface IListProgramsOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IListProgramsResponse): void;
}