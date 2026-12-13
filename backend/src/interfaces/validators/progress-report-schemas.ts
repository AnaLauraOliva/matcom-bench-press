import { z } from "zod";

const positiveId = z.coerce.number().int().positive();

const isoDateStart = z.iso
    .date()
    .transform((value) => new Date(`${value}T00:00:00.000Z`));
const isoDateEnd = z.iso
    .date()
    .transform((value) => new Date(`${value}T23:59:59.999Z`));

// Query de GET /api/report/progress
export const progressReportQuerySchema = z
    .object({
        clientId: positiveId
            .optional()
            .describe(
                "Cliente cuyo progreso se consulta. Un CLIENT solo puede usar su propio id.",
            ),
        programId: positiveId
            .optional()
            .describe("Limita a las sesiones de rutinas de este programa."),
        routineId: positiveId
            .optional()
            .describe("Limita a las sesiones de esta rutina."),
        dateFrom: isoDateStart
            .optional()
            .describe("Primer día del rango, inclusive (YYYY-MM-DD)."),
        dateTo: isoDateEnd
            .optional()
            .describe("Último día del rango, inclusive (YYYY-MM-DD)."),
        recentLimit: z.coerce
            .number()
            .int()
            .min(1)
            .max(50)
            .default(10)
            .describe(
                "Cantidad de sesiones recientes incluidas en la tabla de actividad.",
            ),
    })
    .superRefine((data, ctx) => {
        if (
            data.dateFrom !== undefined &&
            data.dateTo !== undefined &&
            data.dateFrom > data.dateTo
        ) {
            ctx.addIssue({
                code: "custom",
                message: "dateFrom no puede ser posterior a dateTo",
                path: ["dateFrom"],
            });
        }
    });

export type ProgressReportQuery = z.infer<typeof progressReportQuerySchema>;
