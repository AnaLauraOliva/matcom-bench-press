import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { ITrainerProgramFilters } from "../../gateways/trainer-gateway.js";
import type { ITrainerProgramResponse } from "../../models/trainer-response.js";

export interface IListTrainerProgramsRequest {
    readonly actor: IUserActor;
    readonly trainerId: number;
    readonly filters: ITrainerProgramFilters;
}
export interface IListTrainerProgramsResponse {
    readonly trainerId: number;
    readonly programs: ITrainerProgramResponse[];
}
export interface IListTrainerProgramsInputBoundary {
    execute(request: IListTrainerProgramsRequest, output: IListTrainerProgramsOutputBoundary): Promise<void>;
}
export interface IListTrainerProgramsOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IListTrainerProgramsResponse): void;
}
