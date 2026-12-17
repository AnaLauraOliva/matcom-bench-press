import { ValidationAccessPolicy } from "../../../../domain/policies/validation/validation-access-policy.js";
import { ValidationAccessDeniedError } from "../../../errors/shared/application-errors.js";
import { IRoutineGateway } from "../../../gateways/routines/routine-gateway.js";
import { toPendingRoutineResponse } from "../../../models/validation/pending-routine-response.js";
import {
    IListValidationRoutinesInputBoundary,
    IListValidationRoutinesOutputBoundary,
    IListValidationRoutinesRequest,
} from "./list-validation-routines-boundaries.js";

export class ListValidationRoutinesInteractor
    implements IListValidationRoutinesInputBoundary
{
    constructor(
        private readonly routines: IRoutineGateway,
        private readonly policy: ValidationAccessPolicy,
    ) {}

    async execute(
        request: IListValidationRoutinesRequest,
        output: IListValidationRoutinesOutputBoundary,
    ): Promise<void> {
        if (!this.policy.canValidate(request.actor.role)) {
            output.presentFailure(
                new ValidationAccessDeniedError(
                    "No tienes permiso de consultar las rutinas pendientes de validación.",
                ),
            );
            return;
        }

        const result = await this.routines.findPendingByValidationPermission(
            request.actor.idUser,
            { page: request.page, limit: request.limit },
            request.order,
        );

        output.presentSuccess({
            routines: result.routines.map(toPendingRoutineResponse),
            total: result.total,
            page: request.page,
            limit: request.limit,
            totalPages: Math.ceil(result.total / request.limit),
        });
    }
}
