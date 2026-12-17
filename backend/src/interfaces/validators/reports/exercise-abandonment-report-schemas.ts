import { z } from "zod";
import {
    DEFAULT_ABANDONMENT_LIMIT,
    EXERCISE_ABANDONMENT_SORT_FIELDS,
    MAX_ABANDONMENT_LIMIT,
    MIN_ABANDONMENT_LIMIT,
} from "../../../domain/entities/reports/exercise-abandonment-report.js";

const sortOrderSchema = z.enum(["asc", "desc"]);

// Query de GET /api/report/exercise-abandonment
export const exerciseAbandonmentReportQuerySchema = z.object({
    programId: z.coerce
        .number()
        .int()
        .positive()
        .optional()
        .describe("Limita el reporte a las rutinas de este programa."),
    limit: z.coerce
        .number()
        .int()
        .min(MIN_ABANDONMENT_LIMIT)
        .max(MAX_ABANDONMENT_LIMIT)
        .default(DEFAULT_ABANDONMENT_LIMIT)
        .describe(
            "Cuántos ejercicios devolver (por defecto 10, máximo 10).",
        ),
    sortBy: z
        .enum(EXERCISE_ABANDONMENT_SORT_FIELDS)
        .optional()
        .describe(
            "Columna para ordenar el top ya seleccionado por tasa de abandono.",
        ),
    sortOrder: sortOrderSchema
        .optional()
        .describe("Dirección del ordenamiento del top: asc o desc."),
});

export type ExerciseAbandonmentReportQuery = z.infer<
    typeof exerciseAbandonmentReportQuerySchema
>;
