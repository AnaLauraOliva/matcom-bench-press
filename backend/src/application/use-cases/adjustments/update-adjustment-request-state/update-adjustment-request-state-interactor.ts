import {
    OPEN_ADJUSTMENT_REQUEST_STATES,
    todayUtcDate,
} from "../../../../domain/entities/adjustments/adjustment-request.js";
import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { AdjustmentRequestPolicy } from "../../../../domain/policies/adjustments/adjustment-request-policy.js";
import type { RoutineAssignmentPolicy } from "../../../../domain/policies/assignments/routine-assignment-policy.js";
import {
    AdjustmentRequestAccessDeniedError,
    AdjustmentRequestInvalidTransitionError,
    AdjustmentRequestNotFoundError,
    InvalidAdjustmentDataError,
    SameRoutineAdjustmentError,
} from "../../../errors/adjustments/adjustment-request-errors.js";
import {
    ClientNotActiveError,
    RoutineNotApprovedError,
} from "../../../errors/assignments/routine-assignment-errors.js";
import type {
    IAdjustmentRequestGateway,
    UpdateAdjustmentRequestResult,
} from "../../../gateways/adjustments/adjustment-request-gateway.js";
import { toAdjustmentRequestResponse } from "../../../models/adjustments/adjustment-request-response.js";
import type { RoutineAccessChecker } from "../../../services/routines/routine-access-checker.js";
import type {
    IUpdateAdjustmentRequestStateInput,
    IUpdateAdjustmentRequestStateInputBoundary,
    IUpdateAdjustmentRequestStateOutputBoundary,
} from "./update-adjustment-request-state-boundaries.js";

/**
 * Cambia el estado de una solicitud de ajuste:
 * - CLIENT cancela su solicitud abierta (`Cancelada`).
 * - TRAINER o HEAD_TRAINER asignado, o ADMIN, la pasan a `En revisión`, `Aplicado` o `Rechazado`.
 * - Al pasar a `Aplicado`, registra `Es_Modificacion` y reasigna la nueva rutina aprobada al cliente.
 */
export class UpdateAdjustmentRequestStateInteractor
    implements IUpdateAdjustmentRequestStateInputBoundary
{
    constructor(
        private readonly requests: IAdjustmentRequestGateway,
        private readonly routineAccessChecker: RoutineAccessChecker,
        private readonly policy: AdjustmentRequestPolicy,
        private readonly assignmentPolicy: RoutineAssignmentPolicy,
    ) {}

    async execute(
        {
            actor,
            requestId,
            state,
            newRoutineId,
            result,
        }: IUpdateAdjustmentRequestStateInput,
        output: IUpdateAdjustmentRequestStateOutputBoundary,
    ): Promise<void> {
        const found = await this.requests.findByIdWithAccess(actor, requestId);
        if (!found) {
            output.presentFailure(new AdjustmentRequestNotFoundError());
            return;
        }

        const allowed = this.policy.canModifyState(actor, state, {
            clientId: found.request.clientId,
            trainerId: found.request.trainerId,
        });
        if (!allowed) {
            output.presentFailure(new AdjustmentRequestAccessDeniedError());
            return;
        }

        if (!this.policy.isValidTransition(found.request.state, state)) {
            output.presentFailure(
                new AdjustmentRequestInvalidTransitionError(
                    found.request.state,
                    state,
                ),
            );
            return;
        }

        if (state === "Aplicado") {
            if (newRoutineId === undefined) {
                output.presentFailure(
                    new InvalidAdjustmentDataError(
                        "Debes indicar newRoutineId al aplicar el ajuste.",
                    ),
                );
                return;
            }
            if (newRoutineId === found.request.routineId) {
                output.presentFailure(
                    new SameRoutineAdjustmentError(),
                );
                return;
            }

            const routineAccess = await this.routineAccessChecker.checkUsable(
                actor,
                newRoutineId,
                "aplicar un ajuste con ella",
            );
            if (!routineAccess.granted) {
                output.presentFailure(routineAccess.failure);
                return;
            }
            if (
                !this.assignmentPolicy.isAssignable(
                    routineAccess.routine.validation.status,
                )
            ) {
                output.presentFailure(new RoutineNotApprovedError());
                return;
            }
            if (!found.clientIsActive) {
                output.presentFailure(
                    new ClientNotActiveError(),
                );
                return;
            }

            const applied = await this.requests.applyAdjustment({
                requestId,
                expectedStates: OPEN_ADJUSTMENT_REQUEST_STATES,
                clientId: found.request.clientId,
                oldRoutineId: found.request.routineId,
                newRoutineId,
                result: this.policy.formatAppliedResult(
                    found.request.routineId,
                    newRoutineId,
                ),
                resolvedAt: todayUtcDate(),
            });
            await this.presentUpdateResult(
                actor,
                requestId,
                found.request.state,
                state,
                applied,
                output,
            );
            return;
        }

        if (state === "En revisión") {
            const updated = await this.requests.updateState({
                requestId,
                expectedStates: ["Pendiente"],
                state,
            });
            await this.presentUpdateResult(
                actor,
                requestId,
                found.request.state,
                state,
                updated,
                output,
            );
            return;
        }

        if (state === "Rechazado") {
            const normalizedResult =
                typeof result === "string" && result.trim().length > 0
                    ? result.trim()
                    : null;
            const updated = await this.requests.updateState({
                requestId,
                expectedStates: OPEN_ADJUSTMENT_REQUEST_STATES,
                state,
                result: normalizedResult,
                resolvedAt: todayUtcDate(),
            });
            await this.presentUpdateResult(
                actor,
                requestId,
                found.request.state,
                state,
                updated,
                output,
            );
            return;
        }

        const cancelled = await this.requests.updateState({
            requestId,
            expectedStates: OPEN_ADJUSTMENT_REQUEST_STATES,
            state: "Cancelada",
            resolvedAt: null,
        });
        await this.presentUpdateResult(
            actor,
            requestId,
            found.request.state,
            state,
            cancelled,
            output,
        );
    }

    private async presentUpdateResult(
        actor: IUserActor,
        requestId: number,
        previousState: string,
        targetState: string,
        outcome: UpdateAdjustmentRequestResult,
        output: IUpdateAdjustmentRequestStateOutputBoundary,
    ): Promise<void> {
        if (outcome.outcome === "not-found") {
            output.presentFailure(new AdjustmentRequestNotFoundError());
            return;
        }
        if (outcome.outcome === "invalid-state") {
            const latest = await this.requests.findByIdWithAccess(
                actor,
                requestId,
            );
            output.presentFailure(
                new AdjustmentRequestInvalidTransitionError(
                    latest?.request.state ?? previousState,
                    targetState,
                ),
            );
            return;
        }
        output.presentSuccess({
            request: toAdjustmentRequestResponse(outcome.request),
        });
    }
}
