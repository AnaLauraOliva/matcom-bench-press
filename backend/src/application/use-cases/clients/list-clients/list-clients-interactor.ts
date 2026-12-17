import { ClientAccessPolicy } from "../../../../domain/policies/clients/client-access-policy.js";
import { ClientAccessDeniedError } from "../../../errors/users/member-errors.js";
import type { IClientGateway } from "../../../gateways/clients/client-gateway.js";
import { toClientSummaryResponse } from "../../../models/clients/client-response.js";
import { ProgramAccessChecker } from "../../../services/programs/program-access-checker.js";
import type {
    IListClientsInputBoundary,
    IListClientsOutputBoundary,
    IListClientsRequest,
} from "./list-clients-boundaries.js";

/**
 * Lista clientes con filtros (sede, programa, estado de inscripción, edad...). ADMIN ve todos;
 * TRAINER/HEAD_TRAINER solo los inscritos en programas a los que tienen acceso.
 */
export class ListClientsInteractor implements IListClientsInputBoundary {
    constructor(
        private readonly clients: IClientGateway,
        private readonly policy: ClientAccessPolicy,
        private readonly programAccess: ProgramAccessChecker,
    ) {}
    async execute(request: IListClientsRequest, output: IListClientsOutputBoundary): Promise<void> {
        const { actor, filters } = request;
        if (!this.policy.canList(actor.role)) {
            output.presentFailure(new ClientAccessDeniedError());
            return;
        }
        if (filters.programId !== undefined) {
            const access = await this.programAccess.check(actor, filters.programId);
            if (!access.granted) {
                output.presentFailure(access.failure);
                return;
            }
        }
        const page = await this.clients.findManyByScope(this.policy.scopeFor(actor), filters);
        const canSeeContact = this.policy.canSeeContact(actor.role);
        output.presentSuccess({
            items: page.items.map((c) => toClientSummaryResponse(c, canSeeContact)),
            page: filters.page,
            limit: filters.limit,
            total: page.total,
            totalPages: Math.ceil(page.total / filters.limit),
        });
    }
}
