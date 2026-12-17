import { z } from "zod";
import {
    ROUTINE_CREATION_REQUEST_TARGET_STATES,
    ROUTINE_CREATION_REQUEST_STATES,
} from "../../../domain/entities/routine-creation-requests/routine-creation-request.js";
import {
    ROUTINE_CREATION_REQUEST_SORT_FIELDS,
} from "../../../application/gateways/routine-creation-requests/routine-creation-request-gateway.js";

export const createRoutineCreationRequestBodySchema = z.object({
    message: z
        .string()
        .trim()
        .min(1)
        .max(1000)
        .describe("Mensaje con la solicitud de la rutina."),
    programIds: z
        .array(z.number().int().positive())
        .min(1)
        .max(20)
        .describe(
            "Programas para los que debe crearse la rutina. El jefe de sala debe poder validar rutinas en todos.",
        ),
});

export const listRoutineCreationRequestsQuerySchema = z
    .object({
        // Texto libre sobre el nombre del jefe de sala, el mensaje y los programas.
        search: z
            .string()
            .trim()
            .min(1)
            .max(100)
            .optional()
            .describe(
                "Busca por nombre del jefe de sala, mensaje o nombre de programa.",
            ),
        headTrainerName: z
            .string()
            .trim()
            .min(1)
            .max(100)
            .optional()
            .describe("Filtra por el nombre del jefe de sala creador."),
        message: z
            .string()
            .trim()
            .min(1)
            .max(200)
            .optional()
            .describe("Filtra por el texto del mensaje."),
        programName: z
            .string()
            .trim()
            .min(1)
            .max(100)
            .optional()
            .describe("Filtra por el nombre de alguno de los programas."),
        state: z
            .enum(ROUTINE_CREATION_REQUEST_STATES)
            .optional()
            .describe("Estado de la solicitud: PENDIENTE, ACEPTADA o CANCELADA."),
        // Día de la solicitud en formato YYYY-MM-DD.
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
        // Orden por cualquier campo visible (los ids quedan excluidos).
        sortBy: z
            .enum(ROUTINE_CREATION_REQUEST_SORT_FIELDS)
            .optional()
            .describe(
                "Campo de orden: headTrainerName, message, programName, state o date.",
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

export const updateRoutineCreationRequestStateBodySchema = z.object({
    state: z
        .enum(ROUTINE_CREATION_REQUEST_TARGET_STATES)
        .describe("Estado destino: ACEPTADA o CANCELADA."),
});

export const routineCreationRequestIdParamsSchema = z.object({
    id: z.coerce.number().int().positive(),
});
