import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { EnrollmentState } from "../../../domain/entities/enrollment-state.js";
import type { IClientProgramEnrollmentResponse } from "../../models/client-response.js";
import type { IEnrollmentRequestResponse } from "../../models/enrollment-request-response.js";

export interface IChangeEnrollmentStateRequest {
    readonly actor: IUserActor;
    readonly clientId: number;
    readonly programId: number;
    readonly state: EnrollmentState;
}
// ADMIN obtiene la inscripción actualizada; CLIENT obtiene la solicitud pendiente creada.
export interface IChangeEnrollmentStateResponse {
    readonly enrollment?: IClientProgramEnrollmentResponse | undefined;
    readonly request?: IEnrollmentRequestResponse | undefined;
}
export interface IChangeEnrollmentStateInputBoundary {
    execute(request: IChangeEnrollmentStateRequest, output: IChangeEnrollmentStateOutputBoundary): Promise<void>;
}
export interface IChangeEnrollmentStateOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IChangeEnrollmentStateResponse): void;
}
