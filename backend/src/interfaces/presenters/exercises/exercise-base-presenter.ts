import type { ApplicationError } from "../../../application/errors/shared/application-errors.js";
import { errorResponse } from "../../http/http-responses.js";
import { BasePresenter } from "../shared/base-presenter.js";

// Estado HTTP de los errores del módulo de ejercicios.
const STATUS_BY_EXERCISE_ERROR_CODE: Readonly<Record<string, number>> = {
    EXERCISE_FORBIDDEN: 403,
    EXERCISE_NOT_FOUND: 404,
    MUSCLE_GROUP_NOT_FOUND: 422,
    EXERCISE_ALREADY_EXISTS: 409,
    EXERCISE_IN_USE: 409,
    INVALID_EXERCISE_DATA: 400,
};

// Igual que BasePresenter, pero conoce los códigos de error de los ejercicios.
// Los demás errores se siguen presentando como siempre.
export abstract class ExerciseBasePresenter extends BasePresenter {
    presentFailure(error: ApplicationError): void {
        const status = STATUS_BY_EXERCISE_ERROR_CODE[error.code];
        if (status === undefined) {
            super.presentFailure(error);
            return;
        }
        this.respond(errorResponse(status, error.code, error.message));
    }
}
