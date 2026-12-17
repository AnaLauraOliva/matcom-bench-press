import { UserAccessPolicy } from "../../../../domain/policies/users/user-access-policy.js";
import { UserListAccessDeniedError } from "../../../errors/users/member-errors.js";
import type { IUserListGateway } from "../../../gateways/users/user-list-gateway.js";
import { toUserSummaryResponse } from "../../../models/users/user-summary-response.js";
import type {
    IListUsersInputBoundary,
    IListUsersOutputBoundary,
    IListUsersRequest,
} from "./list-users-boundaries.js";

/**
 * Lista todos los usuarios con filtros (nombre, estado, rol) y paginación.
 * Solo ADMIN puede consultar esta lista.
 */
export class ListUsersInteractor implements IListUsersInputBoundary {
    constructor(
        private readonly users: IUserListGateway,
        private readonly policy: UserAccessPolicy,
    ) {}
    async execute(request: IListUsersRequest, output: IListUsersOutputBoundary): Promise<void> {
        const { actor, filters } = request;
        if (!this.policy.canList(actor.role)) {
            output.presentFailure(new UserListAccessDeniedError());
            return;
        }
        const page = await this.users.findMany(filters);
        output.presentSuccess({
            items: page.items.map(toUserSummaryResponse),
            page: filters.page,
            limit: filters.limit,
            total: page.total,
            totalPages: Math.ceil(page.total / filters.limit),
        });
    }
}
