import { ValidationAccessPolicy } from "../../../domain/policies/validation-access-policy.js";
import {
    RoutineAlreadyAcceptedError,
    RoutineAlreadyRejectedError,
    RoutineAlreadyValidatedError,
    RoutineNotFoundError,
    ValidationAccessDeniedError,
} from "../../errors/application-errors.js";
import { IRoutineGateway } from "../../gateways/routine-gateway.js";
import { toRejectedRoutineResponse } from "../../models/rejected-routine-response.js";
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
            output.presentFailure(new RoutineNotFoundError(routineId));
            return;
        }

        switch (target.routine.validation.status) {
            case "Aprobada":
                output.presentFailure(new RoutineAlreadyAcceptedError(routineId));
                return;
            case "Rechazada":
                output.presentFailure(new RoutineAlreadyRejectedError(routineId));
                return;
        }

        if (!target.facts.hasValidationPermissionInAllPrograms) {
            output.presentFailure(
                new ValidationAccessDeniedError(
                    `No tienes permiso para validar la rutina ${routineId}.`,
                ),
            );
            return;
        }

        const result = await this.routines.registerRoutineValidation(
            routineId,
            actor.idUser,
            false,
            observations,
        );
        if (result.outcome === "not_found") {
            output.presentFailure(new RoutineNotFoundError(routineId));
            return;
        }
        if (result.outcome === "already_validated" || result.routine === null) {
            output.presentFailure(new RoutineAlreadyValidatedError(routineId));
            return;
        }

        output.presentSuccess({
            routine: toRejectedRoutineResponse(result.routine),
        });
    }
}
