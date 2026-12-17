import { todayUtcDate } from "../../../../domain/entities/adjustments/adjustment-request.js";
import type { AdjustmentRequestPolicy } from "../../../../domain/policies/adjustments/adjustment-request-policy.js";
import {
    AdjustmentRequestAccessDeniedError,
    AdjustmentRequestAlreadyExistsError,
    RoutineAssignmentNotActiveError,
    TrainerInactiveError,
    TrainerNotEligibleForRoutineError,
} from "../../../errors/adjustments/adjustment-request-errors.js";
import { TrainerNotFoundError } from "../../../errors/programs/program-errors.js";
import {
    AssignmentClientNotFoundError,
    ClientNotActiveError,
} from "../../../errors/assignments/routine-assignment-errors.js";
import type { IAdjustmentRequestGateway } from "../../../gateways/adjustments/adjustment-request-gateway.js";
import type { IAssignableClientGateway } from "../../../gateways/assignments/assignable-client-gateway.js";
import type { IRoutineAssignmentGateway } from "../../../gateways/assignments/routine-assignment-gateway.js";
import { toAdjustmentRequestResponse } from "../../../models/adjustments/adjustment-request-response.js";
import type { RoutineAccessChecker } from "../../../services/routines/routine-access-checker.js";
import type {
    ICreateAdjustmentRequestInput,
    ICreateAdjustmentRequestInputBoundary,
    ICreateAdjustmentRequestOutputBoundary,
} from "./create-adjustment-request-boundaries.js";

/** Registra la solicitud de un cliente para ajustar una rutina asignada en estado Activo. */
export class CreateAdjustmentRequestInteractor
    implements ICreateAdjustmentRequestInputBoundary
{
    constructor(
        private readonly requests: IAdjustmentRequestGateway,
        private readonly clients: IAssignableClientGateway,
        private readonly assignments: IRoutineAssignmentGateway,
        private readonly routineAccessChecker: RoutineAccessChecker,
        private readonly policy: AdjustmentRequestPolicy,
    ) {}

    async execute(
        { actor, routineId, trainerId, reason }: ICreateAdjustmentRequestInput,
        output: ICreateAdjustmentRequestOutputBoundary,
    ): Promise<void> {
        if (!this.policy.canCreate(actor.role)) {
            output.presentFailure(
                new AdjustmentRequestAccessDeniedError(
                    "Solo los clientes pueden solicitar ajustes de rutina.",
                ),
            );
            return;
        }

        const client = await this.clients.findById(actor.idUser);
        if (!client) {
            output.presentFailure(new AssignmentClientNotFoundError());
            return;
        }
        if (!client.isActive) {
            output.presentFailure(new ClientNotActiveError());
            return;
        }

        const access = await this.routineAccessChecker.checkUsable(
            actor,
            routineId,
            "solicitar un ajuste",
        );
        if (!access.granted) {
            output.presentFailure(access.failure);
            return;
        }

        const assignment = await this.assignments.findOne(routineId, actor.idUser);
        if (!assignment || assignment.state !== "Activo") {
            output.presentFailure(new RoutineAssignmentNotActiveError());
            return;
        }

        const trainer = await this.requests.findTrainerEligibilityForRoutine(
            trainerId,
            routineId,
        );
        if (!trainer) {
            output.presentFailure(new TrainerNotFoundError());
            return;
        }
        if (!trainer.active) {
            output.presentFailure(new TrainerInactiveError());
            return;
        }
        if (!this.policy.isTrainerEligibleForRoutine(trainer)) {
            output.presentFailure(
                new TrainerNotEligibleForRoutineError(),
            );
            return;
        }

        const normalizedReason =
            typeof reason === "string" && reason.trim().length > 0
                ? reason.trim()
                : null;

        const result = await this.requests.create({
            clientId: actor.idUser,
            trainerId,
            routineId,
            reason: normalizedReason,
            date: todayUtcDate(),
        });

        if (result.outcome === "already-open") {
            output.presentFailure(
                new AdjustmentRequestAlreadyExistsError(),
            );
            return;
        }

        output.presentSuccess({
            request: toAdjustmentRequestResponse(result.request),
        });
    }
}
