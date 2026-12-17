import type { RoutineCreationRequestPolicy } from "../../../../domain/policies/routine-creation-requests/routine-creation-request-policy.js";
import { ProgramNotFoundError } from "../../../errors/shared/application-errors.js";
import { InactiveProgramError } from "../../../errors/programs/program-errors.js";
import { RoutineCreationRequestAccessDeniedError } from "../../../errors/routine-creation-requests/routine-creation-request-errors.js";
import type { IRoutineCreationRequestGateway } from "../../../gateways/routine-creation-requests/routine-creation-request-gateway.js";
import { toRoutineCreationRequestResponse } from "../../../models/routine-creation-requests/routine-creation-request-response.js";
import type {
    ICreateRoutineCreationRequestInput,
    ICreateRoutineCreationRequestInputBoundary,
    ICreateRoutineCreationRequestOutputBoundary,
} from "./create-routine-creation-request-boundaries.js";

// Registra la solicitud de un jefe de sala para que se elabore una rutina nueva.
export class CreateRoutineCreationRequestInteractor
    implements ICreateRoutineCreationRequestInputBoundary
{
    constructor(
        private readonly requests: IRoutineCreationRequestGateway,
        private readonly policy: RoutineCreationRequestPolicy,
    ) {}

    async execute(
        { actor, message, programIds }: ICreateRoutineCreationRequestInput,
        output: ICreateRoutineCreationRequestOutputBoundary,
    ): Promise<void> {
        if (!this.policy.canCreate(actor.role)) {
            output.presentFailure(
                new RoutineCreationRequestAccessDeniedError(
                    "Solo un jefe de sala puede solicitar la creación de una rutina.",
                ),
            );
            return;
        }

        const uniquePrograms = [...new Set(programIds)];
        if (uniquePrograms.length === 0) {
            output.presentFailure(
                new RoutineCreationRequestAccessDeniedError(
                    "Debes indicar al menos un programa para la solicitud.",
                ),
            );
            return;
        }

        const programs = await this.requests.findPrograms(uniquePrograms);
        const found = new Set(programs.map((program) => program.id));
        const missing = uniquePrograms.find((id) => !found.has(id));
        if (missing !== undefined) {
            output.presentFailure(new ProgramNotFoundError());
            return;
        }

        const inactive = programs.find((program) => !program.active);
        if (inactive !== undefined) {
            output.presentFailure(new InactiveProgramError());
            return;
        }

        // El jefe de sala debe poder validar rutinas en TODOS los programas
        // para los que pide la rutina.
        const canValidate =
            await this.requests.hasValidationPermissionInAll(
                actor.idUser,
                uniquePrograms,
            );
        if (!canValidate) {
            output.presentFailure(
                new RoutineCreationRequestAccessDeniedError(
                    "Debes tener permiso de validación en todos los programas solicitados.",
                ),
            );
            return;
        }

        const created = await this.requests.create(
            actor.idUser,
            message.trim(),
            uniquePrograms,
            new Date(),
        );

        output.presentSuccess({
            request: toRoutineCreationRequestResponse(created),
        });
    }
}
