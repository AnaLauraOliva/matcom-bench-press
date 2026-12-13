import { z } from "zod";
import {
    DEFAULT_ABANDONMENT_LIMIT,
    MAX_ABANDONMENT_LIMIT,
    MIN_ABANDONMENT_LIMIT,
} from "../../domain/entities/exercise-abandonment-report.js";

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
});

export type ExerciseAbandonmentReportQuery = z.infer<
    typeof exerciseAbandonmentReportQuerySchema
>;
