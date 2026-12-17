import { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import { IProgramInputBoundary, IProgramOutputBoundary } from "../../../boundaries/programs/program-boundaries.js";
import { IProgramChanges } from "../../../gateways/programs/program-management-gateway.js";
import { IProgramDetailResponse } from "../../../models/programs/program-detail-response.js";

export interface IUpdateProgramRequest {
    readonly actor: IUserActor;
    readonly programId: number;
    readonly changes: IProgramChanges;
}
export interface IUpdateProgramResponse {
    readonly program: IProgramDetailResponse;
}
export type IUpdateProgramInputBoundary = IProgramInputBoundary<IUpdateProgramRequest, IUpdateProgramResponse>;
export type IUpdateProgramOutputBoundary = IProgramOutputBoundary<IUpdateProgramResponse>;
