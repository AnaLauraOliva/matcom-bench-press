import type { IGetIntensityPerformanceInputBoundary } from "../../application/use-cases/get-intensity-performance/get-intensity-performance-boundaries.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import type { SessionResolver } from "../http/session-resolver.js";
import { GetIntensityPerformancePresenter } from "../presenters/get-intensity-performance-presenter.js";
import { intensityPerformanceQuerySchema } from "../validators/intensity-performance-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

export class GetIntensityPerformanceController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly getIntensityPerformance: IGetIntensityPerformanceInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(actor: IUserActor, request: IHttpRequest): Promise<IHttpResponse> {
        const query = intensityPerformanceQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);

        const presenter = new GetIntensityPerformancePresenter();
        await this.getIntensityPerformance.execute(
            {
                actor,
                filters: {
                    programId: query.data.programId,
                    dateFrom: query.data.dateFrom,
                    dateTo: query.data.dateTo,
                },
                sort: {
                    comparisonSortBy: query.data.comparisonSortBy,
                    comparisonSortOrder: query.data.comparisonSortOrder,
                    intensitySortBy: query.data.intensitySortBy,
                    intensitySortOrder: query.data.intensitySortOrder,
                },
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
