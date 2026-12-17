import { ValidationAccessPolicy } from "../../../../domain/policies/validation/validation-access-policy.js";
import {
    RoutineAlreadyAcceptedError,
    RoutineAlreadyRejectedError,
    RoutineAlreadyValidatedError,
    RoutineNotFoundError,
    RoutineStructureNotFoundError,
    ValidationAccessDeniedError,
} from "../../../errors/shared/application-errors.js";
import { IRoutineGateway } from "../../../gateways/routines/routine-gateway.js";
import type { IRoutineStructureGateway } from "../../../gateways/routines/routine-structure-gateway.js";
import { toAcceptedRoutineResponse } from "../../../models/validation/accepted-routine-response.js";
import {
    IAcceptRoutineInputBoundary,
    IAcceptRoutineOutputBoundary,
    IAcceptRoutineRequest,
} from "./accept-routine-boundaries.js";

export class AcceptRoutineInteractor implements IAcceptRoutineInputBoundary {
    constructor(
        private readonly routines: IRoutineGateway,
        private readonly routineStructures: IRoutineStructureGateway,
        private readonly policy: ValidationAccessPolicy,
    ) {}

    async execute(
        request: IAcceptRoutineRequest,
        output: IAcceptRoutineOutputBoundary,
    ): Promise<void> {
        const { actor, routineId } = request;

        if (!this.policy.canValidate(actor.role)) {
            output.presentFailure(
                new ValidationAccessDeniedError(
                    "No tienes permiso de aceptar rutinas."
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

        // Una rutina no puede aprobarse si su estructura no existe en MongoDB:
        // se aprobaría una rutina que el cliente no podría consultar correctamente.
        const structure =
            await this.routineStructures.findStructureByRoutineId(routineId);
        if (structure === null) {
            output.presentFailure(
                new RoutineStructureNotFoundError(),
            );
            return;
        }

        const result = await this.routines.registerRoutineValidation(
            routineId,
            actor.idUser,
            true,
            "",
        );
        if (result.outcome === "not_found") {
            output.presentFailure(new RoutineNotFoundError());
            return;
        }
        // Se validó en lo que se mandaba la petición
        if (result.outcome === "already_validated" || result.routine === null) {
            output.presentFailure(new RoutineAlreadyValidatedError());
            return;
        }

        output.presentSuccess({
            routine: toAcceptedRoutineResponse(result.routine),
        });
    }
}
