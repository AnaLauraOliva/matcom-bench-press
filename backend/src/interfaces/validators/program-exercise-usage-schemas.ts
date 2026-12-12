import { z } from "zod";
import { EXERCISE_INTENSITIES } from "../../domain/entities/exercise.js";
import {
    DEFAULT_TOP_EXERCISES_LIMIT,
    MAX_TOP_EXERCISES_LIMIT,
    MIN_TOP_EXERCISES_LIMIT,
} from "../../domain/entities/program-exercise-usage.js";

// Parámetros de GET /api/programs/:id/top-exercises
export const programTopExercisesParamsSchema = z.object({
    id: z.coerce.number().int().positive(),
});

// Query de GET /api/programs/:id/top-exercises
export const programTopExercisesQuerySchema = z.object({
    limit: z.coerce
        .number()
        .int()
        .min(MIN_TOP_EXERCISES_LIMIT)
        .max(MAX_TOP_EXERCISES_LIMIT)
        .default(DEFAULT_TOP_EXERCISES_LIMIT)
        .describe("Cuántos ejercicios devolver en cada ranking (por defecto 10, máximo 50)."),
    intensity: z
        .enum(EXERCISE_INTENSITIES)
        .optional()
        .describe("Solo ejercicios de esta intensidad: BAJA, MEDIA o ALTA."),
    muscleGroupId: z.coerce
        .number()
        .int()
        .positive()
        .optional()
        .describe("Solo ejercicios que trabajen este grupo muscular."),
});
