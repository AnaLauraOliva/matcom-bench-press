import type { RoutineAssignmentRequestPolicy } from "../../../../domain/policies/assignments/routine-assignment-request-policy.js";
import {
    RoutineAssignmentRequestAccessDeniedError,
    RoutineAssignmentRequestAlreadyExistsError,
    RoutineNotSharedWithClientError,
} from "../../../errors/assignments/routine-assignment-request-errors.js";
import {
    AssignmentClientNotFoundError,
    RoutineAlreadyAssignedError,
    RoutineNotApprovedError,
} from "../../../errors/assignments/routine-assignment-errors.js";
import {
    RoutineInactiveError,
    RoutineNotFoundError,
} from "../../../errors/shared/application-errors.js";
import type { IRoutineAssignmentRequestGateway } from "../../../gateways/assignments/routine-assignment-request-gateway.js";
import { toRoutineAssignmentRequestResponse } from "../../../models/assignments/routine-assignment-request-response.js";
import type {
    ICreateRoutineAssignmentRequestInputBoundary,
    ICreateRoutineAssignmentRequestOutputBoundary,
    ICreateRoutineAssignmentRequestRequest,
} from "./create-routine-assignment-request-boundaries.js";

// Registra la solicitud de un cliente para que se le asigne una rutina.
export class CreateRoutineAssignmentRequestInteractor
    implements ICreateRoutineAssignmentRequestInputBoundary
{
    constructor(
        private readonly requests: IRoutineAssignmentRequestGateway,
        private readonly policy: RoutineAssignmentRequestPolicy,
    ) {}

    async execute(
        request: ICreateRoutineAssignmentRequestRequest,
        output: ICreateRoutineAssignmentRequestOutputBoundary,
    ): Promise<void> {
        const { actor, clientId, routineId } = request;

        if (!this.policy.canCreate(actor.role)) {
            output.presentFailure(
                new RoutineAssignmentRequestAccessDeniedError(
                    "Solo los clientes pueden solicitar la asignación de una rutina.",
                ),
            );
            return;
        }
        if (!this.policy.canCreateFor(actor, clientId)) {
            output.presentFailure(
                new RoutineAssignmentRequestAccessDeniedError(
                    "Un cliente solo puede solicitar la asignación para sí mismo.",
                ),
            );
            return;
        }

        if (!(await this.requests.isActiveClient(clientId))) {
            output.presentFailure(new AssignmentClientNotFoundError());
            return;
        }

        const routine = await this.requests.findRoutine(routineId);
        if (routine === null) {
            output.presentFailure(new RoutineNotFoundError());
            return;
        }
        if (routine.isDeleted) {
            output.presentFailure(
                new RoutineInactiveError("solicitar su asignación"),
            );
            return;
        }
        if (!routine.approved) {
            output.presentFailure(new RoutineNotApprovedError());
            return;
        }

        if (await this.requests.isRoutineAssigned(clientId, routineId)) {
            output.presentFailure(
                new RoutineAlreadyAssignedError(),
            );
            return;
        }

        const sharedPrograms = await this.requests.findSharedPrograms(
            clientId,
            routineId,
        );
        if (sharedPrograms.length === 0) {
            output.presentFailure(
                new RoutineNotSharedWithClientError(),
            );
            return;
        }

        if (await this.requests.exists(clientId, routineId)) {
            output.presentFailure(
                new RoutineAssignmentRequestAlreadyExistsError(),
            );
            return;
        }

        const created = await this.requests.create(
            clientId,
            routineId,
            new Date(),
            "ASIGNAR",
        );
        if (created === null) {
            output.presentFailure(
                new RoutineAssignmentRequestAlreadyExistsError(),
            );
            return;
        }

        output.presentSuccess({
            request: toRoutineAssignmentRequestResponse(created),
        });
    }
}
