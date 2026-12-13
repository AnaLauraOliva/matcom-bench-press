import { ValidationAccessPolicy } from "../../../domain/policies/validation-access-policy.js";
import {
    RoutineAlreadyAcceptedError,
    RoutineAlreadyRejectedError,
    RoutineAlreadyValidatedError,
    RoutineNotFoundError,
    RoutineStructureNotFoundError,
    ValidationAccessDeniedError,
} from "../../errors/application-errors.js";
import { IRoutineGateway } from "../../gateways/routine-gateway.js";
import type { IRoutineStructureGateway } from "../../gateways/routine-structure-gateway.js";
import { toAcceptedRoutineResponse } from "../../models/accepted-routine-response.js";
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

        // Una rutina no puede aprobarse si su estructura no existe en MongoDB:
        // se aprobaría una rutina que el cliente no podría consultar correctamente.
        const structure =
            await this.routineStructures.findStructureByRoutineId(routineId);
        if (structure === null) {
            output.presentFailure(
                new RoutineStructureNotFoundError(routineId),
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
            output.presentFailure(new RoutineNotFoundError(routineId));
            return;
        }
        // Se validó en lo que se mandaba la petición
        if (result.outcome === "already_validated" || result.routine === null) {
            output.presentFailure(new RoutineAlreadyValidatedError(routineId));
            return;
        }

        output.presentSuccess({
            routine: toAcceptedRoutineResponse(result.routine),
        });
    }
}
