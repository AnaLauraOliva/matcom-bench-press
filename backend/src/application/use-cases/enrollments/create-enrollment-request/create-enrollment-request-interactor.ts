import type { EnrollmentRequestPolicy } from "../../../../domain/policies/enrollments/enrollment-request-policy.js";
import {
    EnrollmentRequestAccessDeniedError,
    EnrollmentRequestAlreadyExistsError,
} from "../../../errors/enrollments/enrollment-request-errors.js";
import {
    ClientNotFoundError,
    InactiveProgramError,
} from "../../../errors/programs/program-errors.js";
import { ProgramNotFoundError } from "../../../errors/shared/application-errors.js";
import type { IEnrollmentRequestGateway } from "../../../gateways/enrollments/enrollment-request-gateway.js";
import { toEnrollmentRequestResponse } from "../../../models/enrollments/enrollment-request-response.js";
import type {
    ICreateEnrollmentRequestInputBoundary,
    ICreateEnrollmentRequestOutputBoundary,
    ICreateEnrollmentRequestRequest,
} from "./create-enrollment-request-boundaries.js";

// Registra la solicitud de un cliente para inscribirse en un programa.
export class CreateEnrollmentRequestInteractor
    implements ICreateEnrollmentRequestInputBoundary
{
    constructor(
        private readonly requests: IEnrollmentRequestGateway,
        private readonly policy: EnrollmentRequestPolicy,
    ) {}

    async execute(
        request: ICreateEnrollmentRequestRequest,
        output: ICreateEnrollmentRequestOutputBoundary,
    ): Promise<void> {
        const { actor, clientId, programId } = request;

        if (!this.policy.canCreate(actor.role)) {
            output.presentFailure(
                new EnrollmentRequestAccessDeniedError(
                    "Solo los clientes pueden solicitar inscribirse en un programa.",
                ),
            );
            return;
        }
        if (!this.policy.canCreateFor(actor, clientId)) {
            output.presentFailure(
                new EnrollmentRequestAccessDeniedError(
                    "Un cliente solo puede solicitar su propia inscripción.",
                ),
            );
            return;
        }

        if (!(await this.requests.isActiveClient(clientId))) {
            output.presentFailure(new ClientNotFoundError());
            return;
        }

        const program = await this.requests.findProgram(programId);
        if (program === null) {
            output.presentFailure(new ProgramNotFoundError());
            return;
        }
        if (!program.active) {
            output.presentFailure(new InactiveProgramError());
            return;
        }

        if (await this.requests.exists(clientId, programId)) {
            output.presentFailure(
                new EnrollmentRequestAlreadyExistsError(),
            );
            return;
        }

        const created = await this.requests.create(
            clientId,
            programId,
            new Date(),
            "ASIGNAR",
        );
        if (created === null) {
            output.presentFailure(
                new EnrollmentRequestAlreadyExistsError(),
            );
            return;
        }

        output.presentSuccess({
            request: toEnrollmentRequestResponse(created),
        });
    }
}
