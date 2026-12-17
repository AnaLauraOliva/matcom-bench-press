import { z } from "zod";
import { EXERCISE_INTENSITIES } from "../../../domain/entities/exercises/exercise.js";
import {
    DEFAULT_TOP_EXERCISES_LIMIT,
    EXERCISE_USAGE_SORT_FIELDS,
    MAX_TOP_EXERCISES_LIMIT,
    MIN_TOP_EXERCISES_LIMIT,
    USAGE_INTENSITY_SORT_FIELDS,
    USAGE_MUSCLE_GROUP_SORT_FIELDS,
} from "../../../domain/entities/reports/program-exercise-usage.js";

const sortOrderSchema = z.enum(["asc", "desc"]);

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
    sortBy: z
        .enum(EXERCISE_USAGE_SORT_FIELDS)
        .optional()
        .describe("Columna para ordenar el ranking general de ejercicios."),
    sortOrder: sortOrderSchema
        .optional()
        .describe("Dirección del ranking general: asc o desc."),
    exerciseSortBy: z
        .enum(EXERCISE_USAGE_SORT_FIELDS)
        .optional()
        .describe(
            "Columna para ordenar los ejercicios dentro de cada intensidad o grupo muscular.",
        ),
    exerciseSortOrder: sortOrderSchema
        .optional()
        .describe(
            "Dirección de los ejercicios dentro de cada intensidad o grupo: asc o desc.",
        ),
    intensitySortBy: z
        .enum(USAGE_INTENSITY_SORT_FIELDS)
        .optional()
        .describe("Columna para ordenar la tabla por intensidad."),
    intensitySortOrder: sortOrderSchema
        .optional()
        .describe("Dirección del ordenamiento por intensidad: asc o desc."),
    muscleGroupSortBy: z
        .enum(USAGE_MUSCLE_GROUP_SORT_FIELDS)
        .optional()
        .describe("Columna para ordenar la tabla por grupo muscular."),
    muscleGroupSortOrder: sortOrderSchema
        .optional()
        .describe(
            "Dirección del ordenamiento por grupo muscular: asc o desc.",
        ),
});
