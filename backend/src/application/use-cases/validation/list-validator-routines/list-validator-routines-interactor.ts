import type { ValidatorRoutinesPolicy } from "../../../../domain/policies/validation/validator-routines-policy.js";
import { buildValidationSummary } from "../../../../domain/services/validation/validation-summary-builder.js";
import { ValidationAccessDeniedError } from "../../../errors/shared/application-errors.js";
import { ValidatorNotFoundError } from "../../../errors/validation/validator-routines-errors.js";
import type { IValidatorRoutinesGateway } from "../../../gateways/validation/validator-routines-gateway.js";
import {
    toValidatedRoutineResponse,
    toValidatorResponse,
} from "../../../models/validation/validator-routines-response.js";
import type {
    IListValidatorRoutinesInputBoundary,
    IListValidatorRoutinesOutputBoundary,
    IListValidatorRoutinesRequest,
} from "./list-validator-routines-boundaries.js";

export class ListValidatorRoutinesInteractor
    implements IListValidatorRoutinesInputBoundary
{
    constructor(
        private readonly validatorRoutines: IValidatorRoutinesGateway,
        private readonly policy: ValidatorRoutinesPolicy,
    ) {}

    async execute(
        { actor, validatorId, filters }: IListValidatorRoutinesRequest,
        output: IListValidatorRoutinesOutputBoundary,
    ): Promise<void> {
        // 1.ADMIN: cualquier revisor. HEAD_TRAINER: solo él mismo
        if (!this.policy.canView(actor, validatorId)) {
            output.presentFailure(
                new ValidationAccessDeniedError(
                    "No tienes permiso de consultar las rutinas validadas por este revisor.",
                ),
            );
            return;
        }

        // 2.El revisor debe existir (ser jefe de sala)
        const validator = await this.validatorRoutines.findValidator(validatorId);
        if (!validator) {
            output.presentFailure(new ValidatorNotFoundError());
            return;
        }

        // 3.Tabla (paginada) y datos para gráficos (sobre todo el conjunto filtrado)
        const range = {
            state: filters.state,
            dateFrom: filters.dateFrom,
            dateTo: filters.dateTo,
        };
        const [page, counts] = await Promise.all([
            this.validatorRoutines.findPage(validatorId, filters),
            this.validatorRoutines.countByDayAndState(validatorId, range),
        ]);

        output.presentSuccess({
            validator: toValidatorResponse(validator),
            validations: page.entries.map(toValidatedRoutineResponse),
            total: page.total,
            page: filters.page,
            limit: filters.limit,
            totalPages: Math.ceil(page.total / filters.limit),
            summary: buildValidationSummary(counts),
        });
    }
}
