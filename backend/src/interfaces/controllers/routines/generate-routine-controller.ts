import type { IGenerateRoutineInputBoundary } from "../../../application/use-cases/routines/generate-routine/generate-routine-boundaries.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { validationError } from "../../http/http-responses.js";
import type { IHttpRequest, IHttpResponse } from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";
import { GenerateRoutinePresenter } from "../../presenters/routines/generate-routine-presenter.js";
import { generateRoutineBodySchema } from "../../validators/routines/routine-schemas.js";
import { AuthenticatedController } from "../shared/authenticated-controller.js";

export class GenerateRoutineController extends AuthenticatedController {
    constructor(
        sessions: SessionResolver,
        private readonly generateRoutine: IGenerateRoutineInputBoundary,
    ) {
        super(sessions);
    }

    protected async run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse> {
        const body = generateRoutineBodySchema.safeParse(request.body);
        if (!body.success) return validationError(body.error);

        const presenter = new GenerateRoutinePresenter();
        await this.generateRoutine.execute(
            {
                actor,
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
