import { IUserActor } from "../../../domain/entities/user-actor.js";
import { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import { IProgramFilters } from "../../gateways/program-gateway.js";
import { IProgramSummaryResponse } from "../../models/program-summary-response.js";

export interface IListProgramsRequest {
    readonly actor: IUserActor;
    readonly filters: IProgramFilters;
    readonly page: number;
    readonly limit: number;
}

export interface IListProgramsResponse {
    readonly programs: IProgramSummaryResponse[];
    readonly total: number;
    readonly page: number;
    readonly limit: number;
    readonly totalPages: number;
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