import type { RoutineAssignmentRequestPolicy } from "../../../domain/policies/routine-assignment-request-policy.js";
import {
    RoutineAssignmentRequestAccessDeniedError,
    RoutineAssignmentRequestAlreadyExistsError,
    RoutineNotSharedWithClientError,
} from "../../errors/routine-assignment-request-errors.js";
import {
    AssignmentClientNotFoundError,
    RoutineAlreadyAssignedError,
    RoutineNotApprovedError,
} from "../../errors/routine-assignment-errors.js";
import { RoutineNotFoundError } from "../../errors/application-errors.js";
import type { IRoutineAssignmentRequestGateway } from "../../gateways/routine-assignment-request-gateway.js";
import { toRoutineAssignmentRequestResponse } from "../../models/routine-assignment-request-response.js";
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
            output.presentFailure(new AssignmentClientNotFoundError(clientId));
            return;
        }

        const routine = await this.requests.findRoutine(routineId);
        if (routine === null) {
            output.presentFailure(new RoutineNotFoundError(routineId));
            return;
        }
        if (!routine.approved) {
            output.presentFailure(new RoutineNotApprovedError(routineId));
            return;
        }

        if (await this.requests.isRoutineAssigned(clientId, routineId)) {
            output.presentFailure(
                new RoutineAlreadyAssignedError(routineId, clientId),
            );
            return;
        }

        const sharedPrograms = await this.requests.findSharedPrograms(
            clientId,
            routineId,
        );
        if (sharedPrograms.length === 0) {
            output.presentFailure(
                new RoutineNotSharedWithClientError(routineId, clientId),
            );
            return;
        }

        if (await this.requests.exists(clientId, routineId)) {
            output.presentFailure(
                new RoutineAssignmentRequestAlreadyExistsError(
                    clientId,
                    routineId,
                ),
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
                new RoutineAssignmentRequestAlreadyExistsError(
                    clientId,
                    routineId,
                ),
            );
            return;
        }

        output.presentSuccess({
            request: toRoutineAssignmentRequestResponse(created),
        });
    }
}
