import { z } from "zod";
import {
    ROUTINE_ASSIGNMENT_REQUEST_SORT_FIELDS,
} from "../../../application/gateways/assignments/routine-assignment-request-gateway.js";
import { ROUTINE_ASSIGNMENT_REQUEST_TYPES } from "../../../domain/entities/assignments/routine-assignment-request.js";

export const createRoutineAssignmentRequestBodySchema = z.object({
    clientId: z.number().int().positive(),
    routineId: z.number().int().positive(),
});

// Query de GET /api/request/routine_assignment/options
export const requestableRoutinesQuerySchema = z.object({
    clientId: z.coerce.number().int().positive(),
});

export const listRoutineAssignmentRequestsQuerySchema = z
    .object({
        // Texto libre sobre el nombre del cliente y de la rutina.
        search: z
            .string()
            .trim()
            .min(1)
            .max(100)
            .optional()
            .describe("Busca por nombre de cliente o de rutina."),
        // Tipo de solicitud.
        type: z
            .enum(ROUTINE_ASSIGNMENT_REQUEST_TYPES)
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
            .enum(ROUTINE_ASSIGNMENT_REQUEST_SORT_FIELDS)
            .optional()
            .describe(
                "Campo de orden: id (de la solicitud), clientName, routineName, date o type.",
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

export const routineAssignmentRequestIdParamsSchema = z.object({
    id: z.coerce.number().int().positive(),
});
