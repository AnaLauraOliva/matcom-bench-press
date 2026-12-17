import { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";

export interface IDeleteLocationRequest {
    readonly actor: IUserActor;
    readonly locationId: number;
}

export interface IDeleteLocationInputBoundary {
    execute(request: IDeleteLocationRequest, output: IDeleteLocationOutputBoundary): Promise<void>;
}

export interface IDeleteLocationOutputBoundary extends IFailureOutputBoundary{
    presentSuccess(): void;
}