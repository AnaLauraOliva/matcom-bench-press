import { z } from "zod";

export const createRoutineAssignmentRequestBodySchema = z.object({
    clientId: z.number().int().positive(),
    routineId: z.number().int().positive(),
});

export const listRoutineAssignmentRequestsQuerySchema = z.object({
    // Día de la solicitud en formato YYYY-MM-DD.
    date: z.iso.date().optional(),
});

export const routineAssignmentRequestIdParamsSchema = z.object({
    id: z.coerce.number().int().positive(),
});
