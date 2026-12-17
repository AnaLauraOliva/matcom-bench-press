import type { IGetRoutinePerformanceInputBoundary } from "../../../application/use-cases/reports/get-routine-performance/get-routine-performance-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { GetRoutinePerformancePresenter } from "../../presenters/reports/get-routine-performance-presenter.js";
import { routinePerformanceQuerySchema } from "../../validators/reports/routine-performance-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

/** Controlador HTTP para consultar el desempeño de clientes en rutinas por intensidad. */
export class GetRoutinePerformanceController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly getRoutinePerformance: IGetRoutinePerformanceInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const query = routinePerformanceQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);

        const presenter = new GetRoutinePerformancePresenter();
        await this.getRoutinePerformance.execute(
            {
                actor,
                filters: {
                    routineId: query.data.routineId,
                    programId: query.data.programId,
                    clientId: query.data.clientId,
                    dateFrom: query.data.dateFrom,
                    dateTo: query.data.dateTo,
                },
                sort: {
                    sortBy: query.data.sortBy,
                    sortOrder: query.data.sortOrder,
                    clientSortBy: query.data.clientSortBy,
                    clientSortOrder: query.data.clientSortOrder,
                    intensitySortBy: query.data.intensitySortBy,
                    intensitySortOrder: query.data.intensitySortOrder,
                    exerciseSortBy: query.data.exerciseSortBy,
                    exerciseSortOrder: query.data.exerciseSortOrder,
                },
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
