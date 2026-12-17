import type { AdjustmentRequestPolicy } from "../../../../domain/policies/adjustments/adjustment-request-policy.js";
import { AdjustmentRequestAccessDeniedError } from "../../../errors/adjustments/adjustment-request-errors.js";
import type { IAdjustmentRequestGateway } from "../../../gateways/adjustments/adjustment-request-gateway.js";
import { toAdjustmentRequestResponse } from "../../../models/adjustments/adjustment-request-response.js";
import type {
    IListAdjustmentRequestsInput,
    IListAdjustmentRequestsInputBoundary,
    IListAdjustmentRequestsOutputBoundary,
} from "./list-adjustment-requests-boundaries.js";

/** Lista solicitudes de ajuste visibles según el rol del usuario autenticado. */
export class ListAdjustmentRequestsInteractor
    implements IListAdjustmentRequestsInputBoundary
{
    constructor(
        private readonly requests: IAdjustmentRequestGateway,
        private readonly policy: AdjustmentRequestPolicy,
    ) {}

    async execute(
        { actor, filters }: IListAdjustmentRequestsInput,
        output: IListAdjustmentRequestsOutputBoundary,
    ): Promise<void> {
        if (!this.policy.canList(actor.role)) {
            output.presentFailure(new AdjustmentRequestAccessDeniedError());
            return;
        }

        const page = await this.requests.findVisible(actor, filters);
        output.presentSuccess({
            items: page.items.map(toAdjustmentRequestResponse),
            page: filters.page,
            limit: filters.limit,
            total: page.total,
            totalPages: Math.ceil(page.total / filters.limit),
        });
    }
}
