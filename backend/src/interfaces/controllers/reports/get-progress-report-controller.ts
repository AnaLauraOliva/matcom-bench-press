import type { IGetProgressReportInputBoundary } from "../../../application/use-cases/reports/get-progress-report/get-progress-report-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { GetProgressReportPresenter } from "../../presenters/reports/get-progress-report-presenter.js";
import { progressReportQuerySchema } from "../../validators/reports/progress-report-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

/** Controlador HTTP para consultar el reporte de progreso de los clientes. */
export class GetProgressReportController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly getProgressReport: IGetProgressReportInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const query = progressReportQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);

        const presenter = new GetProgressReportPresenter();
        await this.getProgressReport.execute(
            {
                actor,
                filters: {
                    clientId: query.data.clientId,
                    programId: query.data.programId,
                    routineId: query.data.routineId,
                    dateFrom: query.data.dateFrom,
                    dateTo: query.data.dateTo,
                },
                recentLimit: query.data.recentLimit,
                sort: {
                    programSortBy: query.data.programSortBy,
                    programSortOrder: query.data.programSortOrder,
                    routineSortBy: query.data.routineSortBy,
                    routineSortOrder: query.data.routineSortOrder,
                    clientSortBy: query.data.clientSortBy,
                    clientSortOrder: query.data.clientSortOrder,
                    monthSortBy: query.data.monthSortBy,
                    monthSortOrder: query.data.monthSortOrder,
                    sessionSortBy: query.data.sessionSortBy,
                    sessionSortOrder: query.data.sessionSortOrder,
                },
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
