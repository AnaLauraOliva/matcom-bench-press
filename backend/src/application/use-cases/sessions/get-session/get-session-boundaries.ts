import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { ITrainingSessionResponse } from "../../../models/sessions/training-session-response.js";

/** Solicitud para consultar una sesión específica por identificador. */
export interface IGetSessionRequest {
    readonly actor: IUserActor;
    readonly sessionId: number;
}

/** Respuesta exitosa con el detalle de una sesión. */
export interface IGetSessionResponse {
    readonly session: ITrainingSessionResponse;
}

export interface IGetSessionInputBoundary {
    execute(
        request: IGetSessionRequest,
        output: IGetSessionOutputBoundary,
    ): Promise<void>;
}

export interface IGetSessionOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IGetSessionResponse): void;
}
