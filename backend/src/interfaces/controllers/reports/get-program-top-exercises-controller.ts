import type { IGetProgramTopExercisesInputBoundary } from "../../../application/use-cases/reports/get-program-top-exercises/get-program-top-exercises-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { GetProgramTopExercisesPresenter } from "../../presenters/reports/get-program-top-exercises-presenter.js";
import {
    programTopExercisesParamsSchema,
    programTopExercisesQuerySchema,
} from "../../validators/reports/program-exercise-usage-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class GetProgramTopExercisesController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly getProgramTopExercises: IGetProgramTopExercisesInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = programTopExercisesParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);

        const query = programTopExercisesQuerySchema.safeParse(request.query);
        if (!query.success) return validationError(query.error);

        const presenter = new GetProgramTopExercisesPresenter();
        await this.getProgramTopExercises.execute(
            {
                actor,
                programId: params.data.id,
                filters: {
                    limit: query.data.limit,
                    intensity: query.data.intensity,
                    muscleGroupId: query.data.muscleGroupId,
                },
                sort: {
                    sortBy: query.data.sortBy,
                    sortOrder: query.data.sortOrder,
                    exerciseSortBy: query.data.exerciseSortBy,
                    exerciseSortOrder: query.data.exerciseSortOrder,
                    intensitySortBy: query.data.intensitySortBy,
                    intensitySortOrder: query.data.intensitySortOrder,
                    muscleGroupSortBy: query.data.muscleGroupSortBy,
                    muscleGroupSortOrder: query.data.muscleGroupSortOrder,
                },
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
