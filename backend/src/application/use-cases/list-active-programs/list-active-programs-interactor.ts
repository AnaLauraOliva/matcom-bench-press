import type { EnrollmentRequestPolicy } from "../../../domain/policies/enrollment-request-policy.js";
import { EnrollmentRequestAccessDeniedError } from "../../errors/enrollment-request-errors.js";
import { ClientNotFoundError } from "../../errors/program-errors.js";
import type { IEnrollmentRequestGateway } from "../../gateways/enrollment-request-gateway.js";
import { toRequestOptionResponse } from "../../models/request-option-response.js";
import type {
    IListActiveProgramsInputBoundary,
    IListActiveProgramsOutputBoundary,
    IListActiveProgramsRequest,
} from "./list-active-programs-boundaries.js";

// Programas activos que el cliente puede elegir al solicitar una inscripción.
export class ListActiveProgramsInteractor
    implements IListActiveProgramsInputBoundary
{
    constructor(
        private readonly requests: IEnrollmentRequestGateway,
        private readonly policy: EnrollmentRequestPolicy,
    ) {}

    async execute(
        { actor, clientId }: IListActiveProgramsRequest,
        output: IListActiveProgramsOutputBoundary,
    ): Promise<void> {
        // Las solicitudes de inscripción las crea únicamente un CLIENT y solo
        // para sí mismo.
        if (!this.policy.canCreate(actor.role)) {
            output.presentFailure(new EnrollmentRequestAccessDeniedError());
            return;
        }
        if (!this.policy.canCreateFor(actor, clientId)) {
            output.presentFailure(
                new EnrollmentRequestAccessDeniedError(
                    "Un cliente solo puede consultar los programas activos para su propia inscripción.",
                ),
            );
            return;
        }

        // Un cliente inexistente o inactivo no puede crear solicitudes.
        if (!(await this.requests.isActiveClient(clientId))) {
            output.presentFailure(new ClientNotFoundError());
            return;
        }

        const programs = await this.requests.findActivePrograms();
        output.presentSuccess({
            clientId,
            programs: programs.map(toRequestOptionResponse),
        });
    }
}
