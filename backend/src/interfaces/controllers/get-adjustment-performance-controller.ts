import type { IGetAdjustmentPerformanceInputBoundary } from "../../application/use-cases/get-adjustment-performance/get-adjustment-performance-boundaries.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import type { SessionResolver } from "../http/session-resolver.js";
import { GetAdjustmentPerformancePresenter } from "../presenters/get-adjustment-performance-presenter.js";
import { adjustmentPerformanceQuerySchema } from "../validators/adjustment-performance-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

export class GetAdjustmentPerformanceController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly getAdjustmentPerformance: IGetAdjustmentPerformanceInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(actor: IUserActor, request: IHttpRequest): Promise<IHttpResponse> {
        const query = adjustmentPerformanceQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);

        const presenter = new GetAdjustmentPerformancePresenter();
        await this.getAdjustmentPerformance.execute({ actor, filters: query.data }, presenter);
        return presenter.getViewModel();
    }
}
