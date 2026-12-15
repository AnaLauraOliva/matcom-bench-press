import { IUserActor } from "../../../domain/entities/user-actor.js";
import { IProgramInputBoundary, IProgramOutputBoundary } from "../../boundaries/program-boundaries.js";
import { IProgramDetailResponse } from "../../models/program-detail-response.js";

export interface IGetProgramRequest {
    readonly actor: IUserActor;
    readonly programId: number;
}
export interface IGetProgramResponse {
    readonly program: IProgramDetailResponse;
}
export type IGetProgramInputBoundary = IProgramInputBoundary<IGetProgramRequest, IGetProgramResponse>;
export type IGetProgramOutputBoundary = IProgramOutputBoundary<IGetProgramResponse>;
