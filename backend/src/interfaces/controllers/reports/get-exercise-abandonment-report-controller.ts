import type { IGetExerciseAbandonmentReportInputBoundary } from "../../../application/use-cases/reports/get-exercise-abandonment-report/get-exercise-abandonment-report-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { GetExerciseAbandonmentReportPresenter } from "../../presenters/reports/get-exercise-abandonment-report-presenter.js";
import { exerciseAbandonmentReportQuerySchema } from "../../validators/reports/exercise-abandonment-report-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

/** Controlador HTTP del reporte de ejercicios con mayor tasa de abandono. */
export class GetExerciseAbandonmentReportController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly getExerciseAbandonmentReport: IGetExerciseAbandonmentReportInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const query = exerciseAbandonmentReportQuerySchema.safeParse(
            request.query,
        );
        if (!query.success) return validationError(query.error);

        const presenter = new GetExerciseAbandonmentReportPresenter();
        await this.getExerciseAbandonmentReport.execute(
            {
                actor,
                programId: query.data.programId,
                limit: query.data.limit,
                sort: {
                    sortBy: query.data.sortBy,
                    sortOrder: query.data.sortOrder,
                },
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
