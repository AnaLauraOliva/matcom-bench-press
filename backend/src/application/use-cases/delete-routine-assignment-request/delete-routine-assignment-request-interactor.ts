import type { RoutineAssignmentRequestPolicy } from "../../../domain/policies/routine-assignment-request-policy.js";
import {
    RoutineAssignmentRequestAccessDeniedError,
    RoutineAssignmentRequestNotFoundError,
} from "../../errors/routine-assignment-request-errors.js";
import type { IRoutineAssignmentRequestGateway } from "../../gateways/routine-assignment-request-gateway.js";
import type {
    IDeleteRoutineAssignmentRequestInputBoundary,
    IDeleteRoutineAssignmentRequestOutputBoundary,
    IDeleteRoutineAssignmentRequestRequest,
} from "./delete-routine-assignment-request-boundaries.js";

// Rechazar una solicitud de asignación consiste en eliminarla de la base de datos.
export class DeleteRoutineAssignmentRequestInteractor
    implements IDeleteRoutineAssignmentRequestInputBoundary
{
    constructor(
        private readonly requests: IRoutineAssignmentRequestGateway,
        private readonly policy: RoutineAssignmentRequestPolicy,
    ) {}

    async execute(
        request: IDeleteRoutineAssignmentRequestRequest,
        output: IDeleteRoutineAssignmentRequestOutputBoundary,
    ): Promise<void> {
        if (!this.policy.canDelete(request.actor.role)) {
            output.presentFailure(
                new RoutineAssignmentRequestAccessDeniedError(
                    "Solo un administrador, un entrenador que atienda todos los programas compartidos o el propio cliente puede cancelar una solicitud de asignación.",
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
                new RoutineAssignmentRequestNotFoundError(
                    request.requestId,
                ),
            );
            return;
        }

        output.presentSuccess();
    }
}
