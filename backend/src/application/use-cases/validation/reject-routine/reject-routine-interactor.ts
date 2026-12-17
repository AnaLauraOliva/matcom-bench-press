import { ValidationAccessPolicy } from "../../../../domain/policies/validation/validation-access-policy.js";
import {
    RoutineAlreadyAcceptedError,
    RoutineAlreadyRejectedError,
    RoutineAlreadyValidatedError,
    RoutineNotFoundError,
    ValidationAccessDeniedError,
} from "../../../errors/shared/application-errors.js";
import { IRoutineGateway } from "../../../gateways/routines/routine-gateway.js";
import { toRejectedRoutineResponse } from "../../../models/validation/rejected-routine-response.js";
import {
    IRejectRoutineInputBoundary,
    IRejectRoutineOutputBoundary,
    IRejectRoutineRequest,
} from "./reject-routine-boundaries.js";

export class RejectRoutineInteractor implements IRejectRoutineInputBoundary {
    constructor(
        private readonly routines: IRoutineGateway,
        private readonly policy: ValidationAccessPolicy,
    ) {}

    async execute(
        request: IRejectRoutineRequest,
        output: IRejectRoutineOutputBoundary,
    ): Promise<void> {
        const { actor, routineId, observations } = request;

        if (!this.policy.canValidate(actor.role)) {
            output.presentFailure(
                new ValidationAccessDeniedError(
                    "No tienes permiso de rechazar rutinas.",
                ),
            );
            return;
        }

        const target = await this.routines.findByIdWithAccess(actor, routineId);
        if (target === null) {
            output.presentFailure(new RoutineNotFoundError());
            return;
        }
        if (!target.facts.hasValidationPermissionInAllPrograms) {
            output.presentFailure(
                new ValidationAccessDeniedError(
                    "No tienes permiso para validar la rutina.",
                ),
            );
            return;
        }
        switch (target.routine.validation.status) {
            case "Aprobada":
                output.presentFailure(new RoutineAlreadyAcceptedError());
                return;
            case "Rechazada":
                output.presentFailure(new RoutineAlreadyRejectedError());
                return;
        }

        const result = await this.routines.registerRoutineValidation(
            routineId,
            actor.idUser,
            false,
            observations,
        );
        if (result.outcome === "not_found") {
            output.presentFailure(new RoutineNotFoundError());
            return;
        }
        if (result.outcome === "already_validated" || result.routine === null) {
            output.presentFailure(new RoutineAlreadyValidatedError());
            return;
        }

        output.presentSuccess({
            routine: toRejectedRoutineResponse(result.routine),
        });
    }
}
