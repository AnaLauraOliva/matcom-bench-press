import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { EnrollmentState } from "../../../../domain/entities/enrollments/enrollment-state.js";
import type { IClientProgramEnrollmentResponse } from "../../../models/clients/client-response.js";
import type { IEnrollmentRequestResponse } from "../../../models/enrollments/enrollment-request-response.js";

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
