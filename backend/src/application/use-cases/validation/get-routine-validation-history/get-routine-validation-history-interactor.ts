import type { IRoutineValidation } from "../../../../domain/entities/routines/routine-summary.js";
import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import {
    RoutineAccessDeniedError,
    RoutineNotFoundError,
} from "../../../errors/shared/application-errors.js";
import type {
    IRoutineGateway,
    IRoutineValidationHistoryFilters,
} from "../../../gateways/routines/routine-gateway.js";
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
            output.presentFailure(new RoutineNotFoundError());
            return;
        }

        if (
            !(await this.canViewHistory(
                request.actor,
                request.routineId,
                current.routine.idCreator,
                current.routine.validation,
            ))
        ) {
            output.presentFailure(
                new RoutineAccessDeniedError(),
            );
            return;
        }

        const page = await this.routines.findValidationHistory(
            request.routineId,
            request.filters,
        );

        output.presentSuccess({
            routineId: request.routineId,
            history: page.entries,
            total: page.total,
            page: request.filters.page,
            limit: request.filters.limit,
        });
    }

    private async canViewHistory(
        actor: IUserActor,
        routineId: number,
        creatorId: number,
        validation: IRoutineValidation,
    ): Promise<boolean> {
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
                    (await this.routines.hasValidationAction(
                        routineId,
                        actor.idUser,
                    ))
                );
        }
    }
}
