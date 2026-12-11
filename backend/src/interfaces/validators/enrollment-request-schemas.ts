import { z } from "zod";

export const createEnrollmentRequestBodySchema = z.object({
    clientId: z.number().int().positive(),
    programId: z.number().int().positive(),
});

export const listEnrollmentRequestsQuerySchema = z.object({
    // Día de la solicitud en formato YYYY-MM-DD.
    date: z.iso.date().optional(),
});

export const enrollmentRequestIdParamsSchema = z.object({
    id: z.coerce.number().int().positive(),
});
