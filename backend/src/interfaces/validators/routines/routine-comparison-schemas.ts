import { z } from "zod";
import {
    MAX_COMPARED_ROUTINES,
    MIN_COMPARED_ROUTINES,
} from "../../../domain/entities/routines/routine-comparison.js";

// GET /api/routines/comparison?ids=3,5,9
export const routineComparisonQuerySchema = z.object({
    ids: z
        .string()
        .regex(
            /^\d+(,\d+)*$/,
            "ids debe ser una lista de enteros separados por coma, por ejemplo 3,5,9.",
        )
        .transform((value) => value.split(",").map(Number))
        .pipe(
            z
                .array(z.number().int().positive())
                .min(
                    MIN_COMPARED_ROUTINES,
                    `Debes indicar al menos ${MIN_COMPARED_ROUTINES} rutinas.`,
                )
                .max(
                    MAX_COMPARED_ROUTINES,
                    `Puedes comparar como máximo ${MAX_COMPARED_ROUTINES} rutinas.`,
                )
                .refine((ids) => new Set(ids).size === ids.length, {
                    message: "No repitas ids de rutina.",
                }),
        ),
});
