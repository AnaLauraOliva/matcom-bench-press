import { ClientAccessPolicy } from "../../../../domain/policies/clients/client-access-policy.js";
import { ClientAccessDeniedError } from "../../../errors/users/member-errors.js";
import { ClientNotFoundError } from "../../../errors/programs/program-errors.js";
import type { IClientGateway } from "../../../gateways/clients/client-gateway.js";
import { toClientProgramEnrollmentResponse } from "../../../models/clients/client-response.js";
import type {
    IListClientProgramsInputBoundary,
    IListClientProgramsOutputBoundary,
    IListClientProgramsRequest,
} from "./list-client-programs-boundaries.js";


    // Programas a los que está inscrito un cliente y el estado de cada inscripción.
    // Lo ven el ADMIN, el propio cliente y los entrenadores (solo los programas a los que tienen acceso).
 
export class ListClientProgramsInteractor implements IListClientProgramsInputBoundary {
    constructor(
        private readonly clients: IClientGateway,
        private readonly policy: ClientAccessPolicy,
    ) {}
    async execute(request: IListClientProgramsRequest, output: IListClientProgramsOutputBoundary): Promise<void> {
        const { actor, clientId, state, order } = request;
        // Primero el permiso, para no revelar si el cliente existe
        if (!this.policy.canViewEnrollments(actor, clientId)) {
            output.presentFailure(new ClientAccessDeniedError());
            return;
        }
        if (!(await this.clients.exists(clientId))) {
            output.presentFailure(new ClientNotFoundError());
            return;
        }
        const scope = this.policy.enrollmentScopeFor(actor);
        const enrollments = await this.clients.findEnrollments(
            clientId,
            scope,
            state,
            order,
        );
        output.presentSuccess({
            clientId,
            enrollments: enrollments.map(toClientProgramEnrollmentResponse),
        });
    }
}
