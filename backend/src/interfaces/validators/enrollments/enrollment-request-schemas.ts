import { z } from "zod";
import {
    ENROLLMENT_REQUEST_SORT_FIELDS,
} from "../../../application/gateways/enrollments/enrollment-request-gateway.js";
import { ENROLLMENT_REQUEST_TYPES } from "../../../domain/entities/enrollments/enrollment-request.js";

export const createEnrollmentRequestBodySchema = z.object({
    clientId: z.number().int().positive(),
    programId: z.number().int().positive(),
});

// Query de GET /api/request/training_program/options
export const activeProgramsQuerySchema = z.object({
    clientId: z.coerce.number().int().positive(),
});

export const listEnrollmentRequestsQuerySchema = z
    .object({
        // Texto libre sobre el nombre del cliente y del programa.
        search: z
            .string()
            .trim()
            .min(1)
            .max(100)
            .optional()
            .describe("Busca por nombre de cliente o de programa."),
        // Tipo de solicitud.
        type: z
            .enum(ENROLLMENT_REQUEST_TYPES)
            .optional()
            .describe("Tipo de solicitud: ASIGNAR, REASIGNAR o DESASIGNAR."),
        // Día de la solicitud en formato YYYY-MM-DD (compatibilidad).
        date: z.iso
            .date()
            .optional()
            .describe(
                "Día exacto de la solicitud (YYYY-MM-DD). No se puede combinar con dateFrom/dateTo.",
            ),
        // Extremos del rango de fechas en formato YYYY-MM-DD, ambos inclusive.
        dateFrom: z.iso
            .date()
            .optional()
            .describe("Primer día del rango, inclusive (YYYY-MM-DD)."),
        dateTo: z.iso
            .date()
            .optional()
            .describe("Último día del rango, inclusive (YYYY-MM-DD)."),
        // Orden por cualquier campo visible.
        sortBy: z
            .enum(ENROLLMENT_REQUEST_SORT_FIELDS)
            .optional()
            .describe(
                "Campo de orden: id (de la solicitud), clientName, programName, date o type.",
            ),
        sortOrder: z
            .enum(["asc", "desc"])
            .optional()
            .describe("Dirección del orden: asc o desc."),
    })
    .superRefine((data, ctx) => {
        if (
            data.date !== undefined &&
            (data.dateFrom !== undefined || data.dateTo !== undefined)
        ) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "date no puede combinarse con dateFrom/dateTo",
                path: ["date"],
            });
        }
        if (
            data.dateFrom !== undefined &&
            data.dateTo !== undefined &&
            data.dateFrom > data.dateTo
        ) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "dateFrom no puede ser posterior a dateTo",
                path: ["dateFrom"],
            });
        }
    });

export const enrollmentRequestIdParamsSchema = z.object({
    id: z.coerce.number().int().positive(),
});
