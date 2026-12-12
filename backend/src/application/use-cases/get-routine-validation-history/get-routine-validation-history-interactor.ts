import type { IRoutineValidationHistoryEntry } from "../../../domain/entities/routine-validation-history.js";
import type { IRoutineValidation } from "../../../domain/entities/routine-summary.js";
import type { IUserActor } from "../../../domain/entities/user-actor.js";
import {
    RoutineAccessDeniedError,
    RoutineNotFoundError,
} from "../../errors/application-errors.js";
import type { IRoutineGateway } from "../../gateways/routine-gateway.js";
import type {
    IGetRoutineValidationHistoryInputBoundary,
    IGetRoutineValidationHistoryOutputBoundary,
    IGetRoutineValidationHistoryRequest,
} from "./get-routine-validation-history-boundaries.js";

// El historial de validación tiene un alcance más estricto que el detalle de
// la rutina: el entrenador solo ve lo que creó y el jefe de sala lo que creó
// o validó. El cliente no tiene acceso.
export class GetRoutineValidationHistoryInteractor
    implements IGetRoutineValidationHistoryInputBoundary
{
    constructor(private readonly routines: IRoutineGateway) {}

    async execute(
        request: IGetRoutineValidationHistoryRequest,
        output: IGetRoutineValidationHistoryOutputBoundary,
    ): Promise<void> {
        const current = await this.routines.findByIdForEdit(request.routineId);
        if (current === null) {
            output.presentFailure(new RoutineNotFoundError(request.routineId));
            return;
        }

        const history = await this.routines.findValidationHistory(
            request.routineId,
        );
        if (
            !canViewHistory(
                request.actor,
                current.routine.idCreator,
                current.routine.validation,
                history,
            )
        ) {
            output.presentFailure(
                new RoutineAccessDeniedError(request.routineId),
            );
            return;
        }

        output.presentSuccess({
            routineId: request.routineId,
            history,
        });
    }
}

function canViewHistory(
    actor: IUserActor,
    creatorId: number,
    validation: IRoutineValidation,
    history: readonly IRoutineValidationHistoryEntry[],
): boolean {
    switch (actor.role) {
        case "ADMIN":
            return true;
        case "CLIENT":
            return false;
        case "TRAINER":
            return creatorId === actor.idUser;
        case "HEAD_TRAINER":
            return (
                creatorId === actor.idUser ||
                validation.validatorId === actor.idUser ||
                history.some(
                    (entry) =>
                        entry.actorId === actor.idUser &&
                        entry.state !== "Pendiente",
                )
            );
    }
}
