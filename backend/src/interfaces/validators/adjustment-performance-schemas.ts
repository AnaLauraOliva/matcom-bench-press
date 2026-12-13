import { z } from "zod";
import { ADJUSTMENT_REQUEST_STATES } from "../../domain/entities/adjustment-request.js";

const positiveId = z.coerce.number().int().positive();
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
    })
    .refine((data) => !data.dateFrom || !data.dateTo || data.dateFrom <= data.dateTo, {
        message: "dateFrom no puede ser posterior a dateTo",
        path: ["dateFrom"],
    });
