import type { IRegenerateRoutineInputBoundary } from "../../application/use-cases/regenerate-routine/regenerate-routine-boundaries.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";
import { validationError } from "../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../http/http-types.js";
import type { SessionResolver } from "../http/session-resolver.js";
import { RegenerateRoutinePresenter } from "../presenters/regenerate-routine-presenter.js";
import {
    generateRoutineBodySchema,
    routineIdParamsSchema,
} from "../validators/routine-schemas.js";
import { AuthenticatedController } from "./authenticated-controller.js";

export class RegenerateRoutineController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly regenerateRoutine: IRegenerateRoutineInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const params = routineIdParamsSchema.safeParse(request.params);
        if (!params.success) return validationError(params.error);

        const body = generateRoutineBodySchema.safeParse(request.body);
        if (!body.success) return validationError(body.error);

        const presenter = new RegenerateRoutinePresenter();
        await this.regenerateRoutine.execute(
            {
                actor,
                routineId: params.data.id,
                data: {
                    name: body.data.name,
                    programIds: body.data.programIds,
                    muscleGroupIds: body.data.muscleGroupIds,
                    exerciseCount: body.data.exerciseCount,
                    typeProportions: body.data.typeProportions,
                    intensity: body.data.intensity,
                    preferredExerciseIds: body.data.exercises.map(
                        (exercise) => exercise.idExercise,
                    ),
                },
            },
            presenter,
        );
        return presenter.getViewModel();
    }
}
