import type { EnrollmentRequestPolicy } from "../../../../domain/policies/enrollments/enrollment-request-policy.js";
import {
    EnrollmentRequestAccessDeniedError,
    EnrollmentRequestNotFoundError,
} from "../../../errors/enrollments/enrollment-request-errors.js";
import type { IEnrollmentRequestGateway } from "../../../gateways/enrollments/enrollment-request-gateway.js";
import type {
    IDeleteEnrollmentRequestInputBoundary,
    IDeleteEnrollmentRequestOutputBoundary,
    IDeleteEnrollmentRequestRequest,
} from "./delete-enrollment-request-boundaries.js";

// Rechazar una solicitud de inscripción consiste en eliminarla de la base de datos.
export class DeleteEnrollmentRequestInteractor
    implements IDeleteEnrollmentRequestInputBoundary
{
    constructor(
        private readonly requests: IEnrollmentRequestGateway,
        private readonly policy: EnrollmentRequestPolicy,
    ) {}

    async execute(
        request: IDeleteEnrollmentRequestRequest,
        output: IDeleteEnrollmentRequestOutputBoundary,
    ): Promise<void> {
        if (!this.policy.canDelete(request.actor.role)) {
            output.presentFailure(
                new EnrollmentRequestAccessDeniedError(
                    "Solo un administrador, un entrenador que atienda el programa o el propio cliente puede cancelar una solicitud de inscripción.",
                ),
            );
            return;
        }

        const deleted = await this.requests.deleteById(
            request.requestId,
            request.actor,
        );
        if (!deleted) {
            output.presentFailure(
                new EnrollmentRequestNotFoundError(),
            );
            return;
        }

        output.presentSuccess();
    }
}
