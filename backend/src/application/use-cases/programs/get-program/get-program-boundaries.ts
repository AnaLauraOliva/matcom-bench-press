import { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import { IProgramInputBoundary, IProgramOutputBoundary } from "../../../boundaries/programs/program-boundaries.js";
import { IProgramDetailResponse } from "../../../models/programs/program-detail-response.js";

export interface IGetProgramRequest {
    readonly actor: IUserActor;
    readonly programId: number;
}
export interface IGetProgramResponse {
    readonly program: IProgramDetailResponse;
}
export type IGetProgramInputBoundary = IProgramInputBoundary<IGetProgramRequest, IGetProgramResponse>;
export type IGetProgramOutputBoundary = IProgramOutputBoundary<IGetProgramResponse>;
