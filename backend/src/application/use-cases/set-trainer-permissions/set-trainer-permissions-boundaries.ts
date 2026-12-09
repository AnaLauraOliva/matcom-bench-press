import { IUserActor } from "../../../domain/entities/user-actor.js";
import { IProgramInputBoundary, IProgramOutputBoundary } from "../../boundaries/program-boundaries.js";
import { ITrainerPermissionsInput } from "../../gateways/program-management-gateway.js";

export interface ISetTrainerPermissionsRequest {
    readonly actor: IUserActor;
    readonly programId: number;
    readonly trainerId: number;
    readonly permissions: ITrainerPermissionsInput;
}
export interface ISetTrainerPermissionsResponse {
    readonly programId: number;
    readonly trainerId: number;
    readonly canGenerate: boolean;
    readonly canValidate: boolean;
}
export type ISetTrainerPermissionsInputBoundary = IProgramInputBoundary<ISetTrainerPermissionsRequest, ISetTrainerPermissionsResponse>;
export type ISetTrainerPermissionsOutputBoundary = IProgramOutputBoundary<ISetTrainerPermissionsResponse>;
