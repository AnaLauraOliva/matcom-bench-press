import { z } from "zod";

// Cuerpo de POST /api/routines/:id/assignments
export const assignRoutineBodySchema = z.object({
    clientId: z.number().int().positive(),
});
