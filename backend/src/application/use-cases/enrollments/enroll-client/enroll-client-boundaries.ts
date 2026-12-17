import { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import { IProgramInputBoundary, IProgramOutputBoundary } from "../../../boundaries/programs/program-boundaries.js";

export interface IEnrollClientRequest {
    readonly actor: IUserActor;
    readonly programId: number;
    readonly clientId: number;
    // Si se omite, el tipo de solicitud pendiente decide el estado final.
    readonly state?: string | undefined;
}
export interface IEnrollClientResponse {
    readonly programId: number;
    readonly clientId: number;
    readonly state: string;
    readonly registrationDate: Date;
}
export type IEnrollClientInputBoundary = IProgramInputBoundary<IEnrollClientRequest, IEnrollClientResponse>;
export type IEnrollClientOutputBoundary = IProgramOutputBoundary<IEnrollClientResponse>;
