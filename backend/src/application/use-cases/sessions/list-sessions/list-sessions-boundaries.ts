import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { ISessionFilters } from "../../../gateways/sessions/training-session-gateway.js";
import type { ITrainingSessionResponse } from "../../../models/sessions/training-session-response.js";

/** Solicitud paginada para consultar el historial de sesiones visibles para el actor. */
export interface IListSessionsRequest {
    readonly actor: IUserActor;
    readonly filters: ISessionFilters;
}

/** Página de historial de sesiones. */
export interface IListSessionsResponse {
    readonly items: readonly ITrainingSessionResponse[];
    readonly page: number;
    readonly limit: number;
    readonly total: number;
    readonly totalPages: number;
}

export interface IListSessionsInputBoundary {
    execute(
        request: IListSessionsRequest,
        output: IListSessionsOutputBoundary,
    ): Promise<void>;
}

export interface IListSessionsOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IListSessionsResponse): void;
}
