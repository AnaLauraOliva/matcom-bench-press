import { z } from "zod";
import { VALIDATED_STATES } from "../../domain/entities/validated-routine.js";

const isoDateStart = z.iso
    .date()
    .transform((value) => new Date(`${value}T00:00:00.000Z`));
const isoDateEnd = z.iso
    .date()
    .transform((value) => new Date(`${value}T23:59:59.999Z`));

// Parámetros de GET /api/validators/:id/routines
export const validatorIdParamsSchema = z.object({
    id: z.coerce.number().int().positive(),
});

// Query de GET /api/validators/:id/routines
export const validatorRoutinesQuerySchema = z
    .object({
        state: z
            .enum(VALIDATED_STATES)
            .optional()
            .describe("Resultado de la validación: Aprobada o Rechazada."),
        dateFrom: isoDateStart
            .optional()
            .describe("Primer día del rango, inclusive (YYYY-MM-DD)."),
        dateTo: isoDateEnd
            .optional()
            .describe("Último día del rango, inclusive (YYYY-MM-DD)."),
        sortOrder: z
            .enum(["asc", "desc"])
            .default("desc")
            .describe("Orden por fecha de validación: asc o desc."),
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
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
