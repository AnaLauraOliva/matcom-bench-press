import { todayUtcDate } from "../../../domain/entities/adjustment-request.js";
import type { AdjustmentRequestPolicy } from "../../../domain/policies/adjustment-request-policy.js";
import {
    AdjustmentRequestAccessDeniedError,
    AdjustmentRequestAlreadyExistsError,
    RoutineAssignmentNotActiveError,
    TrainerInactiveError,
    TrainerNotEligibleForRoutineError,
} from "../../errors/adjustment-request-errors.js";
import { TrainerNotFoundError } from "../../errors/program-errors.js";
import {
    AssignmentClientNotFoundError,
    ClientNotActiveError,
} from "../../errors/routine-assignment-errors.js";
import type { IAdjustmentRequestGateway } from "../../gateways/adjustment-request-gateway.js";
import type { IAssignableClientGateway } from "../../gateways/assignable-client-gateway.js";
import type { IRoutineAssignmentGateway } from "../../gateways/routine-assignment-gateway.js";
import { toAdjustmentRequestResponse } from "../../models/adjustment-request-response.js";
import type { RoutineAccessChecker } from "../../services/routine-access-checker.js";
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
            output.presentFailure(new AssignmentClientNotFoundError(actor.idUser));
            return;
        }
        if (!client.isActive) {
            output.presentFailure(new ClientNotActiveError(actor.idUser));
            return;
        }

        const access = await this.routineAccessChecker.check(actor, routineId);
        if (!access.granted) {
            output.presentFailure(access.failure);
            return;
        }

        const assignment = await this.assignments.findOne(routineId, actor.idUser);
        if (!assignment || assignment.state !== "Activo") {
            output.presentFailure(new RoutineAssignmentNotActiveError(routineId));
            return;
        }

        const trainer = await this.requests.findTrainerEligibilityForRoutine(
            trainerId,
            routineId,
        );
        if (!trainer) {
            output.presentFailure(new TrainerNotFoundError(trainerId));
            return;
        }
        if (!trainer.active) {
            output.presentFailure(new TrainerInactiveError(trainerId));
            return;
        }
        if (!this.policy.isTrainerEligibleForRoutine(trainer)) {
            output.presentFailure(
                new TrainerNotEligibleForRoutineError(trainerId, routineId),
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
                new AdjustmentRequestAlreadyExistsError(routineId),
            );
            return;
        }

        output.presentSuccess({
            request: toAdjustmentRequestResponse(result.request),
        });
    }
}
