import { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import { IProgramInputBoundary, IProgramOutputBoundary } from "../../../boundaries/programs/program-boundaries.js";
import { INewProgramData } from "../../../gateways/programs/program-management-gateway.js";
import { IProgramDetailResponse } from "../../../models/programs/program-detail-response.js";

export interface ICreateProgramRequest {
    readonly actor: IUserActor;
    readonly data: INewProgramData;
}
export interface ICreateProgramResponse {
    readonly program: IProgramDetailResponse;
}
export type ICreateProgramInputBoundary = IProgramInputBoundary<ICreateProgramRequest, ICreateProgramResponse>;
export type ICreateProgramOutputBoundary = IProgramOutputBoundary<ICreateProgramResponse>;
