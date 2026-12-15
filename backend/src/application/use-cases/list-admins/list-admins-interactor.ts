import { AdminAccessPolicy } from "../../../domain/policies/admin-access-policy.js";
import { AdminAccessDeniedError } from "../../errors/member-errors.js";
import type { IAdminGateway } from "../../gateways/admin-gateway.js";
import { toAdminSummaryResponse } from "../../models/admin-response.js";
import type {
    IListAdminsInputBoundary,
    IListAdminsOutputBoundary,
    IListAdminsRequest,
} from "./list-admins-boundaries.js";

/**
 * Lista administradores con filtros (nombre, estado) y paginación. Solo ADMIN
 * puede consultar esta lista.
 */
export class ListAdminsInteractor implements IListAdminsInputBoundary {
    constructor(
        private readonly admins: IAdminGateway,
        private readonly policy: AdminAccessPolicy,
    ) {}
    async execute(request: IListAdminsRequest, output: IListAdminsOutputBoundary): Promise<void> {
        const { actor, filters } = request;
        if (!this.policy.canList(actor.role)) {
            output.presentFailure(new AdminAccessDeniedError());
            return;
        }
        const page = await this.admins.findMany(filters);
        output.presentSuccess({
            items: page.items.map(toAdminSummaryResponse),
            page: filters.page,
            limit: filters.limit,
            total: page.total,
            totalPages: Math.ceil(page.total / filters.limit),
        });
    }
}
