import { IUserActor } from "../../../domain/entities/user-actor.js";
import { IProgramInputBoundary, IProgramOutputBoundary } from "../../boundaries/program-boundaries.js";
import { INewProgramData } from "../../gateways/program-management-gateway.js";
import { IProgramDetailResponse } from "../../models/program-detail-response.js";

export interface ICreateProgramRequest {
    readonly actor: IUserActor;
    readonly data: INewProgramData;
}
export interface ICreateProgramResponse {
    readonly program: IProgramDetailResponse;
}
export type ICreateProgramInputBoundary = IProgramInputBoundary<ICreateProgramRequest, ICreateProgramResponse>;
export type ICreateProgramOutputBoundary = IProgramOutputBoundary<ICreateProgramResponse>;
