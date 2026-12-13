import type { EnrollmentRequestPolicy } from "../../../domain/policies/enrollment-request-policy.js";
import {
    EnrollmentRequestAccessDeniedError,
    EnrollmentRequestAlreadyExistsError,
} from "../../errors/enrollment-request-errors.js";
import {
    ClientNotFoundError,
    InactiveProgramError,
} from "../../errors/program-errors.js";
import { ProgramNotFoundError } from "../../errors/application-errors.js";
import type { IEnrollmentRequestGateway } from "../../gateways/enrollment-request-gateway.js";
import { toEnrollmentRequestResponse } from "../../models/enrollment-request-response.js";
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
            output.presentFailure(new ClientNotFoundError(clientId));
            return;
        }

        const program = await this.requests.findProgram(programId);
        if (program === null) {
            output.presentFailure(new ProgramNotFoundError(programId));
            return;
        }
        if (!program.active) {
            output.presentFailure(new InactiveProgramError(programId));
            return;
        }

        if (await this.requests.exists(clientId, programId)) {
            output.presentFailure(
                new EnrollmentRequestAlreadyExistsError(clientId, programId),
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
                new EnrollmentRequestAlreadyExistsError(clientId, programId),
            );
            return;
        }

        output.presentSuccess({
            request: toEnrollmentRequestResponse(created),
        });
    }
}
