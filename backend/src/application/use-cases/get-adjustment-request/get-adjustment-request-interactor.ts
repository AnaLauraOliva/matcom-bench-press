import type { AdjustmentRequestPolicy } from "../../../domain/policies/adjustment-request-policy.js";
import {
    AdjustmentRequestAccessDeniedError,
    AdjustmentRequestNotFoundError,
} from "../../errors/adjustment-request-errors.js";
import type { IAdjustmentRequestGateway } from "../../gateways/adjustment-request-gateway.js";
import { toAdjustmentRequestResponse } from "../../models/adjustment-request-response.js";
import type {
    IGetAdjustmentRequestInput,
    IGetAdjustmentRequestInputBoundary,
    IGetAdjustmentRequestOutputBoundary,
} from "./get-adjustment-request-boundaries.js";

/** Obtiene el detalle de una solicitud de ajuste si el actor tiene permiso de verla. */
export class GetAdjustmentRequestInteractor
    implements IGetAdjustmentRequestInputBoundary
{
    constructor(
        private readonly requests: IAdjustmentRequestGateway,
        private readonly policy: AdjustmentRequestPolicy,
    ) {}

    async execute(
        { actor, requestId }: IGetAdjustmentRequestInput,
        output: IGetAdjustmentRequestOutputBoundary,
    ): Promise<void> {
        const found = await this.requests.findByIdWithAccess(actor, requestId);
        if (!found) {
            output.presentFailure(new AdjustmentRequestNotFoundError(requestId));
            return;
        }

        const allowed = this.policy.canView(actor, {
            clientId: found.request.clientId,
            trainerId: found.request.trainerId,
            attendsRoutineProgram: found.attendsRoutineProgram,
        });
        if (!allowed) {
            output.presentFailure(new AdjustmentRequestAccessDeniedError());
            return;
        }

        output.presentSuccess({
            request: toAdjustmentRequestResponse(found.request),
        });
    }
}
