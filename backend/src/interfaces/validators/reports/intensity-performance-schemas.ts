import { z } from "zod";
import {
    INTENSITY_COMPARISON_SORT_FIELDS,
    INTENSITY_LEVEL_SORT_FIELDS,
} from "../../../domain/entities/reports/intensity-performance.js";

const sortOrderSchema = z.enum(["asc", "desc"]);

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
        comparisonSortBy: z
            .enum(INTENSITY_COMPARISON_SORT_FIELDS)
            .optional()
            .describe("Columna para ordenar la tabla comparativa por programa."),
        comparisonSortOrder: sortOrderSchema
            .optional()
            .describe(
                "Dirección del ordenamiento comparativo por programa: asc o desc.",
            ),
        intensitySortBy: z
            .enum(INTENSITY_LEVEL_SORT_FIELDS)
            .optional()
            .describe("Columna para ordenar la tabla por intensidad."),
        intensitySortOrder: sortOrderSchema
            .optional()
            .describe(
                "Dirección del ordenamiento por intensidad: asc o desc.",
            ),
    })
    .refine((data) => !data.dateFrom || !data.dateTo || data.dateFrom <= data.dateTo, {
        message: "dateFrom no puede ser posterior a dateTo",
        path: ["dateFrom"],
    });
