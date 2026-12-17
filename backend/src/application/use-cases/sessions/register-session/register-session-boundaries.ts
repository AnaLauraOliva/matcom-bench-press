import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { ISessionExerciseInput } from "../../../../domain/policies/sessions/session-policy.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { ITrainingSessionResponse } from "../../../models/sessions/training-session-response.js";

/** Solicitud para registrar una sesión de entrenamiento ejecutada por un cliente. */
export interface IRegisterSessionRequest {
    readonly actor: IUserActor;
    readonly routineId: number;
    readonly date?: Date;
    readonly durationMinutes: number;
    readonly observations?: string | null;
    readonly exercises: readonly ISessionExerciseInput[];
}

/** Respuesta exitosa al registrar una sesión de entrenamiento. */
export interface IRegisterSessionResponse {
    readonly session: ITrainingSessionResponse;
}

export interface IRegisterSessionInputBoundary {
    execute(
        request: IRegisterSessionRequest,
        output: IRegisterSessionOutputBoundary,
    ): Promise<void>;
}

export interface IRegisterSessionOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IRegisterSessionResponse): void;
}
