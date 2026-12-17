import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { ITrainerProgramFilters } from "../../../gateways/trainers/trainer-gateway.js";
import type { ITrainerProgramResponse } from "../../../models/trainers/trainer-response.js";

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
