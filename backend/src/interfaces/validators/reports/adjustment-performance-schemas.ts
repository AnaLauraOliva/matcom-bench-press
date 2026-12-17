import { z } from "zod";
import {
    ADJUSTMENT_LOCATION_PROGRAM_SORT_FIELDS,
    ADJUSTMENT_ROW_SORT_FIELDS,
} from "../../../domain/entities/reports/adjustment-performance.js";
import { ADJUSTMENT_REQUEST_STATES } from "../../../domain/entities/adjustments/adjustment-request.js";

const positiveId = z.coerce.number().int().positive();
const sortOrderSchema = z.enum(["asc", "desc"]);
const isoDateStart = z.iso
    .date()
    .transform((value) => new Date(`${value}T00:00:00.000Z`));
const isoDateEnd = z.iso
    .date()
    .transform((value) => new Date(`${value}T23:59:59.999Z`));

// Query de GET /api/report/adjustment-performance
export const adjustmentPerformanceQuerySchema = z
    .object({
        programId: positiveId.optional().describe("Solo este programa."),
        locationId: positiveId.optional().describe("Solo clientes de esta sede."),
        state: z
            .enum(ADJUSTMENT_REQUEST_STATES)
            .optional()
            .describe("Solo solicitudes de ajuste en este estado (por defecto, todas)."),
        dateFrom: isoDateStart.optional().describe("Sesiones desde este día (YYYY-MM-DD)."),
        dateTo: isoDateEnd.optional().describe("Sesiones hasta este día (YYYY-MM-DD)."),
        sortBy: z
            .enum(ADJUSTMENT_ROW_SORT_FIELDS)
            .optional()
            .describe("Columna para ordenar la tabla cliente vs. sede."),
        sortOrder: sortOrderSchema
            .optional()
            .describe("Dirección del ordenamiento de clientes: asc o desc."),
        locationProgramSortBy: z
            .enum(ADJUSTMENT_LOCATION_PROGRAM_SORT_FIELDS)
            .optional()
            .describe("Columna para ordenar la tabla por sede y programa."),
        locationProgramSortOrder: sortOrderSchema
            .optional()
            .describe(
                "Dirección del ordenamiento por sede y programa: asc o desc.",
            ),
    })
    .refine((data) => !data.dateFrom || !data.dateTo || data.dateFrom <= data.dateTo, {
        message: "dateFrom no puede ser posterior a dateTo",
        path: ["dateFrom"],
    });
