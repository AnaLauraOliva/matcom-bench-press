import type { RoutineAssignmentRequestPolicy } from "../../../../domain/policies/assignments/routine-assignment-request-policy.js";
import {
    AssignmentClientNotFoundError,
} from "../../../errors/assignments/routine-assignment-errors.js";
import {
    RoutineAssignmentRequestAccessDeniedError,
} from "../../../errors/assignments/routine-assignment-request-errors.js";
import type { IRoutineAssignmentRequestGateway } from "../../../gateways/assignments/routine-assignment-request-gateway.js";
import { toRequestableRoutineResponse } from "../../../models/assignments/requestable-routine-response.js";
import type {
    IListRequestableRoutinesInputBoundary,
    IListRequestableRoutinesOutputBoundary,
    IListRequestableRoutinesRequest,
} from "./list-requestable-routines-boundaries.js";

// Rutinas que comparten al menos un programa activo con una inscripción activa
// del cliente. Son las que el cliente puede elegir al solicitar su asignación.
export class ListRequestableRoutinesInteractor
    implements IListRequestableRoutinesInputBoundary
{
    constructor(
        private readonly requests: IRoutineAssignmentRequestGateway,
        private readonly policy: RoutineAssignmentRequestPolicy,
    ) {}

    async execute(
        { actor, clientId }: IListRequestableRoutinesRequest,
        output: IListRequestableRoutinesOutputBoundary,
    ): Promise<void> {
        // Solo un CLIENT puede solicitar la asignación y únicamente para sí mismo.
        if (!this.policy.canCreate(actor.role)) {
            output.presentFailure(
                new RoutineAssignmentRequestAccessDeniedError(),
            );
            return;
        }
        if (!this.policy.canCreateFor(actor, clientId)) {
            output.presentFailure(
                new RoutineAssignmentRequestAccessDeniedError(),
            );
            return;
        }

        // Un cliente inexistente o inactivo no tiene rutinas solicitables.
        if (!(await this.requests.isActiveClient(clientId))) {
            output.presentFailure(new AssignmentClientNotFoundError());
            return;
        }

        const routines =
            await this.requests.findRoutinesSharingActiveProgram(clientId);
        output.presentSuccess({
            clientId,
            routines: routines.map(toRequestableRoutineResponse),
        });
    }
}
