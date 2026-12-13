import { z } from "zod";

const isoDateStart = z.iso
    .date()
    .transform((value) => new Date(`${value}T00:00:00.000Z`));
const isoDateEnd = z.iso
    .date()
    .transform((value) => new Date(`${value}T23:59:59.999Z`));

// Query de GET /api/report/intensity-performance
export const intensityPerformanceQuerySchema = z
    .object({
        programId: z.coerce
            .number()
            .int()
            .positive()
            .optional()
            .describe("Analiza solo este programa."),
        dateFrom: isoDateStart.optional().describe("Primer día del rango, inclusive (YYYY-MM-DD)."),
        dateTo: isoDateEnd.optional().describe("Último día del rango, inclusive (YYYY-MM-DD)."),
    })
    .refine((data) => !data.dateFrom || !data.dateTo || data.dateFrom <= data.dateTo, {
        message: "dateFrom no puede ser posterior a dateTo",
        path: ["dateFrom"],
    });
