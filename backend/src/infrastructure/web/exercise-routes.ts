import express, { Router, type Request, type Response } from "express";
import { errorResponse } from "../../interfaces/http/http-responses.js";
import type { IHttpController, IHttpRequest } from "../../interfaces/http/http-types.js";

export interface ExerciseControllers {
    readonly createExercise: IHttpController;
    readonly updateExercise: IHttpController;
    readonly deleteExercise: IHttpController;
    readonly listExercises: IHttpController;
    readonly listMuscleGroups: IHttpController;
}

interface RouteOptions {
    readonly bodyFromQuery?: boolean;
}

// Express puede dar un valor o una lista; el controlador solo espera texto.
function firstValues(params: Request["params"]): Record<string, string | undefined> {
    const result: Record<string, string | undefined> = {};
    for (const [key, value] of Object.entries(params)) {
        result[key] = Array.isArray(value) ? value[0] : value;
    }
    return result;
}

function toHandler(controller: IHttpController, options: RouteOptions = {}) {
    return async (req: Request, res: Response): Promise<void> => {
        try {
            const request: IHttpRequest = {
                body: options.bodyFromQuery ? { ...req.query } : req.body,
                params: firstValues(req.params),
                authorizationHeader: req.headers.authorization,
            };
            const response = await controller.handle(request);
            res.status(response.status);
            if (response.body === undefined) res.end();
            else res.json(response.body);
        } catch (error) {
            // Fallo inesperado (por ejemplo, la base de datos caída): no se filtran detalles.
            console.error(error);
            const failure = errorResponse(500, "INTERNAL_ERROR", "Error interno del servidor.");
            res.status(failure.status).json(failure.body);
        }
    };
}

export function createExerciseRouter(controllers: ExerciseControllers): Router {
    const router = Router();
    router.use(express.json()); // si el body ya fue leído antes, no hace nada

    router.post("/exercises", toHandler(controllers.createExercise));
    router.get("/exercises", toHandler(controllers.listExercises, { bodyFromQuery: true }));
    router.patch("/exercises/:id", toHandler(controllers.updateExercise));
    router.delete("/exercises/:id", toHandler(controllers.deleteExercise));
    router.get("/muscle-groups", toHandler(controllers.listMuscleGroups));
    return router;
}
